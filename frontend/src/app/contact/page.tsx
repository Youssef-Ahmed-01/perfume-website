"use client";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { api, Settings } from "@/lib/api";
import { btn } from "@/components/ui";
import { deliveryEstimate, useLang } from "@/lib/i18n";
export default function ContactPage(){
  const {lang,t}=useLang();
  const [s,setS]=useState<Settings|null>(null);
  useEffect(()=>{api<Settings>("/api/settings/").then(setS).catch(()=>{});},[]);
  const has=s&&(s.whatsapp||s.contact_email||s.contact_phone||s.instagram);
  return <div className="mx-auto max-w-3xl pb-12 pt-6">
    <h1 className="font-serif text-4xl">{t("contactUs")}</h1>
    {has?<div className="mt-6 space-y-3">
      {s!.whatsapp&&<a href={`https://wa.me/${s!.whatsapp.replace(/\D/g,"")}`} className="flex min-h-[64px] items-center justify-between rounded-3xl border border-stone bg-white/55 px-5 font-semibold">{t("whatsapp")} <span className="ltr-isolate">{s!.whatsapp}</span></a>}
      {s!.contact_phone&&<a href={`tel:${s!.contact_phone}`} className="flex min-h-[64px] items-center justify-between rounded-3xl border border-stone bg-white/55 px-5 font-semibold">{t("phoneLabel")} <span className="ltr-isolate">{s!.contact_phone}</span></a>}
      {s!.contact_email&&<a href={`mailto:${s!.contact_email}`} className="flex min-h-[64px] items-center justify-between rounded-3xl border border-stone bg-white/55 px-5 font-semibold">{t("emailLabel")} <span className="ltr-isolate">{s!.contact_email}</span></a>}
      {s!.instagram&&<a href={s!.instagram.startsWith("http")?s!.instagram:`https://instagram.com/${s!.instagram.replace(/^@/,"")}`} className="flex min-h-[64px] items-center justify-between rounded-3xl border border-stone bg-white/55 px-5 font-semibold">{t("instagram")} <span className="ltr-isolate">{s!.instagram}</span></a>}
    </div>:<div className="mt-6 rounded-[28px] border border-stone bg-white/50 p-7">
      <p className="font-serif text-2xl">{t("contactSetupTitle")}</p>
      <p className="mt-2 leading-relaxed text-charcoal/70">{t("contactSetupBody")}</p>
      <Link href="/track" className={`${btn} mt-5`}>{t("trackYourOrder")}</Link>
    </div>}
    <div className="mt-6 rounded-[28px] border border-stone bg-white/50 p-7 text-sm leading-relaxed">
      <h2 className="font-serif text-2xl">{t("quickAnswers")}</h2>
      <p className="mt-3"><strong>{t("paymentQ")}</strong> {t("paymentA")}</p>
      <p className="mt-2"><strong>{t("deliveryQ")}</strong> {deliveryEstimate(s,lang,t)}, {t("acrossEgypt")}</p>
      <p className="mt-2"><strong>{t("bottleSizeQ")}</strong> {lang==="ar"?"50 مل":"50ml"}.</p>
    </div>
  </div>;
}
