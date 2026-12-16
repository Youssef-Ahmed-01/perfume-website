"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";
import { api, validEgyptianPhone } from "@/lib/api";
import { governorateLabel, statusLabel, useLang } from "@/lib/i18n";
import { btn, inputCls } from "@/components/ui";
import { useStore } from "@/lib/store";

type Tracked={code:string;status:string;payment_method:string;payment_status:string;city:string;governorate:string;total:string;created_at:string;items:{name:string;name_ar?:string;quantity:number;line_total:string}[]};

function Track(){
  const params=useSearchParams();
  const {guestOrders}=useStore();
  const {lang,t,money}=useLang();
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
    if(!c.trim()){setError(t("enterOrderCode"));return;}
    if(!validEgyptianPhone(p)){setError(t("enterCheckoutPhone"));return;}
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
    <h1 className="font-serif text-4xl">{t("myOrdersTracking")}</h1>
    {guestOrders.length>0&&<section className="mt-6 rounded-[28px] border border-stone bg-white/50 p-5" aria-label={t("ordersOnDevice")}>
      <h2 className="font-serif text-2xl">{t("ordersOnDevice")}</h2>
      <ul className="mt-3 divide-y divide-stone">{guestOrders.map(o=>(
        <li key={o.code} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div><p className="ltr-isolate font-bold">{o.code}</p><p className="text-sm text-charcoal/60">{new Date(o.date).toLocaleDateString(lang==="ar"?"ar-EG-u-nu-latn":"en-EG")} · {money(o.total)}</p></div>
          <button className="inline-flex min-h-[48px] items-center rounded-full border border-sand bg-white/70 px-5 text-sm font-bold" onClick={()=>{setCode(o.code);setPhone(o.phone);track(o.code,o.phone);}}>{t("track")}</button>
        </li>))}</ul>
    </section>}
    <section className="mt-6 rounded-[28px] border border-stone bg-white/50 p-5 sm:p-7" aria-label={t("trackAnOrder")}>
      <h2 className="font-serif text-2xl">{t("trackAnOrder")}</h2>
      <p className="mt-1 text-sm text-charcoal/65">{t("trackPrivacy")}</p>
      <form className="mt-5 space-y-4" onSubmit={e=>{e.preventDefault();track();}}>
        <div><label htmlFor="code" className="mb-1.5 block text-sm font-bold">{t("orderCode")}</label>
        <input id="code" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="ANPU-XXXXXX" dir="ltr" className={inputCls+" ltr-isolate text-start"}/></div>
        <div><label htmlFor="phone" className="mb-1.5 block text-sm font-bold">{t("mobileNumber")}</label>
        <input id="phone" value={phone} onChange={e=>setPhone(e.target.value)} inputMode="tel" placeholder="01012345678" dir="ltr" className={inputCls+" ltr-isolate text-start"}/></div>
        {error&&<p role="alert" className="rounded-2xl bg-[#F6E3DE] px-4 py-3 font-semibold text-[#7A2E22]">{error}</p>}
        <button disabled={busy} className={`${btn} w-full !min-h-[56px]`}>{busy?t("checking"):t("trackOrder")}</button>
      </form>
      {result&&<div className="mt-6 rounded-3xl bg-stone/60 p-5" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="ltr-isolate font-serif text-2xl">{result.code}</p>
        <span className="rounded-full bg-charcoal px-3 py-1.5 text-sm font-bold text-ivory">{statusLabel(result.status,lang)}</span></div>
        <p className="mt-2 text-sm text-charcoal/70">{result.city}, {governorateLabel(result.governorate,lang)} · {t("totalAmount",{amount:money(result.total)})} · {t("cod")}</p>
        <ul className="mt-4 divide-y divide-sand/50">{result.items.map((i,x)=><li key={x} className="flex justify-between py-2.5 text-sm"><span>{lang==="ar"&&i.name_ar?i.name_ar:i.name} × {i.quantity}</span><strong>{money(i.line_total)}</strong></li>)}</ul>
      </div>}
    </section>
    <section className="mt-6 rounded-[28px] border border-stone bg-white/50 p-5 sm:p-7" aria-label={t("lostCode")}>
      <h2 className="font-serif text-2xl">{t("lostCode")}</h2>
      <p className="mt-1 text-sm text-charcoal/65">{t("lostCodeBody")}</p>
      <form className="mt-5 space-y-4" onSubmit={recover}>
        <input aria-label={t("fullName")} value={rec.name} onChange={e=>setRec({...rec,name:e.target.value})} placeholder={t("fullName")} className={inputCls}/>
        <input aria-label={t("emailLabel")} value={rec.email} onChange={e=>setRec({...rec,email:e.target.value})} placeholder={t("emailUsedCheckout")} inputMode="email" dir="ltr" className={inputCls+" ltr-isolate text-start"}/>
        <input aria-label={t("mobileNumber")} value={rec.phone} onChange={e=>setRec({...rec,phone:e.target.value})} placeholder="01012345678" inputMode="tel" dir="ltr" className={inputCls+" ltr-isolate text-start"}/>
        {recError&&<p role="alert" className="rounded-2xl bg-[#F6E3DE] px-4 py-3 font-semibold text-[#7A2E22]">{recError}</p>}
        <button className={`${btn} w-full !min-h-[56px]`}>{t("recoverMyCode")}</button>
      </form>
      {recResult&&<ul className="mt-5 space-y-2">{recResult.map((o:any)=>(
        <li key={o.code} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-stone/60 px-4 py-3">
          <span><strong className="ltr-isolate">{o.code}</strong> · {statusLabel(o.status,lang)} · {o.city}</span>
          <button className="min-h-[44px] font-bold underline underline-offset-4" onClick={()=>{setCode(o.code);setPhone(rec.phone);track(o.code,rec.phone);}}>{t("track")}</button>
        </li>))}</ul>}
    </section>
    <p className="mt-6 text-center text-sm text-charcoal/60">{t("needHelp")} <Link href="/contact" className="font-semibold underline underline-offset-4">{t("contactUsLower")}</Link></p>
  </div>;
}
export default function TrackPage(){ return <Suspense fallback={<p className="py-10">…</p>}><Track/></Suspense>; }
