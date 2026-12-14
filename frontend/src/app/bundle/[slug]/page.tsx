"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { api, Bundle, egp, Settings } from "@/lib/api";
import { BottleArt, btn } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function BundlePage(){
  const {slug}=useParams<{slug:string}>();
  const router=useRouter();
  const {addToCart,setCartOpen}=useStore();
  const [b,setB]=useState<Bundle|null>(null);
  const [settings,setSettings]=useState<Settings|null>(null);
  const [qty,setQty]=useState(1);
  const [error,setError]=useState("");
  useEffect(()=>{ window.scrollTo(0,0);
    api<Bundle>(`/api/bundles/${slug}/`).then(setB).catch(e=>setError(e.message));
    api<Settings>("/api/settings/").then(setSettings).catch(()=>{});
  },[slug]);
  if(error) return <div className="py-16 text-center"><p className="font-serif text-3xl">Bundle not found</p><Link href="/?tab=bundles" className={`${btn} mt-6`}>Back to bundles</Link></div>;
  if(!b) return <div className="animate-pulse py-8"><div className="h-10 w-1/2 rounded bg-stone"/><div className="mt-4 aspect-[4/3] rounded-[28px] bg-stone"/></div>;
  return <div className="pb-24 pt-4 lg:pb-10">
    <button onClick={()=>router.back()} className="inline-flex min-h-[44px] items-center font-semibold hover:underline">← Back</button>
    <div className="mt-2 grid gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="order-2 hidden lg:order-1 lg:block"><div className="lg:sticky lg:top-20">
        <BottleArt name={b.name} familyKey="night" imageUrl={b.image_url} test={b.is_test} className="aspect-[4/3.6] w-full rounded-[28px]"/>
        <p className="mt-2 text-center text-xs text-charcoal/55">{b.is_test?"Test placeholder image — real set photo will replace it before launch.":""}</p>
      </div></div>
      <div className="order-1 lg:order-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C4470]">Bundle · {b.items.length} perfumes · 50ml each</p>
        <h1 className="mt-1 font-serif text-4xl leading-tight sm:text-5xl">{b.name}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-3xl font-bold">{egp(b.price)}</p>
          <p className="text-lg text-charcoal/50 line-through">{egp(b.components_total)}</p>
          {Number(b.saving)>0&&<span className="rounded-full bg-[#5C4470] px-3 py-1.5 text-sm font-bold text-white">Save {egp(b.saving)}</span>}
        </div>
        {b.available_quantity===0&&<p className="mt-2 font-bold text-[#8A3B2E]">Sold out</p>}
        <div className="mt-5 flex items-center gap-3">
          <div className="flex items-center rounded-full border border-sand bg-white/60">
            <button aria-label="Decrease quantity" onClick={()=>setQty(Math.max(1,qty-1))} className="flex h-12 w-12 items-center justify-center text-xl">−</button>
            <span className="w-8 text-center font-bold">{qty}</span>
            <button aria-label="Increase quantity" onClick={()=>setQty(Math.min(b.available_quantity||99,qty+1))} className="flex h-12 w-12 items-center justify-center text-xl">+</button>
          </div>
          <button disabled={b.available_quantity===0} onClick={()=>{addToCart({type:"bundle",id:b.id,name:b.name,unit_price:b.price,slug:b.slug,scent_family:"night"},qty);setCartOpen(true);}} className={`${btn} flex-1 !min-h-[54px] text-base`}>Add bundle</button>
        </div>
        <div className="mt-5 rounded-3xl border border-stone bg-white/55 p-5 text-sm leading-relaxed">
          <p><strong>Cash on Delivery</strong> — pay when it arrives.</p>
          <p className="mt-1">Delivery {settings?egp(settings.delivery_fee):"—"}, free over {settings?egp(settings.free_delivery_threshold):"—"} (after offers). {settings?.delivery_estimate||""}.</p>
        </div>
        <div className="mt-6 lg:hidden"><BottleArt name={b.name} familyKey="night" imageUrl={b.image_url} test={b.is_test} className="aspect-[4/3.2] w-full rounded-[28px]"/></div>
        {b.description&&<p className="mt-6 leading-relaxed text-charcoal/80">{b.description}</p>}
        <h2 className="mt-8 font-serif text-2xl">Inside this bundle</h2>
        <ul className="mt-3 divide-y divide-stone rounded-3xl border border-stone bg-white/55 px-5">
          {b.items.map(i=><li key={i.variant_id} className="flex items-center justify-between gap-3 py-4">
            <div><Link href={`/product/${i.product_slug}`} className="font-serif text-lg hover:underline">{i.product_name}</Link>
            <p className="text-xs font-semibold uppercase tracking-wider text-earth">{i.size_ml}ml × {i.quantity}</p></div>
            <p className="font-semibold">{egp(i.unit_price)}</p></li>)}
        </ul>
      </div>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sand/60 bg-ivory/97 px-4 py-3 backdrop-blur lg:hidden">
      <div className="flex items-center gap-3"><div><p className="font-serif leading-tight">{b.name}</p><p className="font-bold">{egp(b.price)}</p></div>
      <button disabled={b.available_quantity===0} onClick={()=>{addToCart({type:"bundle",id:b.id,name:b.name,unit_price:b.price,slug:b.slug,scent_family:"night"},qty);setCartOpen(true);}} className={`${btn} flex-1 !min-h-[54px]`}>Add bundle</button></div>
    </div>
  </div>;
}
