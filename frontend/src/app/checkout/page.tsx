"use client";
import Link from "next/link";
import React, { useMemo, useRef, useState } from "react";
import { api, egp, GOVERNORATES, validEgyptianPhone } from "@/lib/api";
import { btn, CartLines, inputCls, QuoteSummary } from "@/components/ui";
import { useStore } from "@/lib/store";

type Result={code:string;total:string;status:string};
export default function CheckoutPage(){
  const {cart,clearCart,saveGuestOrder}=useStore();
  const [form,setForm]=useState({customer_name:"",phone:"",email:"",governorate:"",city:"",address_line:"",delivery_instructions:""});
  const [errors,setErrors]=useState<Record<string,string>>({});
  const [submitting,setSubmitting]=useState(false);
  const [serverError,setServerError]=useState("");
  const [result,setResult]=useState<Result|null>(null);
  const [copied,setCopied]=useState(false);
  const idempotency=useRef<string>("");
  if(!idempotency.current && typeof crypto!=="undefined") idempotency.current=crypto.randomUUID();
  const set=(k:string,v:string)=>{setForm(f=>({...f,[k]:v}));setErrors(e=>({...e,[k]:""}));};

  const validate=()=>{
    const e:Record<string,string>={};
    if(form.customer_name.trim().length<2) e.customer_name="Please enter your full name.";
    if(!validEgyptianPhone(form.phone)) e.phone="Enter a valid Egyptian mobile, e.g. 01012345678.";
    if(form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email="Enter a valid email, or leave it empty.";
    if(!form.governorate) e.governorate="Please choose your governorate.";
    if(!form.city.trim()) e.city="Please enter your city / area.";
    if(form.address_line.trim().length<8) e.address_line="Please enter your full address (street, building, floor/apartment).";
    setErrors(e); return Object.keys(e).length===0;
  };

  const submit=async(ev:React.FormEvent)=>{
    ev.preventDefault(); setServerError("");
    if(!cart.length){setServerError("Your cart is empty.");return;}
    if(!validate()){ document.querySelector("[aria-invalid='true']")?.scrollIntoView({behavior:"smooth",block:"center"}); return; }
    setSubmitting(true);
    try{
      const data=await api<Result>("/api/checkout/",{method:"POST",body:JSON.stringify({
        ...form, payment_method:"cod", idempotency_key:idempotency.current,
        items:cart.map(x=>({type:x.type,id:x.id,quantity:x.quantity})),
      })});
      saveGuestOrder({code:data.code,total:data.total,phone:form.phone,date:new Date().toISOString()});
      setResult(data); clearCart(); window.scrollTo(0,0);
    }catch(err:any){ setServerError(err.message||"Could not place your order. Please try again."); }
    finally{ setSubmitting(false); }
  };

  if(result) return <div className="mx-auto max-w-2xl pb-14 pt-10 text-center">
    <p className="text-5xl" aria-hidden>✓</p>
    <h1 className="mt-3 font-serif text-4xl">Order placed</h1>
    <p className="mt-3 text-charcoal/70">Thank you. Pay <strong>{egp(result.total)}</strong> in cash when your order arrives.</p>
    <div className="mt-7 rounded-[28px] border border-sand bg-white/65 p-6">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-earth">Your order code</p>
      <p className="mt-2 font-serif text-4xl tracking-wide">{result.code}</p>
      <p className="mt-2 text-sm text-charcoal/65">Keep this code with your phone number to track your order. It is also saved on this device.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button className={btn} onClick={async()=>{try{await navigator.clipboard.writeText(result.code);setCopied(true);}catch{}}}>{copied?"Copied ✓":"Copy code"}</button>
        <Link href={`/track?code=${encodeURIComponent(result.code)}`} className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-sand bg-white/60 px-6 text-sm font-semibold">Track this order</Link>
      </div>
    </div>
    <Link href="/" className="mt-6 inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4">Continue shopping</Link>
  </div>;

  const field=(label:string,key:keyof typeof form,props:any={})=>(
    <div>
      <label htmlFor={key} className="mb-1.5 block text-sm font-bold">{label}</label>
      <input id={key} value={form[key]} onChange={e=>set(key,e.target.value)} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key]?`${key}-err`:undefined} className={inputCls} {...props}/>
      {errors[key]&&<p id={`${key}-err`} role="alert" className="mt-1.5 text-sm font-semibold text-[#8A3B2E]">{errors[key]}</p>}
    </div>
  );

  return <div className="mx-auto max-w-6xl pb-12 pt-6">
    <h1 className="font-serif text-4xl">Checkout</h1>
    <p className="mt-2 text-charcoal/65">Guest checkout — no account needed. Cash on Delivery.</p>
    {!cart.length?<div className="mt-8 rounded-[28px] border border-stone bg-white/50 p-10 text-center"><p className="font-serif text-2xl">Your cart is empty</p><Link href="/" className={`${btn} mt-5`}>Shop perfumes</Link></div>
    :<form onSubmit={submit} noValidate className="mt-7 grid items-start gap-8 lg:grid-cols-[1fr_400px]">
      <div className="space-y-5 rounded-[28px] border border-stone bg-white/45 p-5 sm:p-7">
        {field("Full name","customer_name",{autoComplete:"name",placeholder:"Your name"})}
        {field("Mobile number","phone",{autoComplete:"tel",inputMode:"tel",placeholder:"01012345678"})}
        {field("Email (optional, for order-code recovery)","email",{autoComplete:"email",inputMode:"email",placeholder:"you@example.com"})}
        <div>
          <label htmlFor="governorate" className="mb-1.5 block text-sm font-bold">Governorate</label>
          <select id="governorate" value={form.governorate} onChange={e=>set("governorate",e.target.value)} aria-invalid={Boolean(errors.governorate)} className={inputCls}>
            <option value="">Choose governorate</option>
            {GOVERNORATES.map(g=><option key={g} value={g}>{g}</option>)}
          </select>
          {errors.governorate&&<p role="alert" className="mt-1.5 text-sm font-semibold text-[#8A3B2E]">{errors.governorate}</p>}
        </div>
        {field("City / area","city",{autoComplete:"address-level2",placeholder:"e.g. Nasr City"})}
        {field("Full address","address_line",{autoComplete:"street-address",placeholder:"Street, building, floor / apartment"})}
        <details className="rounded-2xl border border-stone bg-ivory/70 px-4 py-1">
          <summary className="flex min-h-[52px] cursor-pointer items-center font-semibold">Delivery instructions (optional)</summary>
          <textarea value={form.delivery_instructions} onChange={e=>set("delivery_instructions",e.target.value)} rows={3}
            placeholder="Landmark, best time to deliver…" className="mb-4 w-full rounded-2xl border border-sand bg-white/70 px-4 py-3 text-base focus:border-earth focus:outline-none"/>
        </details>
        <fieldset>
          <legend className="mb-2 text-sm font-bold">Payment</legend>
          <label className="flex min-h-[60px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-charcoal bg-white/70 px-4 font-semibold">
            <input type="radio" name="pay" checked readOnly className="h-5 w-5 accent-[#252722]"/> Cash on Delivery — pay when it arrives
          </label>
          <label className="mt-2 flex min-h-[60px] cursor-not-allowed items-center gap-3 rounded-2xl border border-stone bg-stone/40 px-4 font-semibold text-charcoal/50">
            <input type="radio" name="pay" disabled className="h-5 w-5"/> Card payment <span className="rounded-full bg-sand/60 px-2.5 py-1 text-xs font-bold text-charcoal">Coming soon</span>
          </label>
        </fieldset>
        {serverError&&<p role="alert" className="rounded-2xl bg-[#F6E3DE] px-4 py-3 font-semibold text-[#7A2E22]">{serverError}</p>}
        <button type="submit" disabled={submitting} className={`${btn} w-full !min-h-[58px] text-base`}>{submitting?"Placing your order…":"Place order — Cash on Delivery"}</button>
      </div>
      <div className="space-y-4 lg:sticky lg:top-20">
        <div className="rounded-[28px] border border-stone bg-white/45 px-5"><CartLines compact/></div>
        <QuoteSummary showCheckout={false}/>
      </div>
    </form>}
  </div>;
}
