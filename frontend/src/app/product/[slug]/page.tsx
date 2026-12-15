"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { api, egp, family, Offer, offerForProduct, offerLabel, Paged, Product, Settings } from "@/lib/api";
import { BottleArt, btn, btnGhost, ProductCard } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function ProductPage(){
  const {slug}=useParams<{slug:string}>();
  const router=useRouter();
  const {addToCart,setCartOpen,toggleWish,isWished,showToast}=useStore();
  const [p,setP]=useState<Product|null>(null);
  const [related,setRelated]=useState<Product[]>([]);
  const [offers,setOffers]=useState<Offer[]>([]);
  const [settings,setSettings]=useState<Settings|null>(null);
  const [qty,setQty]=useState(1);
  const [view,setView]=useState(0);
  const [error,setError]=useState("");
  useEffect(()=>{ window.scrollTo(0,0);
    api<Product>(`/api/products/${slug}/`).then(async prod=>{
      setP(prod);
      const rel=await api<Paged<Product>>(`/api/products/?scent_family=${prod.scent_family}`).catch(()=>null);
      if(rel) setRelated(rel.results.filter(x=>x.id!==prod.id).slice(0,4));
    }).catch(e=>setError(e.message));
    api<Paged<Offer>>("/api/offers/?page_size=100").then(d=>setOffers(d.results)).catch(()=>{});
    api<Settings>("/api/settings/").then(setSettings).catch(()=>{});
  },[slug]);
  if(error) return <div className="py-16 text-center"><p className="font-serif text-3xl">Perfume not found</p><p className="mt-2 text-charcoal/65">{error}</p><Link href="/" className={`${btn} mt-6`}>Back to shop</Link></div>;
  if(!p) return <div className="animate-pulse py-8"><div className="h-10 w-1/2 rounded bg-stone"/><div className="mt-4 aspect-[4/3] rounded-[28px] bg-stone"/></div>;
  const v=p.variants.find(x=>x.active)||p.variants[0];
  const offer=offerForProduct(p,offers);
  const views=[{label:"Bottle",url:p.image_url},{label:"Notes",url:p.image_notes_url},{label:"Box",url:p.image_box_url}];
  const add=(open=false)=>{ if(!v) return; addToCart({type:"variant",id:v.id,name:p.name,unit_price:v.price,slug:p.slug,scent_family:p.scent_family},qty); if(open) setCartOpen(true); };
  // Business days in Egypt skip Friday/Saturday.
  const deliveryDate=(businessDays:number)=>{
    const d=new Date(); let added=0;
    while(added<businessDays){ d.setDate(d.getDate()+1); if(d.getDay()!==5&&d.getDay()!==6) added++; }
    return d.toLocaleDateString("en-EG",{weekday:"short",day:"numeric",month:"short"});
  };
  const jsonLd={"@context":"https://schema.org","@type":"Product",name:p.name,
    description:p.description||undefined,brand:{"@type":"Brand",name:"JACKAL"},
    image:p.image_url||undefined,
    offers:v?{"@type":"Offer",priceCurrency:"EGP",price:Number(v.price),
      availability:v.stock>0?"https://schema.org/InStock":"https://schema.org/OutOfStock",
      url:`/product/${p.slug}`}:undefined};
  return <div className="pb-24 pt-4 lg:pb-10">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}}/>
    <button onClick={()=>router.back()} className="inline-flex min-h-[44px] items-center font-semibold underline-offset-4 hover:underline">← Back to shop</button>
    <div className="mt-2 grid gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="order-2 hidden lg:order-1 lg:block">
        <div className="lg:sticky lg:top-20">
          <BottleArt name={p.name} familyKey={p.scent_family} imageUrl={views[view].url} test={p.is_test} className="aspect-[4/4.2] w-full rounded-[28px] sm:aspect-[4/3.4]"/>
          <div className="mt-3 flex gap-2" role="group" aria-label="Product images">
            {views.map((x,i)=><button key={x.label} aria-pressed={view===i} onClick={()=>setView(i)}
              className={`min-h-[48px] flex-1 rounded-full border text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth ${view===i?"border-charcoal bg-charcoal text-ivory":"border-sand bg-white/60"}`}>{x.label}</button>)}
          </div>
          <p className="mt-2 text-center text-xs text-charcoal/55">{p.is_test?"Test placeholder image — real photo will replace it before launch.":""}</p>
        </div>
      </div>
      <div className="order-1 lg:order-2">
        <p className="text-[11px] font-bold uppercase tracking-wider" style={{color:family(p.scent_family).text}}>{p.gender_label} · {p.scent_family_label} · 50ml</p>
        <div className="mt-1 flex items-start justify-between gap-3">
          <h1 className="font-serif text-4xl leading-tight sm:text-5xl">{p.name}</h1>
          <button aria-label={isWished(p.id)?"Remove from wishlist":"Save to wishlist"} aria-pressed={isWished(p.id)}
            onClick={()=>{const added=toggleWish({id:p.id,name:p.name,slug:p.slug,price:v?.price||"0",scent_family:p.scent_family,gender_label:p.gender_label});showToast(added?"Saved to wishlist":"Removed from wishlist");}}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sand bg-white/70 text-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">{isWished(p.id)?"♥":"♡"}</button>
        </div>
        {p.inspired_by&&<p className="mt-2 text-charcoal/65">Inspired by {p.inspired_by}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-3xl font-bold">{v?egp(v.price):""}</p>
          {v?.compare_at_price&&<p className="text-lg text-charcoal/50 line-through">{egp(v.compare_at_price)}</p>}
          {offer&&<span className="rounded-full bg-[#8A3B2E] px-3 py-1.5 text-sm font-bold text-white">{offerLabel(offer)} — {offer.name}</span>}
        </div>
        {v&&v.stock===0?<p className="mt-2 font-bold text-[#8A3B2E]">Sold out</p>:v&&v.stock<=3?<p className="mt-2 font-bold text-[#8A3B2E]">Only {v.stock} left</p>:null}
        <div className="mt-5 flex items-center gap-3">
          <div className="flex items-center rounded-full border border-sand bg-white/60">
            <button aria-label="Decrease quantity" onClick={()=>setQty(Math.max(1,qty-1))} className="flex h-12 w-12 items-center justify-center text-xl">−</button>
            <span className="w-8 text-center font-bold">{qty}</span>
            <button aria-label="Increase quantity" onClick={()=>setQty(Math.min(v?.stock||99,qty+1))} className="flex h-12 w-12 items-center justify-center text-xl">+</button>
          </div>
          <button disabled={!v||v.stock===0} onClick={()=>add(true)} className={`${btn} flex-1 !min-h-[54px] text-base`}>Add to cart</button>
        </div>
        <div className="mt-5 rounded-3xl border border-stone bg-white/55 p-5 text-sm leading-relaxed">
          <p><strong>Cash on Delivery</strong> — pay when it arrives.</p>
          <p className="mt-1">Delivery {settings?egp(settings.delivery_fee):"—"}, free over {settings?egp(settings.free_delivery_threshold):"—"} (after offers). {settings?.delivery_estimate||""} — order today, arrives about {deliveryDate(2)}–{deliveryDate(5)}.</p>
          <p className="mt-1">Card payment coming soon.</p>
        </div>
        <div className="mt-6 lg:hidden">
          <BottleArt name={p.name} familyKey={p.scent_family} imageUrl={views[view].url} test={p.is_test} className="aspect-[4/3.6] w-full rounded-[28px]"/>
          <div className="mt-3 flex gap-2" role="group" aria-label="Product images">
            {views.map((x,i)=><button key={x.label} aria-pressed={view===i} onClick={()=>setView(i)}
              className={`min-h-[48px] flex-1 rounded-full border text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth ${view===i?"border-charcoal bg-charcoal text-ivory":"border-sand bg-white/60"}`}>{x.label}</button>)}
          </div>
        </div>
        {p.quote&&<p className="mt-7 font-serif text-2xl italic text-earth">“{p.quote}”</p>}
        {p.description&&<p className="mt-4 leading-relaxed text-charcoal/80">{p.description}</p>}
        {(p.notes_top||p.notes_heart||p.notes_base)&&<div className="mt-7 grid gap-3 sm:grid-cols-3">
          {[["Top notes",p.notes_top],["Heart notes",p.notes_heart],["Base notes",p.notes_base]].filter(([,x])=>x).map(([label,x])=>(
            <div key={label} className="rounded-3xl p-4" style={{background:family(p.scent_family).bg}}><p className="text-xs font-bold uppercase tracking-wider" style={{color:family(p.scent_family).text}}>{label}</p><p className="mt-1.5 font-medium">{x}</p></div>))}
        </div>}
        <section className="mt-10" aria-label="Reviews">
          <h2 className="font-serif text-3xl">Reviews</h2>
          {p.approved_reviews.length===0
            ? <p className="mt-3 rounded-3xl border border-stone bg-white/50 p-5 text-sm text-charcoal/70">No reviews yet. Reviews appear here only from delivered orders — we never invent them.</p>
            : <ul className="mt-4 space-y-3">{p.approved_reviews.map(r=>(
              <li key={r.id} className="rounded-3xl border border-stone bg-white/55 p-5">
                <p aria-label={`${r.rating} out of 5 stars`} className="text-earth">{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</p>
                {r.title&&<p className="mt-1 font-bold">{r.title}</p>}<p className="mt-1 text-sm leading-relaxed">{r.body}</p>
                <p className="mt-2 text-xs font-semibold text-charcoal/55">{r.customer_name} · Verified buyer</p>
              </li>))}</ul>}
        </section>
      </div>
    </div>
    {related.length>0&&<section className="mt-14"><h2 className="font-serif text-3xl">More {p.scent_family_label} perfumes</h2>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{related.map(x=><ProductCard key={x.id} p={x} offers={offers} onQuick={()=>router.push(`/product/${x.slug}`)}/>)}</div></section>}
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sand/60 bg-ivory/97 px-4 py-3 backdrop-blur lg:hidden">
      <div className="flex items-center gap-3"><div><p className="font-serif leading-tight">{p.name}</p><p className="font-bold">{v?egp(v.price):""}</p></div>
      <button disabled={!v||v.stock===0} onClick={()=>add(true)} className={`${btn} flex-1 !min-h-[54px]`}>Add to cart</button></div>
    </div>
  </div>;
}
