"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, Bundle, FAMILIES, Offer, Paged, Product } from "@/lib/api";
import { familyLabel, productName, useLang } from "@/lib/i18n";
import { BottleArt, btn, btnGhost, BundleCard, ProductCard, Skeletons } from "@/components/ui";

type ShopState = { tab:string; search:string; sort:string; mood:string; collection:string; page:number; scrollY:number };
const DEFAULTS:ShopState={tab:"perfumes",search:"",sort:"",mood:"",collection:"",page:1,scrollY:0};

function Shop() {
  const params=useSearchParams();
  const [state,setState]=useState<ShopState>(DEFAULTS);
  const [products,setProducts]=useState<Product[]>([]);
  const [bundles,setBundles]=useState<Bundle[]>([]);
  const [offers,setOffers]=useState<Offer[]>([]);
  const [total,setTotal]=useState(0);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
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
  const {lang,t,money}=useLang();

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

  useEffect(()=>{ api<Paged<Offer>>("/api/offers/?page_size=100").then(d=>setOffers(d.results)).catch(()=>{}); },[]);

  const fetchSeq=useRef(0);
  const fetchData=useCallback(async()=>{
    const seq=++fetchSeq.current;
    setLoading(true); setError("");
    try{
      if(state.tab==="bundles"){
        const q=new URLSearchParams({page_size:"100"}); if(state.search) q.set("search",state.search);
        const d=await api<Paged<Bundle>>(`/api/bundles/?${q}`);
        if(seq!==fetchSeq.current) return;
        setBundles(d.results);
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
  const clearFilters=()=>{update({search:"",mood:"",collection:"",page:1});glideToGrid();};

  const isHome=state.tab==="perfumes"&&!state.search&&!state.mood&&!state.collection;
  return <div className="pb-4" onClickCapture={()=>{try{sessionStorage.setItem("deep_shop_state",JSON.stringify({...state,scrollY:window.scrollY}));}catch{}}}>
    {isHome&&<section className="pb-1 pt-5 text-center">
      <h1 className="font-serif text-3xl leading-tight">{t("heroTitle")}</h1>
      <p className="mt-1 text-sm text-charcoal/65">{t("heroSub")}</p>
    </section>}
    {/* Tabs stay in place, scroll away naturally */}
    <div className="flex justify-center pt-3" role="tablist" aria-label={t("shop")}>
      <div className="flex rounded-full border border-sand bg-white/60 p-1">
        {(["perfumes","bundles"] as const).map(tab=>(
          <button key={tab} role="tab" aria-selected={state.tab===tab}
            onClick={()=>{update({tab,page:1});glideToGrid();}}
            className={`min-h-[44px] rounded-full px-5 text-sm font-bold capitalize transition focus:outline-none focus-visible:ring-2 focus-visible:ring-earth sm:px-7 ${state.tab===tab?"bg-charcoal text-ivory":"text-charcoal hover:bg-stone"}`}>
            {tab==="bundles"?t("bundles"):t("perfumes")}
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
          className="min-h-[48px] w-full rounded-full border border-sand bg-white/70 ps-11 pe-12 text-base placeholder:text-charcoal/45 focus:border-earth focus:outline-none focus:ring-2 focus:ring-sand/60"/>
        {state.search&&<button aria-label={t("clearSearch")} onClick={()=>update({search:"",page:1})} className="absolute end-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-xl hover:bg-stone">×</button>}
        {searchFocus&&state.tab==="perfumes"&&state.search.trim().length>=2&&suggestions.length>0&&(
          <ul className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-3xl border border-sand bg-ivory shadow-2xl" role="listbox" aria-label={t("searchSuggestions")}>
            {suggestions.map(p=>{ const v=p.variants.find(x=>x.active)||p.variants[0]; return (
              <li key={p.id}><Link href={`/product/${p.slug}`} onClick={()=>saveRecent(state.search)}
                className="flex min-h-[64px] items-center gap-3 px-3 py-2 hover:bg-stone/70 focus:bg-stone/70 focus:outline-none">
                <BottleArt name={productName(p,lang)} familyKey={p.scent_family} imageUrl={p.image_url} compact className="h-12 w-10 shrink-0 rounded-3xl"/>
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
        className="min-h-[48px] max-w-[118px] rounded-full border border-sand bg-white/70 px-3 text-sm font-semibold focus:border-earth focus:outline-none sm:max-w-none">
        <option value="">{t("featured")}</option><option value="price_asc">{t("priceLow")}</option><option value="price_desc">{t("priceHigh")}</option><option value="newest">{t("newest")}</option>
      </select>}
    </div>

    {/* Shop by mood — coloured buttons, one sideways row */}
    {state.tab==="perfumes"&&<div className="relative mt-3">
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 pe-8" role="group" aria-label={t("shopByMood")}>
        <button aria-pressed={!state.mood} onClick={()=>{update({mood:"",page:1});glideToGrid();}}
          className={`min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth ${!state.mood?"border-charcoal bg-charcoal text-ivory":"border-sand bg-white/60"}`}>{t("allMoods")}</button>
        {Object.entries(FAMILIES).map(([key,f])=>{
          const selected=state.mood===key;
          return <button key={key} aria-pressed={selected} onClick={()=>{update({mood:selected?"":key,page:1});glideToGrid();}}
            className="min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-earth"
            style={selected?{background:f.deep,borderColor:f.deep,color:"#fff"}:{background:f.bg,borderColor:f.deep+"66",color:f.text}}>{familyLabel(key,lang,f.label)}</button>;
        })}
      </div>
      <div className="mood-fade pointer-events-none absolute inset-y-0 end-0 w-10" aria-hidden/>
    </div>}

    {state.collection&&state.tab==="perfumes"&&<div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <span className="rounded-full bg-charcoal px-3 py-1.5 font-semibold capitalize text-ivory">{state.collection==="mens"?t("collectionMens"):state.collection==="womens"?t("collectionWomens"):t("collectionUnisex")}</span>
      <button onClick={clearFilters} className="inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4">{t("clearFilters")}</button>
    </div>}

    <div ref={gridRef} className="scroll-mt-20 pt-4">
      {error&&<div role="alert" className="rounded-3xl border border-dangerbg bg-dangerbg p-6 text-center"><p className="font-semibold text-danger">{error}</p><button onClick={fetchData} className={`${btn} mt-4`}>{t("tryAgain")}</button></div>}

      {!error&&loading&&<Skeletons/>}

      {!error&&!loading&&state.tab==="perfumes"&&<>
        {isHome&&<h2 className="mb-1 font-serif text-2xl">{t("featuredPerfumes")}</h2>}
        <p className="mb-3 text-sm text-charcoal/65" aria-live="polite">{total===0?t("noPerfumesFound"):t("perfumesCount",{n:total})}</p>
        {products.length===0
          ? <div className="rounded-3xl border border-stone bg-white/50 p-10 text-center"><p className="font-serif text-2xl">{t("noMatch")}</p><p className="mt-2 text-sm text-charcoal/65">{t("noMatchBody")}</p><button onClick={clearFilters} className={`${btn} mt-5`}>{t("clearFilters")}</button></div>
          : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{products.map((p,i)=><ProductCard key={p.id} p={p} offers={offers} priority={i<4}/>)}</div>}

        {pages>1&&<nav className="mt-8 flex items-center justify-center gap-2" aria-label={t("perfumePages")}>
          <button disabled={state.page<=1} onClick={()=>{update({page:state.page-1});glideToGrid();}} className={`${btnGhost} px-5 disabled:opacity-40`}>{t("previous")}</button>
          {pageWindow(state.page,pages).map((n,i)=>n===0
            ? <span key={`gap-${i}`} className="px-1 text-charcoal/50" aria-hidden>…</span>
            : <button key={n} aria-current={state.page===n?"page":undefined} onClick={()=>{update({page:n});glideToGrid();}}
              className={`flex h-11 w-11 items-center justify-center rounded-full font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth ${state.page===n?"bg-charcoal text-ivory":"border border-sand bg-white/60"}`}>{n}</button>)}
          <button disabled={state.page>=pages} onClick={()=>{update({page:state.page+1});glideToGrid();}} className={`${btnGhost} px-5 disabled:opacity-40`}>{t("next")}</button>
        </nav>}
      </>}

      {!error&&!loading&&isHome&&<section className="mt-10" aria-label={t("collections")}>
        <h2 className="font-serif text-2xl">{t("collections")}</h2>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-5">
          {([["mens",t("mensShort")],["womens",t("womensShort")],["unisex",t("unisexShort")]] as const).map(([key,label])=>(
            <Link key={key} href={`/?collection=${key}`} onClick={()=>{update({collection:key,tab:"perfumes",page:1});glideToGrid();}}
              className="flex min-h-[88px] items-center justify-center rounded-3xl border border-stone bg-white/55 px-2 text-center font-serif text-lg hover:bg-stone/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-earth sm:min-h-[120px] sm:text-2xl">{label}</Link>))}
        </div>
      </section>}

      {!error&&!loading&&state.tab==="bundles"&&<>
        <p className="mb-3 text-sm text-charcoal/65">{bundles.length?t("bundlesCount",{n:bundles.length}):t("bundlesIntro")}</p>
        {bundles.length===0
          ? <div className="rounded-3xl border border-stone bg-white/50 p-10 text-center"><p className="font-serif text-2xl">{t("noBundlesMatch")}</p><button onClick={clearFilters} className={`${btn} mt-5`}>{t("clearSearch")}</button></div>
          : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{bundles.map(b=><BundleCard key={b.id} b={b}/>)}</div>}
      </>}
    </div>

  </div>;
}

function pageWindow(page:number,pages:number):number[]{
  if(pages<=7) return Array.from({length:pages},(_,i)=>i+1);
  const keep=[1,page-1,page,page+1,pages].filter((n,i,a)=>n>=1&&n<=pages&&a.indexOf(n)===i).sort((a,b)=>a-b);
  const out:number[]=[]; keep.forEach((n,i)=>{ if(i&&n-keep[i-1]>1) out.push(0); out.push(n); }); return out;
}

export default function Home(){ return <Suspense fallback={<div className="pt-10"><Skeletons/></div>}><Shop/></Suspense>; }
