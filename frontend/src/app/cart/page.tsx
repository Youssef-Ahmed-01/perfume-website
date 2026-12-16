"use client";
import { useRouter } from "next/navigation";
import React, { useEffect } from "react";
import { useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";
/* One cart only: the drawer. Old /cart bookmarks land on the shop
   with the drawer open (?cart=1 is handled in the store). */
export default function CartPage(){
  const router=useRouter();
  const {t}=useLang();
  const {setCartOpen}=useStore();
  useEffect(()=>{ setCartOpen(true); router.replace("/"); },[router,setCartOpen]);
  return <div className="py-16 text-center text-sm text-charcoal/65">{t("loading")}</div>;
}
