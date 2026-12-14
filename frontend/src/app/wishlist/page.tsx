"use client";
import Link from "next/link";
import React from "react";
import { egp } from "@/lib/api";
import { BottleArt, btn } from "@/components/ui";
import { useStore } from "@/lib/store";
export default function WishlistPage(){
  const {wishlist,toggleWish}=useStore();
  return <div className="mx-auto max-w-6xl pb-12 pt-6">
    <h1 className="font-serif text-4xl">Wishlist</h1>
    {wishlist.length===0?<div className="mt-8 rounded-[28px] border border-stone bg-white/50 p-10 text-center">
      <p className="font-serif text-2xl">Nothing saved yet</p><p className="mt-2 text-sm text-charcoal/65">Tap the heart on any perfume to save it here.</p>
      <Link href="/" className={`${btn} mt-5`}>Shop perfumes</Link></div>
    :<div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{wishlist.map(w=>(
      <article key={w.id} className="overflow-hidden rounded-3xl border border-stone bg-white/55">
        <Link href={`/product/${w.slug}`}><BottleArt name={w.name} familyKey={w.scent_family} className="aspect-[4/4] w-full"/></Link>
        <div className="p-4"><p className="text-[11px] font-bold uppercase tracking-wider text-earth">{w.gender_label}</p>
        <Link href={`/product/${w.slug}`} className="mt-1 block font-serif text-xl hover:underline">{w.name}</Link>
        <p className="mt-1 font-bold">{egp(w.price)}</p>
        <button onClick={()=>toggleWish(w)} className="mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4">Remove</button></div>
      </article>))}</div>}
  </div>;
}
