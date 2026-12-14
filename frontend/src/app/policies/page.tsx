"use client";
import React, { useEffect, useState } from "react";
import { api, egp, Settings } from "@/lib/api";
export default function PoliciesPage(){
  const [s,setS]=useState<Settings|null>(null);
  useEffect(()=>{api<Settings>("/api/settings/").then(setS).catch(()=>{});},[]);
  const sections=[
    ["Delivery",`We deliver across Egypt in ${s?.delivery_estimate||"2-5 business days"}. Delivery is ${s?egp(s.delivery_fee):"—"}, free on orders over ${s?egp(s.free_delivery_threshold):"—"} after offers. Final delivery pricing will be confirmed before launch.`],
    ["Cash on Delivery","Pay in cash to the courier when your order arrives. Card payment is coming soon — we will only switch it on when it really works."],
    ["Returns & exchanges","Placeholder policy — final wording will be published before launch. If your perfume arrives damaged or wrong, keep the packaging and contact us with your order code so we can put it right."],
    ["Privacy","Order tracking requires your order code and checkout phone number. We never show your address, phone or email on the tracking page. Guest carts and orders are saved only in your own browser."],
  ];
  return <div className="mx-auto max-w-3xl pb-12 pt-6">
    <h1 className="font-serif text-4xl">Delivery & returns</h1>
    {sections.map(([title,body])=>(
      <section key={title} className="mt-6 rounded-[28px] border border-stone bg-white/50 p-6">
        <h2 className="font-serif text-2xl">{title}</h2><p className="mt-2 leading-relaxed text-charcoal/75">{body}</p>
      </section>))}
  </div>;
}
