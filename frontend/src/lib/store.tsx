"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";

export type CartLine = { type:"variant"|"bundle"; id:number; quantity:number; name:string; name_ar?:string; unit_price:string; slug?:string; scent_family?:string };
export type WishItem = { id:number; name:string; name_ar?:string; slug:string; price:string; scent_family:string; gender?:string; gender_label:string };
export type GuestOrder = { code:string; total:string; phone:string; date:string };

type Store = {
  cart:CartLine[]; addToCart:(l:Omit<CartLine,"quantity">,qty?:number)=>void;
  setQty:(type:string,id:number,qty:number)=>void; removeLine:(type:string,id:number)=>void; clearCart:()=>void;
  cartCount:number; cartOpen:boolean; setCartOpen:(v:boolean)=>void;
  wishlist:WishItem[]; toggleWish:(w:WishItem)=>boolean; isWished:(id:number)=>boolean;
  toast:string; showToast:(m:string)=>void; undoRemove:()=>void; canUndo:boolean;
  guestOrders:GuestOrder[]; saveGuestOrder:(o:GuestOrder)=>void;
};
const Ctx = createContext<Store|null>(null);
export const useStore = () => { const s=useContext(Ctx); if(!s) throw new Error("store"); return s; };

function load<T>(key:string, fallback:T):T {
  try {
    const v = localStorage.getItem(key);
    if (!v) return fallback;
    const parsed = JSON.parse(v);
    // Corrupted/old saved data must never crash the shop.
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    return parsed;
  } catch { return fallback; }
}

export function StoreProvider({children}:{children:React.ReactNode}) {
  const {lang,t}=useLang();
  const lineName=(l:{name:string;name_ar?:string})=>lang==="ar"&&l.name_ar?l.name_ar:l.name;
  const [cart,setCart]=useState<CartLine[]>([]);
  const [wishlist,setWishlist]=useState<WishItem[]>([]);
  const [guestOrders,setGuestOrders]=useState<GuestOrder[]>([]);
  const [cartOpen,setCartOpen]=useState(false);
  const [toast,setToast]=useState("");
  const [lastRemoved,setLastRemoved]=useState<{line:CartLine;index:number}|null>(null);
  const timer=useRef<any>(null);
  const ready=useRef(false);

  useEffect(()=>{
    setCart(load<CartLine[]>("deep_cart",[]).filter(x=>x&&typeof x.id==="number"&&typeof x.quantity==="number"&&x.quantity>=1));
    setWishlist(load<WishItem[]>("deep_wishlist",[]).filter(x=>x&&typeof x.id==="number"));
    setGuestOrders(load<GuestOrder[]>("deep_guest_orders",[]).filter(x=>x&&typeof x.code==="string"));
    ready.current=true;
    // /cart redirects here with ?cart=1: open the drawer, clean the URL.
    try{ const u=new URL(window.location.href); if(u.searchParams.get("cart")==="1"){ setCartOpen(true); u.searchParams.delete("cart"); window.history.replaceState(null,"",u.toString()); } }catch{}
  },[]);
  useEffect(()=>{ if(ready.current) localStorage.setItem("deep_cart",JSON.stringify(cart)); },[cart]);
  useEffect(()=>{ if(ready.current) localStorage.setItem("deep_wishlist",JSON.stringify(wishlist)); },[wishlist]);
  useEffect(()=>{ if(ready.current) localStorage.setItem("deep_guest_orders",JSON.stringify(guestOrders)); },[guestOrders]);

  const showToast=useCallback((m:string)=>{ setToast(m); clearTimeout(timer.current); timer.current=setTimeout(()=>setToast(""),2600); },[]);
  const addToCart=useCallback((l:Omit<CartLine,"quantity">,qty=1)=>{
    setCart(prev=>{ const ex=prev.find(x=>x.type===l.type&&x.id===l.id);
      if(ex) return prev.map(x=>x===ex?{...x,quantity:Math.min(99,x.quantity+qty)}:x);
      return [...prev,{...l,quantity:qty}]; });
    setCartOpen(true);
  },[showToast,lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const setQty=useCallback((type:string,id:number,qty:number)=>{
    setCart(prev=> qty<1 ? prev.filter(x=>!(x.type===type&&x.id===id)) : prev.map(x=>x.type===type&&x.id===id?{...x,quantity:Math.min(99,qty)}:x));
  },[]);
  const removeLine=useCallback((type:string,id:number)=>{
    setCart(prev=>{ const i=prev.findIndex(x=>x.type===type&&x.id===id);
      if(i>=0){ setLastRemoved({line:prev[i],index:i});
        setToast(t("removedFromCart",{name:lineName(prev[i])})); clearTimeout(timer.current);
        timer.current=setTimeout(()=>{setToast("");setLastRemoved(null);},6000); }
      return prev.filter(x=>!(x.type===type&&x.id===id)); });
  },[lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const undoRemove=useCallback(()=>{
    setLastRemoved(lr=>{ if(lr) setCart(prev=>{ const next=[...prev];
      next.splice(Math.min(lr.index,next.length),0,lr.line); return next; });
      return null; });
    setToast(""); clearTimeout(timer.current);
  },[]);
  const clearCart=useCallback(()=>setCart([]),[]);
  const toggleWish=useCallback((w:WishItem)=>{
    let added=false;
    setWishlist(prev=>{ if(prev.some(x=>x.id===w.id)) return prev.filter(x=>x.id!==w.id); added=true; return [...prev,w]; });
    return added;
  },[]);
  const isWished=useCallback((id:number)=>wishlist.some(x=>x.id===id),[wishlist]);
  const saveGuestOrder=useCallback((o:GuestOrder)=>setGuestOrders(prev=>[o,...prev.filter(x=>x.code!==o.code)].slice(0,20)),[]);

  const value=useMemo<Store>(()=>({cart,addToCart,setQty,removeLine,clearCart,cartCount:cart.reduce((a,x)=>a+x.quantity,0),cartOpen,setCartOpen,wishlist,toggleWish,isWished,toast,showToast,undoRemove,canUndo:Boolean(lastRemoved),guestOrders,saveGuestOrder}),
    [cart,addToCart,setQty,removeLine,clearCart,cartOpen,wishlist,toggleWish,isWished,toast,showToast,undoRemove,lastRemoved,guestOrders,saveGuestOrder]);
  return <Ctx.Provider value={value}>{children}
    {toast && <div aria-live="polite" className="pointer-events-none fixed bottom-24 left-1/2 z-[90] flex max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-full bg-charcoal px-5 py-3 text-center text-sm font-semibold text-ivory shadow-xl">
      <span>{toast}</span>
      {lastRemoved && <button onClick={undoRemove} className="pointer-events-auto min-h-[36px] shrink-0 rounded-full bg-ivory px-4 font-bold text-charcoal focus:outline-none focus-visible:ring-2 focus-visible:ring-sand">{t("undo")}</button>}
    </div>}
  </Ctx.Provider>;
}
