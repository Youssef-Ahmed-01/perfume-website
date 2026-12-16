"use client";
import React, { useEffect, useState } from "react";
import { api, Settings } from "@/lib/api";
import { deliveryEstimate, useLang } from "@/lib/i18n";
export default function PoliciesPage(){
  const {lang,t,money}=useLang();
  const [s,setS]=useState<Settings|null>(null);
  useEffect(()=>{api<Settings>("/api/settings/").then(setS).catch(()=>{});},[]);
  const sections=[
    [t("delivery"),t("policyDeliveryBody",{estimate:deliveryEstimate(s,lang,t),fee:s?money(s.delivery_fee):"—",threshold:s?money(s.free_delivery_threshold):"—"})],
    [t("cod"),t("policyCodBody")],
    [t("returnsExchanges"),t("policyReturnsBody")],
    [t("privacy"),t("policyPrivacyBody")],
  ];
  return <div className="mx-auto max-w-3xl pb-12 pt-6">
    <h1 className="font-serif text-4xl">{t("deliveryReturns")}</h1>
    {sections.map(([title,body])=>(
      <section key={title} className="mt-6 rounded-[28px] border border-stone bg-white/50 p-6">
        <h2 className="font-serif text-2xl">{title}</h2><p className="mt-2 leading-relaxed text-charcoal/75">{body}</p>
      </section>))}
  </div>;
}
