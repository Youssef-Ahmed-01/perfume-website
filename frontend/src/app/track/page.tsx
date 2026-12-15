"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";
import { api, egp, validEgyptianPhone } from "@/lib/api";
import { btn, inputCls } from "@/components/ui";
import { useStore } from "@/lib/store";

type Tracked={code:string;status:string;payment_method:string;payment_status:string;city:string;governorate:string;total:string;created_at:string;items:{name:string;quantity:number;line_total:string}[]};
const STATUS_LABEL:Record<string,string>={pending:"Pending confirmation",confirmed:"Confirmed",processing:"Being prepared",shipped:"Shipped",delivered:"Delivered",cancelled:"Cancelled",return_requested:"Return requested",returned:"Returned"};

function Track(){
  const params=useSearchParams();
  const {guestOrders}=useStore();
  const [code,setCode]=useState("");
  const [phone,setPhone]=useState("");
  const [result,setResult]=useState<Tracked|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [rec,setRec]=useState({name:"",email:"",phone:""});
  const [recResult,setRecResult]=useState<any[]|null>(null);
  const [recError,setRecError]=useState("");
  useEffect(()=>{ const c=params.get("code"); if(c) setCode(c); },[params]);

  const track=async(c=code,p=phone)=>{
    setError(""); setResult(null);
    if(!c.trim()){setError("Enter your order code.");return;}
    if(!validEgyptianPhone(p)){setError("Enter the mobile number used at checkout.");return;}
    setBusy(true);
    try{ setResult(await api<Tracked>("/api/orders/track/",{method:"POST",body:JSON.stringify({code:c.trim(),phone:p})})); }
    catch(e:any){ setError(e.message); } finally{ setBusy(false); }
  };
  const recover=async(ev:React.FormEvent)=>{
    ev.preventDefault(); setRecError(""); setRecResult(null);
    try{ const d=await api<{orders:any[]}>("/api/orders/recover-code/",{method:"POST",body:JSON.stringify(rec)}); setRecResult(d.orders); }
    catch(e:any){ setRecError(e.message); }
  };
  return <div className="mx-auto max-w-3xl pb-12 pt-6">
    <h1 className="font-serif text-4xl">My Orders & Tracking</h1>
    {guestOrders.length>0&&<section className="mt-6 rounded-[28px] border border-stone bg-white/50 p-5" aria-label="Orders on this device">
      <h2 className="font-serif text-2xl">Orders on this device</h2>
      <ul className="mt-3 divide-y divide-stone">{guestOrders.map(o=>(
        <li key={o.code} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div><p className="font-bold">{o.code}</p><p className="text-sm text-charcoal/60">{new Date(o.date).toLocaleDateString("en-EG")} · {egp(o.total)}</p></div>
          <button className="inline-flex min-h-[48px] items-center rounded-full border border-sand bg-white/70 px-5 text-sm font-bold" onClick={()=>{setCode(o.code);setPhone(o.phone);track(o.code,o.phone);}}>Track</button>
        </li>))}</ul>
    </section>}
    <section className="mt-6 rounded-[28px] border border-stone bg-white/50 p-5 sm:p-7" aria-label="Track an order">
      <h2 className="font-serif text-2xl">Track an order</h2>
      <p className="mt-1 text-sm text-charcoal/65">For your privacy, tracking needs both your order code and the phone number used at checkout.</p>
      <form className="mt-5 space-y-4" onSubmit={e=>{e.preventDefault();track();}}>
        <div><label htmlFor="code" className="mb-1.5 block text-sm font-bold">Order code</label>
        <input id="code" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="JACKAL-XXXXXX" className={inputCls}/></div>
        <div><label htmlFor="phone" className="mb-1.5 block text-sm font-bold">Mobile number</label>
        <input id="phone" value={phone} onChange={e=>setPhone(e.target.value)} inputMode="tel" placeholder="01012345678" className={inputCls}/></div>
        {error&&<p role="alert" className="rounded-2xl bg-[#F6E3DE] px-4 py-3 font-semibold text-[#7A2E22]">{error}</p>}
        <button disabled={busy} className={`${btn} w-full !min-h-[56px]`}>{busy?"Checking…":"Track order"}</button>
      </form>
      {result&&<div className="mt-6 rounded-3xl bg-stone/60 p-5" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-serif text-2xl">{result.code}</p>
        <span className="rounded-full bg-charcoal px-3 py-1.5 text-sm font-bold text-ivory">{STATUS_LABEL[result.status]||result.status}</span></div>
        <p className="mt-2 text-sm text-charcoal/70">{result.city}, {result.governorate} · Total {egp(result.total)} · Cash on Delivery</p>
        <ul className="mt-4 divide-y divide-sand/50">{result.items.map((i,x)=><li key={x} className="flex justify-between py-2.5 text-sm"><span>{i.name} × {i.quantity}</span><strong>{egp(i.line_total)}</strong></li>)}</ul>
      </div>}
    </section>
    <section className="mt-6 rounded-[28px] border border-stone bg-white/50 p-5 sm:p-7" aria-label="Lost your order code">
      <h2 className="font-serif text-2xl">Lost your order code?</h2>
      <p className="mt-1 text-sm text-charcoal/65">Enter the name, email and phone used at checkout. We only reveal the code, status and city.</p>
      <form className="mt-5 space-y-4" onSubmit={recover}>
        <input aria-label="Full name" value={rec.name} onChange={e=>setRec({...rec,name:e.target.value})} placeholder="Full name" className={inputCls}/>
        <input aria-label="Email" value={rec.email} onChange={e=>setRec({...rec,email:e.target.value})} placeholder="Email used at checkout" inputMode="email" className={inputCls}/>
        <input aria-label="Mobile number" value={rec.phone} onChange={e=>setRec({...rec,phone:e.target.value})} placeholder="01012345678" inputMode="tel" className={inputCls}/>
        {recError&&<p role="alert" className="rounded-2xl bg-[#F6E3DE] px-4 py-3 font-semibold text-[#7A2E22]">{recError}</p>}
        <button className={`${btn} w-full !min-h-[56px]`}>Recover my code</button>
      </form>
      {recResult&&<ul className="mt-5 space-y-2">{recResult.map((o:any)=>(
        <li key={o.code} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-stone/60 px-4 py-3">
          <span><strong>{o.code}</strong> · {STATUS_LABEL[o.status]||o.status} · {o.city}</span>
          <button className="min-h-[44px] font-bold underline underline-offset-4" onClick={()=>{setCode(o.code);setPhone(rec.phone);track(o.code,rec.phone);}}>Track</button>
        </li>))}</ul>}
    </section>
    <p className="mt-6 text-center text-sm text-charcoal/60">Need help? <Link href="/contact" className="font-semibold underline underline-offset-4">Contact us</Link></p>
  </div>;
}
export default function TrackPage(){ return <Suspense fallback={<p className="py-10">Loading…</p>}><Track/></Suspense>; }
