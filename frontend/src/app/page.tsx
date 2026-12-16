"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, Bundle, FAMILIES, family, Offer, Paged, Product } from "@/lib/api";
import { familyLabel, genderLabel, productName, useLang } from "@/lib/i18n";
import { BottleArt, btn, btnGhost, BundleCard, ProductCard, Skeletons } from "@/components/ui";
import { useStore } from "@/lib/store";

type ShopState = { tab:string; search:string; sort:string; mood:string; collection:string; page:number; scrollY:number };
const DEFAULTS:ShopState={tab:"perfumes",search:"",sort:"",mood:"",collection:"",page:1,scrollY:0};

function Shop() {
  const params=useSearchParams();
  const [state,setState]=useState<ShopState>(DEFAULTS);
  const [products,setProducts]=useState<Product[]>([]);
  const [bundles,setBundles]=useState<Bundle[]>([]);
  const [offers,setOffers]=useState<Offer[]>([]);
  const [total,setTotal]=useState(0);
  const [bundleTotal,setBundleTotal]=useState(0);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [quick,setQuick]=useState<Product|null>(null);
  const [suggestions,setSuggestions]=useState<Product[]>([]);
  const [searchFocus,setSearchFocus]=useState(false);
  const [recent,setRecent]=useState<string[]>([]);
  useEffect(()=>{ try{ const r=JSON.parse(localStorage.getItem("anpu_recent_searches")||"[]");
    if(Array.isArray(r)) setRecent(r.filter(x=>typeof x==="string").slice(0,5)); }catch{} },[]);
  const saveRecent=(term:string)=>{ const t=term.trim(); if(t.length<2) return;
    setRecent(prev=>{ const next=[t,...prev.filter(x=>x.toLowerCase()!==t.toLowerCase())].slice(0,5);
      try{ localStorage.setItem("anpu_recent_searches",JSON.stringify(next)); }catch{} return next; }); };
  // Predictive suggestions: photo + name + inspired-by + price while typing.
  useEffect(()=>{
    if(state.tab!=="perfumes"||state.search.trim().length<2){ setSuggestions([]); return; }
    const t=setTimeout(()=>{ api<Paged<Product>>(`/api/products/?page_size=6&search=${encodeURIComponent(state.search.trim())}`)
      .then(d=>setSuggestions(d.results)).catch(()=>setSuggestions([])); },200);
    return ()=>clearTimeout(t);
  },[state.search,state.tab]);
  const restored=useRef(false);
  const pendingScroll=useRef(0);
  const gridRef=useRef<HTMLDivElement>(null);
  const {addToCart}=useStore();
  const {lang,t,money,size}=useLang();

  const update=useCallback((patch:Partial<ShopState>)=>setState(s=>({...s,...patch})),[]);

  // Initial state: URL params win (sidebar links), else restore saved place (Back).
  useEffect(()=>{
    const rawTab=params.get("tab");
    const tab=rawTab==="bundles"||rawTab==="perfumes"?rawTab:null;
    const rawCollection=params.get("collection");
    const collection=["mens","womens","unisex"].includes(rawCollection||"")?rawCollection:(params.has("collection")?"":null);
    let saved:ShopState=DEFAULTS;
    try{ const raw=sessionStorage.getItem("deep_shop_state"); if(raw) saved={...DEFAULTS,...JSON.parse(raw)}; }catch{}
    const initial={...saved};
    if(tab) { initial.tab=tab; initial.page=1; initial.scrollY=0; }
    if(collection!==null && collection!==saved.collection && params.has("collection")) { initial.collection=collection||""; initial.tab="perfumes"; initial.page=1; initial.scrollY=0; }
    setState(initial);
    restored.current=true;
    pendingScroll.current=initial.scrollY>0?initial.scrollY:0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  // Sidebar links clicked while already on the shop change the URL but
  // do not remount this page; follow them.
  const paramKey=`${params.get("tab")||""}|${params.get("collection")||""}`;
  const firstParams=useRef(true);
  useEffect(()=>{
    if(firstParams.current){ firstParams.current=false; return; }
    const tab=params.get("tab"), collection=params.get("collection");
    setState(s=>({
      ...s,
      tab: tab==="bundles"?"bundles":"perfumes",
      collection: ["mens","womens","unisex"].includes(collection||"")?(collection as string):"",
      page:1, scrollY:0,
    }));
    glideToGrid();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[paramKey]);

  useEffect(()=>{
    if(!restored.current) return;
    const onScroll=()=>{ try{ const raw=sessionStorage.getItem("deep_shop_state"); const s=raw?JSON.parse(raw):{}; sessionStorage.setItem("deep_shop_state",JSON.stringify({...s,...state,scrollY:window.scrollY})); }catch{} };
    const t=setInterval(onScroll,600);
    return ()=>clearInterval(t);
  },[state]);

  const [bestSaving,setBestSaving]=useState(0);
  useEffect(()=>{ api<Paged<Offer>>("/api/offers/?page_size=100").then(d=>setOffers(d.results)).catch(()=>{}); },[]);
  useEffect(()=>{ api<Paged<Bundle>>("/api/bundles/?page_size=100").then(d=>{
    setBundleTotal(d.count);
    // Real saving from real bundles, never a hardcoded number.
    setBestSaving(d.results.reduce((m,b)=>Math.max(m,Number(b.saving)||0),0));
  }).catch(()=>{}); },[]);

  const fetchSeq=useRef(0);
  const fetchData=useCallback(async()=>{
    const seq=++fetchSeq.current;
    setLoading(true); setError("");
    try{
      if(state.tab==="bundles"){
        const q=new URLSearchParams({page_size:"100"}); if(state.search) q.set("search",state.search);
        const d=await api<Paged<Bundle>>(`/api/bundles/?${q}`);
        if(seq!==fetchSeq.current) return;
        setBundles(d.results); setBundleTotal(d.count);
      } else {
        const q=new URLSearchParams({page:String(state.page)});
        if(state.search){ q.set("search",state.search); q.set("log","1"); }
        if(state.collection) q.set("collection",state.collection);
        if(state.mood) q.set("scent_family",state.mood);
        if(state.sort) q.set("ordering",state.sort);
        const d=await api<Paged<Product>>(`/api/products/?${q}`);
        if(seq!==fetchSeq.current) return;
        setProducts(d.results); setTotal(d.count);
      }
    }catch(e:any){
      if(seq!==fetchSeq.current) return;
      // Stale saved page number (catalogue shrank): back to page 1.
      if(state.page>1 && /invalid page/i.test(e.message||"")){ update({page:1}); return; }
      setError(e.message||t("couldNotLoadShop"));
    }
    finally{ if(seq===fetchSeq.current) setLoading(false); }
  },[state.tab,state.search,state.collection,state.mood,state.sort,state.page]);

  useEffect(()=>{ if(!restored.current) return; const t=setTimeout(fetchData,state.search?300:0); return ()=>clearTimeout(t); },[fetchData,state.search]);

  useEffect(()=>{
    if(!loading&&pendingScroll.current>0){
      const y=pendingScroll.current; pendingScroll.current=0;
      requestAnimationFrame(()=>window.scrollTo(0,y));
    }
  },[loading]);
  const glideToGrid=()=>setTimeout(()=>gridRef.current?.scrollIntoView({behavior:"smooth",block:"start"}),60);
  const pages=Math.max(1,Math.ceil(total/12));
  const hasFilters=Boolean(state.search||state.mood||state.collection);
  const clearFilters=()=>{update({search:"",mood:"",collection:"",page:1});glideToGrid();};

  return <div className="pb-4" onClickCapture={()=>{try{sessionStorage.setItem("deep_shop_state",JSON.stringify({...state,scrollY:window.scrollY}));}catch{}}}>
    {/* Tabs stay in place, scroll away naturally */}
    <div className="flex justify-center pt-3" role="tablist" aria-label={t("shop")}>
      <div className="flex rounded-full border border-sand bg-white/60 p-1">
        {(["perfumes","bundles"] as const).map(tab=>(
          <button key={tab} role="tab" aria-selected={state.tab===tab}
            onClick={()=>{update({tab,page:1});glideToGrid();}}
            className={`min-h-[46px] rounded-full px-5 text-sm font-bold capitalize transition focus:outline-none focus-visible:ring-2 focus-visible:ring-earth sm:px-7 ${state.tab===tab?"bg-charcoal text-ivory":"text-charcoal hover:bg-stone"}`}>
            {tab==="bundles"?t("bundles"):t("perfumes")}{tab==="bundles"&&bundleTotal?` (${bundleTotal})`:""}
          </button>))}
      </div>
    </div>

    {/* Search + sort, one slim row */}
    <div className="mt-3 flex items-center gap-2">
      <div className="relative flex-1" onBlur={e=>{ if(!e.currentTarget.contains(e.relatedTarget as Node)) setSearchFocus(false); }}>
        <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-charcoal/50" aria-hidden>⌕</span>
        <input value={state.search} onChange={e=>update({search:e.target.value,page:1})}
          onFocus={()=>setSearchFocus(true)}
          onKeyDown={e=>{ if(e.key==="Enter"){ saveRecent(state.search); setSearchFocus(false); }
                          if(e.key==="Escape") setSearchFocus(false); }}
          placeholder={state.tab==="bundles"?t("searchBundles"):t("searchPerfume")}
          aria-label={t("search")} role="combobox" aria-expanded={searchFocus&&(suggestions.length>0||recent.length>0)}
          className="min-h-[50px] w-full rounded-full border border-sand bg-white/70 ps-11 pe-12 text-base placeholder:text-charcoal/45 focus:border-earth focus:outline-none focus:ring-2 focus:ring-sand/60"/>
        {state.search&&<button aria-label={t("clearSearch")} onClick={()=>update({search:"",page:1})} className="absolute end-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-xl hover:bg-stone">×</button>}
        {searchFocus&&state.tab==="perfumes"&&state.search.trim().length>=2&&suggestions.length>0&&(
          <ul className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-3xl border border-sand bg-ivory shadow-2xl" role="listbox" aria-label={t("searchSuggestions")}>
            {suggestions.map(p=>{ const v=p.variants.find(x=>x.active)||p.variants[0]; return (
              <li key={p.id}><Link href={`/product/${p.slug}`} onClick={()=>saveRecent(state.search)}
                className="flex min-h-[64px] items-center gap-3 px-3 py-2 hover:bg-stone/70 focus:bg-stone/70 focus:outline-none">
                <BottleArt name={productName(p,lang)} familyKey={p.scent_family} imageUrl={p.image_url} compact className="h-12 w-10 shrink-0 rounded-xl"/>
                <span className="min-w-0 flex-1"><span className="block truncate font-serif text-base leading-tight">{productName(p,lang)}</span>
                {p.inspired_by&&<span className="block truncate text-xs text-charcoal/60">{t("inspiredByPrefix")} <bdi>{p.inspired_by}</bdi></span>}</span>
                <span className="shrink-0 text-sm font-bold">{v?money(v.price):""}</span>
              </Link></li>); })}
          </ul>)}
        {searchFocus&&state.tab==="perfumes"&&state.search.trim().length<2&&recent.length>0&&(
          <div className="absolute inset-x-0 top-full z-40 mt-2 rounded-3xl border border-sand bg-ivory p-3 shadow-2xl">
            <p className="px-1 text-xs font-bold uppercase tracking-wider text-charcoal/55">{t("recentSearches")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {recent.map(r=><button key={r} onClick={()=>update({search:r,page:1})}
                className="min-h-[44px] rounded-full border border-sand bg-white/70 px-4 text-sm font-semibold hover:bg-stone">{r}</button>)}
            </div>
          </div>)}
      </div>
      {state.tab==="perfumes"&&<label className="sr-only" htmlFor="sort">{t("sortPerfumes")}</label>}
      {state.tab==="perfumes"&&<select id="sort" value={state.sort} onChange={e=>update({sort:e.target.value,page:1})}
        className="min-h-[50px] max-w-[118px] rounded-full border border-sand bg-white/70 px-3 text-sm font-semibold focus:border-earth focus:outline-none sm:max-w-none">
        <option value="">{t("featured")}</option><option value="price_asc">{t("priceLow")}</option><option value="price_desc">{t("priceHigh")}</option><option value="newest">{t("newest")}</option>
      </select>}
    </div>

    {/* Shop by mood — coloured buttons, one sideways row */}
    {state.tab==="perfumes"&&<div className="relative mt-3">
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 pe-8" role="group" aria-label={t("shopByMood")}>
        <button aria-pressed={!state.mood} onClick={()=>{update({mood:"",page:1});glideToGrid();}}
          className={`min-h-[46px] shrink-0 rounded-full border px-4 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth ${!state.mood?"border-charcoal bg-charcoal text-ivory":"border-sand bg-white/60"}`}>{t("allMoods")}</button>
        {Object.entries(FAMILIES).map(([key,f])=>{
          const selected=state.mood===key;
          return <button key={key} aria-pressed={selected} onClick={()=>{update({mood:selected?"":key,page:1});glideToGrid();}}
            className="min-h-[46px] shrink-0 rounded-full border px-4 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-earth"
            style={selected?{background:f.deep,borderColor:f.deep,color:"#fff"}:{background:f.bg,borderColor:f.deep+"66",color:f.text}}>{familyLabel(key,lang,f.label)}</button>;
        })}
      </div>
      <div className="mood-fade pointer-events-none absolute inset-y-0 end-0 w-10" aria-hidden/>
    </div>}

    {(state.collection||hasFilters)&&state.tab==="perfumes"&&<div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      {state.collection&&<span className="rounded-full bg-charcoal px-3 py-1.5 font-semibold capitalize text-ivory">{state.collection==="mens"?t("collectionMens"):state.collection==="womens"?t("collectionWomens"):t("collectionUnisex")}</span>}
      {state.mood&&<span className="rounded-full px-3 py-1.5 font-semibold" style={{background:family(state.mood).bg,color:family(state.mood).text}}>{familyLabel(state.mood,lang,family(state.mood).label)}</span>}
      <button onClick={clearFilters} className="inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4">{t("clearFilters")}</button>
    </div>}

    <div ref={gridRef} className="scroll-mt-20 pt-4">
      {error&&<div role="alert" className="rounded-3xl border border-[#E5B8AE] bg-[#F9ECE8] p-6 text-center"><p className="font-semibold text-[#7A2E22]">{error}</p><button onClick={fetchData} className={`${btn} mt-4`}>{t("tryAgain")}</button></div>}

      {!error&&loading&&<Skeletons/>}

      {!error&&!loading&&state.tab==="perfumes"&&<>
        <p className="mb-3 text-sm text-charcoal/65" aria-live="polite">{total===0?t("noPerfumesFound"):t("showing",{from:(state.page-1)*12+1,to:Math.min(state.page*12,total),total,page:state.page,pages})}</p>
        {products.length===0
          ? <div className="rounded-3xl border border-stone bg-white/50 p-10 text-center"><p className="font-serif text-2xl">{t("noMatch")}</p><p className="mt-2 text-sm text-charcoal/65">{t("noMatchBody")}</p><button onClick={clearFilters} className={`${btn} mt-5`}>{t("clearFilters")}</button></div>
          : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{products.map((p,i)=><ProductCard key={p.id} p={p} offers={offers} onQuick={setQuick} priority={i<4}/>)}</div>}

        {pages>1&&<nav className="mt-8 flex items-center justify-center gap-2" aria-label={t("perfumePages")}>
          <button disabled={state.page<=1} onClick={()=>{update({page:state.page-1});glideToGrid();}} className={`${btnGhost} px-5 disabled:opacity-40`}>{t("previous")}</button>
          {Array.from({length:pages}).map((_,i)=><button key={i} aria-current={state.page===i+1?"page":undefined} onClick={()=>{update({page:i+1});glideToGrid();}}
            className={`flex h-12 w-12 items-center justify-center rounded-full font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth ${state.page===i+1?"bg-charcoal text-ivory":"border border-sand bg-white/60"}`}>{i+1}</button>)}
          <button disabled={state.page>=pages} onClick={()=>{update({page:state.page+1});glideToGrid();}} className={`${btnGhost} px-5 disabled:opacity-40`}>{t("next")}</button>
        </nav>}


        <Link href="/?tab=bundles" onClick={()=>update({tab:"bundles",page:1})}
          className="mt-6 flex min-h-[64px] items-center justify-between gap-3 rounded-3xl bg-[#5C4470] px-5 py-4 text-white shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">
          <span><strong className="font-serif text-lg">{t("discoveryBundles")}</strong><span className="block text-sm text-white/85">{bestSaving>0?t("saveVsSeparate",{amount:money(bestSaving)}):t("setsLessSeparate")}</span></span>
          <span className="shrink-0 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#5C4470]">{t("exploreBundles")}</span>
        </Link>
        <ScentFinder onPick={(mood)=>{update({mood,tab:"perfumes",page:1});glideToGrid();}}/>
      </>}

      {!error&&!loading&&state.tab==="bundles"&&<>
        <p className="mb-3 text-sm text-charcoal/65">{t("bundlesIntro")}</p>
        {bundles.length===0
          ? <div className="rounded-3xl border border-stone bg-white/50 p-10 text-center"><p className="font-serif text-2xl">{t("noBundlesMatch")}</p><button onClick={clearFilters} className={`${btn} mt-5`}>{t("clearSearch")}</button></div>
          : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{bundles.map(b=><BundleCard key={b.id} b={b}/>)}</div>}
        <ScentFinder onPick={(mood)=>{update({mood,tab:"perfumes",page:1});glideToGrid();}}/>
      </>}
    </div>

    {quick&&<div className="fixed inset-0 z-[85] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t("quickView",{name:productName(quick,lang)})}>
      <button aria-label={t("closeQuickView")} className="absolute inset-0 bg-charcoal/50" onClick={()=>setQuick(null)}/>
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-ivory p-5 shadow-2xl sm:rounded-[28px]">
        <button aria-label={t("closeQuickView")} onClick={()=>setQuick(null)} className="absolute end-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-2xl shadow">×</button>
        <BottleArt name={productName(quick,lang)} familyKey={quick.scent_family} imageUrl={quick.image_url} test={quick.is_test} className="aspect-[4/3] w-full rounded-3xl"/>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider" style={{color:family(quick.scent_family).text}}>{genderLabel(quick.gender,lang,quick.gender_label)} · {familyLabel(quick.scent_family,lang,quick.scent_family_label)} · {size(50)}</p>
        <h2 className="mt-1 font-serif text-3xl">{productName(quick,lang)}</h2>
        {quick.inspired_by&&<p className="mt-1 text-sm text-charcoal/65">{t("inspiredByPrefix")} <bdi>{quick.inspired_by}</bdi></p>}
        {quick.quote&&<p className={`mt-3 font-serif text-earth ${lang==="ar"?"":"italic"}`}>“{lang==="ar"&&quick.quote_ar?quick.quote_ar:quick.quote}”</p>}
        {(()=>{const v=quick.variants.find(x=>x.active)||quick.variants[0]; return <>
        <p className="mt-3 text-xl font-bold">{v?money(v.price):""}</p>
        {v&&v.stock===0&&<p className="mt-1 font-bold text-[#8A3B2E]">{t("soldOut")}</p>}
        <div className="mt-5 flex gap-2">
          <button disabled={!v||v.stock===0} className={`${btn} flex-1`} onClick={()=>{if(v) addToCart({type:"variant",id:v.id,name:quick.name,name_ar:quick.name_ar,unit_price:v.price,slug:quick.slug,scent_family:quick.scent_family}); setQuick(null);}}>{t("addToCart")}</button>
          <Link href={`/product/${quick.slug}`} className={btnGhost}>{t("details")}</Link>
        </div></>;})()}
      </div>
    </div>}
  </div>;
}

function ScentFinder({onPick}:{onPick:(mood:string)=>void}) {
  const {lang,t}=useLang();
  const questions=[
    {q:t("sfQ1"),options:[[t("sfDaytime"),"fresh"],[t("sfEvening"),"night"],[t("sfEveryDay"),"musk_clean"]]},
    {q:t("sfQ2"),options:[[t("sfCleanFresh"),"fresh"],[t("sfWarmSweet"),"warm_sweet"],[t("sfBoldRich"),"woody_oud"]]},
    {q:t("sfQ3"),options:[[t("sfFlowers"),"floral"],[t("sfWoodOud"),"woody_oud"],[t("sfSpices"),"spice"]]},
  ] as const;
  const [step,setStep]=useState(0);
  const [answers,setAnswers]=useState<string[]>([]);
  const result=answers.length===3?answers[2]:null;
  return <section className="mt-10 rounded-[28px] border border-stone bg-stone/60 px-5 py-7" aria-label={t("findYourScent")}>
    <p className="text-center text-xs font-bold uppercase tracking-[0.25em] text-earth">{t("scentFinderKicker")}</p>
    <h2 className="mt-2 text-center font-serif text-3xl">{t("scentFinderTitle")}</h2>
    {!result?<div className="mx-auto mt-6 max-w-xl text-center">
      <p className="text-sm font-semibold text-charcoal/80">{t("questionOf",{n:step+1})}</p>
      <p className="mt-2 text-lg font-semibold">{questions[step].q}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {questions[step].options.map(([label,mood])=>(
          <button key={label} onClick={()=>{setAnswers(a=>[...a,mood]);setStep(s=>s+1);}}
            className="min-h-[52px] rounded-full border px-5 font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth"
            style={{background:family(mood).bg,borderColor:family(mood).deep+"66",color:family(mood).text}}>{label}</button>))}
      </div>
      {step>0&&<button onClick={()=>{setStep(0);setAnswers([]);}} className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4">{t("startAgain")}</button>}
    </div>:<div className="mx-auto mt-6 max-w-xl text-center">
      <p className="text-lg">{t("startWithFamily",{family:familyLabel(result,lang,family(result).label)})}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button onClick={()=>onPick(result)} className={btn}>{t("showFamilyPerfumes",{family:familyLabel(result,lang,family(result).label)})}</button>
        <button onClick={()=>{setStep(0);setAnswers([]);}} className={btnGhost}>{t("answerAgain")}</button>
      </div>
    </div>}
  </section>;
}

export default function Home(){ return <Suspense fallback={<div className="pt-10"><Skeletons/></div>}><Shop/></Suspense>; }
