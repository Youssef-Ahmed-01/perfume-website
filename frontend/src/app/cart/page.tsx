"use client";
import Link from "next/link";
import React from "react";
import { CartLines, QuoteSummary } from "@/components/ui";
import { useStore } from "@/lib/store";
import { useLang } from "@/lib/i18n";
export default function CartPage(){
  const {cartCount}=useStore();
  const {t}=useLang();
  return <div className="mx-auto max-w-5xl pb-10 pt-6">
    <h1 className="font-serif text-4xl">{t("yourCart")} {cartCount>0&&<span className="text-2xl text-charcoal/55">({cartCount})</span>}</h1>
    <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
      <div className="rounded-[28px] border border-stone bg-white/45 px-5"><CartLines/></div>
      <div className="lg:sticky lg:top-20"><QuoteSummary/></div>
    </div>
  </div>;
}
