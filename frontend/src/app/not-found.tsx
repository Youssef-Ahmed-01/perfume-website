"use client";
import Link from "next/link";
import { btn } from "@/components/ui";
import { useLang } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-xl pb-16 pt-16 text-center">
      <p className="font-serif text-6xl" dir="ltr">MONTU</p>
      <h1 className="mt-4 font-serif text-3xl">{t("pageNotFound")}</h1>
      <p className="mt-3 text-charcoal/70">{t("pageNotFoundBody")}</p>
      <Link href="/" className={`${btn} mt-7`}>{t("shopPerfumes")}</Link>
    </div>
  );
}
