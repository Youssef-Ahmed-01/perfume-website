"use client";
import Link from "next/link";
import React, { useState } from "react";
import { btn, inputCls } from "@/components/ui";
export default function AccountPage(){
  const [mode,setMode]=useState<"signin"|"register">("signin");
  return <div className="mx-auto max-w-md pb-12 pt-8">
    <h1 className="text-center font-serif text-4xl">Account</h1>
    <div className="mt-6 flex rounded-full border border-sand bg-white/60 p-1" role="tablist" aria-label="Account">
      {(["signin","register"] as const).map(m=>(
        <button key={m} role="tab" aria-selected={mode===m} onClick={()=>setMode(m)}
          className={`min-h-[48px] flex-1 rounded-full text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth ${mode===m?"bg-charcoal text-ivory":""}`}>{m==="signin"?"Sign in":"Create account"}</button>))}
    </div>
    <div className="mt-5 rounded-[28px] border border-stone bg-white/50 p-6">
      <p className="rounded-2xl bg-stone/70 px-4 py-3 text-sm leading-relaxed"><strong>Accounts are coming next.</strong> The shop works fully as a guest — your cart and orders are saved on this device. Sign-in will be connected to the backend in the next build step; nothing here pretends to log you in.</p>
      <form className="mt-5 space-y-4" onSubmit={e=>e.preventDefault()} aria-label={mode==="signin"?"Sign in (coming soon)":"Create account (coming soon)"}>
        {mode==="register"&&<input aria-label="Full name" placeholder="Full name" disabled className={`${inputCls} opacity-60`}/>}
        <input aria-label="Email" placeholder="Email" inputMode="email" disabled className={`${inputCls} opacity-60`}/>
        <input aria-label="Password" placeholder="Password" type="password" disabled className={`${inputCls} opacity-60`}/>
        <button disabled className={`${btn} w-full !min-h-[56px]`}>{mode==="signin"?"Sign in — coming soon":"Create account — coming soon"}</button>
      </form>
      <div className="mt-5 flex flex-col gap-1 text-center text-sm">
        <Link href="/track" className="inline-flex min-h-[44px] items-center justify-center font-semibold underline underline-offset-4">My Orders & Tracking</Link>
        <Link href="/" className="inline-flex min-h-[44px] items-center justify-center font-semibold underline underline-offset-4">Continue as guest</Link>
      </div>
    </div>
  </div>;
}
