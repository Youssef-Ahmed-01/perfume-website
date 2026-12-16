"use client";
import Link from "next/link";
import React, { useMemo, useRef, useState } from "react";
import { api, GOVERNORATES, validEgyptianPhone } from "@/lib/api";
import { governorateLabel, useLang } from "@/lib/i18n";
import { btn, CartLines, inputCls, QuoteSummary } from "@/components/ui";
import { useStore } from "@/lib/store";

type Result={code:string;total:string;status:string};
export default function CheckoutPage(){
  const {cart,clearCart,saveGuestOrder}=useStore();
  const {lang,t,money}=useLang();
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
    if(form.customer_name.trim().length<2) e.customer_name=t("errName");
    if(!validEgyptianPhone(form.phone)) e.phone=t("errPhone");
    if(form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email=t("errEmail");
    if(!form.governorate) e.governorate=t("errGovernorate");
    if(!form.city.trim()) e.city=t("errCity");
    if(form.address_line.trim().length<8) e.address_line=t("errAddress");
    setErrors(e); return Object.keys(e).length===0;
  };

  const submit=async(ev:React.FormEvent)=>{
    ev.preventDefault(); setServerError("");
    if(!cart.length){setServerError(t("cartEmptyError"));return;}
    if(!validate()){ document.querySelector("[aria-invalid='true']")?.scrollIntoView({behavior:"smooth",block:"center"}); return; }
    setSubmitting(true);
    try{
      const data=await api<Result>("/api/checkout/",{method:"POST",body:JSON.stringify({
        ...form, payment_method:"cod", idempotency_key:idempotency.current,
        items:cart.map(x=>({type:x.type,id:x.id,quantity:x.quantity})),
      })});
      saveGuestOrder({code:data.code,total:data.total,phone:form.phone,date:new Date().toISOString()});
      setResult(data); clearCart(); window.scrollTo(0,0);
    }catch(err:any){ setServerError(err.message||t("couldNotPlaceOrder")); }
    finally{ setSubmitting(false); }
  };

  if(result) return <div className="mx-auto max-w-2xl pb-14 pt-10 text-center">
    <p className="text-5xl" aria-hidden>✓</p>
    <h1 className="mt-3 font-serif text-4xl">{t("orderPlaced")}</h1>
    <p className="mt-3 text-charcoal/70">{t("orderPlacedBody",{amount:money(result.total)})}</p>
    <div className="mt-7 rounded-[28px] border border-sand bg-white/65 p-6">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-earth">{t("yourOrderCode")}</p>
      <p className="ltr-isolate mt-2 font-serif text-4xl tracking-wide">{result.code}</p>
      <p className="mt-2 text-sm text-charcoal/65">{t("keepCode")}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button className={btn} onClick={async()=>{try{await navigator.clipboard.writeText(result.code);setCopied(true);}catch{}}}>{copied?`${t("copied")} ✓`:t("copyCode")}</button>
        <Link href={`/track?code=${encodeURIComponent(result.code)}`} className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-sand bg-white/60 px-6 text-sm font-semibold">{t("trackThisOrder")}</Link>
      </div>
    </div>
    <Link href="/" className="mt-6 inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4">{t("continueShopping")}</Link>
  </div>;

  const field=(label:string,key:keyof typeof form,props:any={})=>(
    <div>
      <label htmlFor={key} className="mb-1.5 block text-sm font-bold">{label}</label>
      <input id={key} value={form[key]} onChange={e=>set(key,e.target.value)} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key]?`${key}-err`:undefined} className={inputCls} {...props}/>
      {errors[key]&&<p id={`${key}-err`} role="alert" className="mt-1.5 text-sm font-semibold text-[#8A3B2E]">{errors[key]}</p>}
    </div>
  );

  return <div className="mx-auto max-w-6xl pb-12 pt-6">
    <h1 className="font-serif text-4xl">{t("checkoutTitle")}</h1>
    <p className="mt-2 text-charcoal/65">{t("guestCheckoutNote")}</p>
    {!cart.length?<div className="mt-8 rounded-[28px] border border-stone bg-white/50 p-10 text-center"><p className="font-serif text-2xl">{t("cartEmpty")}</p><Link href="/" className={`${btn} mt-5`}>{t("shopPerfumes")}</Link></div>
    :<form onSubmit={submit} noValidate className="mt-7 grid items-start gap-8 lg:grid-cols-[1fr_400px]">
      <div className="space-y-5 rounded-[28px] border border-stone bg-white/45 p-5 sm:p-7">
        {field(t("fullName"),"customer_name",{autoComplete:"name",placeholder:t("yourName")})}
        {field(t("mobileNumber"),"phone",{autoComplete:"tel",inputMode:"tel",placeholder:"01012345678",dir:"ltr",className:inputCls+" ltr-isolate text-start"})}
        {field(t("emailOptionalRecovery"),"email",{autoComplete:"email",inputMode:"email",placeholder:"you@example.com",dir:"ltr",className:inputCls+" ltr-isolate text-start"})}
        <div>
          <label htmlFor="governorate" className="mb-1.5 block text-sm font-bold">{t("governorate")}</label>
          <select id="governorate" value={form.governorate} onChange={e=>set("governorate",e.target.value)} aria-invalid={Boolean(errors.governorate)} className={inputCls}>
            <option value="">{t("chooseGovernorate")}</option>
            {GOVERNORATES.map(g=><option key={g} value={g}>{governorateLabel(g,lang)}</option>)}
          </select>
          {errors.governorate&&<p role="alert" className="mt-1.5 text-sm font-semibold text-[#8A3B2E]">{errors.governorate}</p>}
        </div>
        {field(t("cityArea"),"city",{autoComplete:"address-level2",placeholder:t("cityExample")})}
        {field(t("fullAddress"),"address_line",{autoComplete:"street-address",placeholder:t("addressPlaceholder")})}
        <details className="rounded-2xl border border-stone bg-ivory/70 px-4 py-1">
          <summary className="flex min-h-[52px] cursor-pointer items-center font-semibold">{t("deliveryInstructionsOptional")}</summary>
          <textarea value={form.delivery_instructions} onChange={e=>set("delivery_instructions",e.target.value)} rows={3}
            placeholder={t("landmarkPlaceholder")} className="mb-4 w-full rounded-2xl border border-sand bg-white/70 px-4 py-3 text-base focus:border-earth focus:outline-none"/>
        </details>
        <fieldset>
          <legend className="mb-2 text-sm font-bold">{t("payment")}</legend>
          <label className="flex min-h-[60px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-charcoal bg-white/70 px-4 font-semibold">
            <input type="radio" name="pay" checked readOnly className="h-5 w-5 accent-[#252722]"/> {t("codPayWhenArrives")}
          </label>
          <label className="mt-2 flex min-h-[60px] cursor-not-allowed items-center gap-3 rounded-2xl border border-stone bg-stone/40 px-4 font-semibold text-charcoal/50">
            <input type="radio" name="pay" disabled className="h-5 w-5"/> {t("cardPayment")} <span className="rounded-full bg-sand/60 px-2.5 py-1 text-xs font-bold text-charcoal">{t("comingSoon")}</span>
          </label>
        </fieldset>
        {serverError&&<p role="alert" className="rounded-2xl bg-[#F6E3DE] px-4 py-3 font-semibold text-[#7A2E22]">{serverError}</p>}
        <button type="submit" disabled={submitting} className={`${btn} w-full !min-h-[58px] text-base`}>{submitting?t("placingOrder"):t("placeOrderCod")}</button>
      </div>
      <div className="space-y-4 lg:sticky lg:top-20">
        <div className="rounded-[28px] border border-stone bg-white/45 px-5"><CartLines compact/></div>
        <QuoteSummary showCheckout={false}/>
      </div>
    </form>}
  </div>;
}
