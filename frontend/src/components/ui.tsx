"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { api, Bundle, egp, family, Offer, offerForProduct, offerLabel, Product, Quote, Settings } from "@/lib/api";
import { useStore } from "@/lib/store";

export const btn = "inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full bg-charcoal px-6 text-sm font-semibold text-ivory transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-earth disabled:cursor-not-allowed disabled:opacity-40";
export const btnGhost = "inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-sand bg-white/50 px-6 text-sm font-semibold text-charcoal transition hover:bg-stone focus:outline-none focus-visible:ring-2 focus-visible:ring-earth";
export const inputCls = "min-h-[52px] w-full rounded-2xl border border-sand bg-white/70 px-4 text-base text-charcoal placeholder:text-charcoal/45 focus:border-earth focus:outline-none focus:ring-2 focus:ring-sand/60";

export function BottleArt({name,familyKey,imageUrl,test,className=""}:{name:string;familyKey?:string;imageUrl?:string;test?:boolean;className?:string}) {
  const f=family(familyKey||"musk_clean");
  if (imageUrl) return <div className={`relative overflow-hidden ${className}`} style={{background:f.bg}}><img src={imageUrl} alt={name} className="h-full w-full object-cover" loading="lazy"/></div>;
  return (
    <div className={`relative flex items-end justify-center overflow-hidden ${className}`} style={{background:`radial-gradient(circle at 50% 32%, #fffaf0 0%, ${f.bg} 58%, ${f.deep}33 100%)`}} aria-label={`${name} placeholder image`} role="img">
      <div className="absolute top-[12%] h-[72%] w-[58%] rounded-t-full border border-white/50" style={{background:`linear-gradient(180deg, ${f.bg}, transparent)`}}/>
      <div className="relative mb-[10%] flex w-[34%] max-w-[110px] flex-col items-center">
        <div className="h-5 w-[46%] rounded-t-md" style={{background:f.deep}}/>
        <div className="flex aspect-[3/4.4] w-full flex-col items-center justify-center rounded-[10%] border border-charcoal/15 bg-[#fffdf6]/95 px-1 shadow-[0_18px_35px_rgba(37,39,34,0.18)]">
          <span className="font-serif text-[clamp(15px,3vw,24px)] leading-none">Deep</span>
          <span className="mt-1 text-[7px] font-bold uppercase tracking-[0.28em] text-earth">Fragrances</span>
          <span className="mt-3 line-clamp-2 text-center text-[9px] font-semibold uppercase tracking-wide" style={{color:f.text}}>{name.replace(/^Deep\s+/,"")}</span>
          <span className="mt-1 text-[8px] text-charcoal/55">50ml</span>
        </div>
      </div>
      {test && <span className="absolute left-2 top-2 rounded-full bg-charcoal/80 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-ivory">Test</span>}
    </div>
  );
}

export function Header() {
  const {cartCount,wishlist,setCartOpen}=useStore();
  const [open,setOpen]=useState(false);
  const [settings,setSettings]=useState<Settings|null>(null);
  useEffect(()=>{ api<Settings>("/api/settings/").then(setSettings).catch(()=>{}); },[]);
  useEffect(()=>{ document.body.style.overflow=open?"hidden":""; return ()=>{document.body.style.overflow="";}; },[open]);
  const nav:[string,string][]=[["All perfumes","/"],["Bundles","/?tab=bundles"],["Collection: Men's","/?collection=mens"],["Collection: Women's","/?collection=womens"],["Collection: Unisex","/?collection=unisex"],["Contact Us","/contact"],["My Orders & Tracking","/track"],["Wishlist","/wishlist"]];
  return <>
    {settings?.announcement && <div className="bg-charcoal px-4 py-2 text-center text-xs font-semibold text-ivory">{settings.announcement}</div>}
    <header className="sticky top-0 z-50 border-b border-sand/50 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between px-3 sm:px-6">
        <button aria-label="Open menu" onClick={()=>setOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-full text-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">☰</button>
        <Link href="/" className="text-center leading-none focus:outline-none focus-visible:ring-2 focus-visible:ring-earth rounded-lg px-2 py-1">
          <span className="font-serif text-[28px]">Deep</span>
          <span className="block text-[7px] font-bold uppercase tracking-[0.42em] text-earth">Fragrances</span>
        </Link>
        <div className="flex items-center">
          <Link href="/wishlist" aria-label={`Wishlist, ${wishlist.length} items`} className="relative flex h-11 w-11 items-center justify-center rounded-full text-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">♡{wishlist.length>0&&<span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-earth px-1 text-[11px] font-bold text-white">{wishlist.length}</span>}</Link>
          <Link href="/account" aria-label="Account" className="hidden h-11 w-11 items-center justify-center rounded-full text-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-earth sm:flex"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5"/></svg></Link>
          <button aria-label={`Cart, ${cartCount} items`} onClick={()=>setCartOpen(true)} className="relative flex h-11 w-11 items-center justify-center rounded-full text-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-earth"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M5 8h14l-1.2 12H6.2L5 8Z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/></svg>{cartCount>0&&<span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-charcoal px-1 text-[11px] font-bold text-ivory">{cartCount}</span>}</button>
        </div>
      </div>
    </header>
    {open && <div className="fixed inset-0 z-[70]">
      <button aria-label="Close menu" className="absolute inset-0 bg-charcoal/45" onClick={()=>setOpen(false)}/>
      <aside className="absolute left-0 top-0 flex h-full w-full flex-col bg-ivory shadow-2xl sm:w-[400px]" aria-label="Menu">
        <div className="flex h-14 items-center justify-between border-b border-sand/50 px-3">
          <button aria-label="Close menu" onClick={()=>setOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full text-2xl">×</button>
          <span className="font-serif text-2xl">Deep</span>
          <button aria-label="Open cart" onClick={()=>{setOpen(false);setCartOpen(true);}} className="flex h-11 w-11 items-center justify-center rounded-full text-xl"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M5 8h14l-1.2 12H6.2L5 8Z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/></svg></button>
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {nav.map(([label,href])=>(
            <Link key={label} href={href} onClick={()=>setOpen(false)} className="flex min-h-[56px] items-center justify-between border-b border-stone px-6 text-base font-medium hover:bg-stone/60">
              <span>{label}</span>{label==="Bundles"&&<span className="rounded-full bg-[#5C4470] px-3 py-1 text-xs font-bold text-white">Save up to 650 EGP</span>}
            </Link>))}
        </nav>
        <Link href="/account" onClick={()=>setOpen(false)} className="flex min-h-[64px] items-center border-t border-sand/60 px-6 font-semibold">Account</Link>
      </aside>
    </div>}
    <CartDrawer/>
  </>;
}

export function Footer() {
  const [s,setS]=useState<Settings|null>(null);
  useEffect(()=>{ api<Settings>("/api/settings/").then(setS).catch(()=>{}); },[]);
  return <footer className="mt-16 bg-charcoal text-ivory">
    <div className="mx-auto grid w-full max-w-[1600px] gap-8 px-5 py-12 sm:grid-cols-3 sm:px-8">
      <div><p className="font-serif text-3xl">Deep</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.42em] text-sand">Fragrances</p>
      <p className="mt-4 max-w-xs text-sm leading-relaxed text-ivory/70">Fragrance with depth, made for Egypt. Cash on Delivery, prices in EGP.</p></div>
      <nav className="flex flex-col gap-1 text-sm" aria-label="Footer">
        <Link className="py-2 hover:underline" href="/">All perfumes</Link>
        <Link className="py-2 hover:underline" href="/?tab=bundles">Bundles</Link>
        <Link className="py-2 hover:underline" href="/track">Track your order</Link>
        <Link className="py-2 hover:underline" href="/contact">Contact Us</Link>
        <Link className="py-2 hover:underline" href="/policies">Delivery & returns</Link>
      </nav>
      <div className="text-sm text-ivory/75">
        <p className="font-semibold text-ivory">Contact</p>
        {s && (s.whatsapp||s.contact_email||s.instagram) ? <div className="mt-3 space-y-2">
          {s.whatsapp&&<p>WhatsApp: {s.whatsapp}</p>}{s.contact_email&&<p>{s.contact_email}</p>}{s.instagram&&<p>Instagram: {s.instagram}</p>}
        </div> : <p className="mt-3 leading-relaxed">Contact details are being set up and will appear here before launch.</p>}
        <p className="mt-4">Delivery {s?egp(s.delivery_fee):"—"} · Free over {s?egp(s.free_delivery_threshold):"—"}</p>
      </div>
    </div>
    <div className="border-t border-ivory/15 px-5 py-4 text-center text-xs text-ivory/55">DEEP Fragrances · Egypt · Cash on Delivery</div>
  </footer>;
}

export function ProductCard({p,offers,onQuick}:{p:Product;offers:Offer[];onQuick:(p:Product)=>void}) {
  const {addToCart,toggleWish,isWished,showToast}=useStore();
  const v=p.variants.find(x=>x.active)||p.variants[0];
  const offer=offerForProduct(p,offers);
  const wished=isWished(p.id);
  if(!v) return null;
  return <article className="flex flex-col overflow-hidden rounded-3xl border border-stone bg-white/55 shadow-[0_8px_30px_rgba(37,39,34,0.06)]">
    <div className="relative">
      <Link href={`/product/${p.slug}`} aria-label={p.name}><BottleArt name={p.name} familyKey={p.scent_family} imageUrl={p.image_url} test={p.is_test} className="aspect-[4/4.6] w-full"/></Link>
      {offer&&<span className="absolute left-2 top-2 rounded-full bg-[#8A3B2E] px-2.5 py-1 text-[11px] font-bold text-white">{offerLabel(offer)}</span>}
      <button aria-label={`Quick view ${p.name}`} onClick={()=>onQuick(p)} className="absolute bottom-2 left-2 flex h-11 w-11 items-center justify-center rounded-full bg-ivory/95 text-lg shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">👁</button>
      <button aria-label={wished?`Remove ${p.name} from wishlist`:`Save ${p.name} to wishlist`} aria-pressed={wished}
        onClick={()=>{const added=toggleWish({id:p.id,name:p.name,slug:p.slug,price:v.price,scent_family:p.scent_family,gender_label:p.gender_label}); showToast(added?"Saved to wishlist":"Removed from wishlist");}}
        className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full bg-ivory/95 text-xl shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">{wished?"♥":"♡"}</button>
    </div>
    <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4">
      <p className="whitespace-nowrap text-[10px] font-bold uppercase tracking-wide sm:text-[11px] sm:tracking-wider" style={{color:family(p.scent_family).text}}>{p.gender_label} · {p.scent_family_label} · {v.size_ml}ml</p>
      <Link href={`/product/${p.slug}`} className="mt-1 font-serif text-lg leading-snug hover:underline sm:text-xl">{p.name}</Link>
      <p className="mt-0.5 min-h-[20px] text-[13px] leading-snug text-charcoal/65">{p.inspired_by?`Inspired by ${p.inspired_by}`:""}</p>
      <div className="mt-auto pt-2">
        <p className="text-base font-bold">{egp(v.price)} {v.compare_at_price&&<span className="ml-1 text-sm font-medium text-charcoal/50 line-through">{egp(v.compare_at_price)}</span>}</p>
        {v.stock===0?<p className="mt-1 text-xs font-bold text-[#8A3B2E]">Sold out</p>:v.stock<=3?<p className="mt-1 text-xs font-bold text-[#8A3B2E]">Only {v.stock} left</p>:null}
        <button disabled={v.stock===0} onClick={()=>addToCart({type:"variant",id:v.id,name:p.name,unit_price:v.price,slug:p.slug,scent_family:p.scent_family})}
          className="mt-2 flex min-h-[50px] w-full items-center justify-center whitespace-nowrap rounded-full bg-charcoal px-3 text-sm font-semibold text-ivory transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-earth disabled:opacity-40">Add to cart</button>
      </div>
    </div>
  </article>;
}

export function BundleCard({b}:{b:Bundle}) {
  const {addToCart}=useStore();
  return <article className="flex flex-col overflow-hidden rounded-3xl border border-stone bg-white/55 shadow-[0_8px_30px_rgba(37,39,34,0.06)]">
    <div className="relative">
      <Link href={`/bundle/${b.slug}`} aria-label={b.name}><BottleArt name={b.name} familyKey="night" imageUrl={b.image_url} test={b.is_test} className="aspect-[4/3.4] w-full"/></Link>
      {Number(b.saving)>0&&<span className="absolute left-2 top-2 rounded-full bg-[#5C4470] px-2.5 py-1 text-[11px] font-bold text-white">Save {egp(b.saving)}</span>}
    </div>
    <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C4470]">Bundle · {b.items.length} perfumes</p>
      <Link href={`/bundle/${b.slug}`} className="mt-1 font-serif text-lg leading-snug hover:underline sm:text-xl">{b.name}</Link>
      <p className="mt-0.5 line-clamp-1 text-[13px] text-charcoal/65">{b.items.map(i=>i.product_name).join(" · ")}</p>
      <div className="mt-auto pt-2">
        <p className="text-base font-bold">{egp(b.price)} <span className="ml-1 text-sm font-medium text-charcoal/50 line-through">{egp(b.components_total)}</span></p>
        {b.available_quantity===0&&<p className="mt-1 text-xs font-bold text-[#8A3B2E]">Sold out</p>}
        <button disabled={b.available_quantity===0} onClick={()=>addToCart({type:"bundle",id:b.id,name:b.name,unit_price:b.price,slug:b.slug,scent_family:"night"})}
          className="mt-2 flex min-h-[50px] w-full items-center justify-center whitespace-nowrap rounded-full bg-charcoal px-3 text-sm font-semibold text-ivory transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-earth disabled:opacity-40">Add bundle</button>
      </div>
    </div>
  </article>;
}

export function useQuote() {
  const {cart}=useStore();
  const [quote,setQuote]=useState<Quote|null>(null);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(false);
  useEffect(()=>{
    if(!cart.length){setQuote(null);setError("");return;}
    setLoading(true);
    const t=setTimeout(()=>{
      api<Quote>("/api/cart/quote/",{method:"POST",body:JSON.stringify({items:cart.map(x=>({type:x.type,id:x.id,quantity:x.quantity}))})})
        .then(q=>{setQuote(q);setError("");}).catch(e=>{setQuote(null);setError(e.message);}).finally(()=>setLoading(false));
    },250);
    return ()=>clearTimeout(t);
  },[cart]);
  return {quote,error,loading};
}

export function CartLines({compact=false}:{compact?:boolean}) {
  const {cart,setQty,removeLine}=useStore();
  if(!cart.length) return <div className="py-10 text-center"><p className="font-serif text-2xl">Your cart is empty</p><p className="mt-2 text-sm text-charcoal/65">Add a perfume and it will appear here.</p><Link href="/" className={`${btn} mt-5`}>Shop perfumes</Link></div>;
  return <ul className="divide-y divide-stone">
    {cart.map(line=>(
      <li key={`${line.type}-${line.id}`} className="flex gap-3 py-4">
        <BottleArt name={line.name} familyKey={line.scent_family} className="h-24 w-20 shrink-0 rounded-2xl"/>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-serif text-lg leading-snug">{line.name}</p>
            <button aria-label={`Remove ${line.name}`} onClick={()=>removeLine(line.type,line.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl hover:bg-stone">×</button>
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-earth">{line.type==="bundle"?"Bundle":"50ml"}</p>
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center rounded-full border border-sand">
              <button aria-label="Decrease quantity" onClick={()=>setQty(line.type,line.id,line.quantity-1)} className="flex h-11 w-11 items-center justify-center text-xl">−</button>
              <span className="w-8 text-center font-bold" aria-label={`Quantity ${line.quantity}`}>{line.quantity}</span>
              <button aria-label="Increase quantity" onClick={()=>setQty(line.type,line.id,line.quantity+1)} className="flex h-11 w-11 items-center justify-center text-xl">+</button>
            </div>
            <p className="font-bold">{egp(Number(line.unit_price)*line.quantity)}</p>
          </div>
        </div>
      </li>))}
  </ul>;
}

export function QuoteSummary({showCheckout=true}:{showCheckout?:boolean}) {
  const {cart,setCartOpen}=useStore();
  const {quote,error,loading}=useQuote();
  if(!cart.length) return null;
  const pct=quote?Math.min(100,(Number(quote.subtotal_after_offers)/Number(quote.free_delivery_threshold||1))*100):0;
  return <div className="rounded-3xl border border-stone bg-white/60 p-5">
    {error&&<p role="alert" className="mb-3 rounded-2xl bg-[#F6E3DE] px-4 py-3 text-sm font-semibold text-[#7A2E22]">{error}</p>}
    {quote&&<>
      <div className="mb-4">
        {Number(quote.amount_to_free_delivery)>0
          ? <p className="text-sm">Add <strong>{egp(quote.amount_to_free_delivery)}</strong> more for free delivery</p>
          : <p className="text-sm font-bold text-earth">You have free delivery 🎉</p>}
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone"><div className="h-full rounded-full bg-earth transition-all" style={{width:`${pct}%`}}/></div>
      </div>
      {quote.hints.map((h,i)=><p key={i} className="mb-2 rounded-2xl bg-stone/70 px-4 py-2.5 text-sm">{h.message}</p>)}
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{egp(quote.subtotal_before_offers)}</dd></div>
        {Number(quote.offer_discount)>0&&<div className="flex justify-between font-semibold text-[#7A2E22]"><dt>Offers{quote.offer_breakdown.length?` (${quote.offer_breakdown.map(o=>o.offer).join(", ")})`:""}</dt><dd>−{egp(quote.offer_discount)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery</dt><dd>{Number(quote.delivery_fee)===0?"Free":egp(quote.delivery_fee)}</dd></div>
        <div className="flex justify-between border-t border-stone pt-3 text-lg font-bold"><dt>Total</dt><dd>{egp(quote.total)}</dd></div>
      </dl>
      <p className="mt-2 text-xs text-charcoal/60">Cash on Delivery — pay when your order arrives.</p>
    </>}
    {loading&&!quote&&<p className="text-sm text-charcoal/60">Calculating…</p>}
    {showCheckout&&<><Link href="/checkout" onClick={()=>setCartOpen(false)} className={`${btn} mt-5 w-full ${error?"pointer-events-none opacity-40":""}`}>Checkout</Link>
    <div className="mt-3 text-center"><Link href="/" onClick={()=>setCartOpen(false)} className="inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4">Continue shopping</Link></div></>}
  </div>;
}

export function CartDrawer() {
  const {cartOpen,setCartOpen,cartCount}=useStore();
  useEffect(()=>{ document.body.style.overflow=cartOpen?"hidden":""; return ()=>{document.body.style.overflow="";}; },[cartOpen]);
  if(!cartOpen) return null;
  return <div className="fixed inset-0 z-[80]">
    <button aria-label="Close cart" className="absolute inset-0 bg-charcoal/45" onClick={()=>setCartOpen(false)}/>
    <aside className="absolute right-0 top-0 flex h-full w-full flex-col bg-ivory shadow-2xl sm:w-[440px]" aria-label="Cart">
      <div className="flex h-14 items-center justify-between border-b border-sand/50 px-5">
        <h2 className="font-serif text-xl">Your cart {cartCount>0&&`(${cartCount})`}</h2>
        <button aria-label="Close cart" onClick={()=>setCartOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full text-2xl">×</button>
      </div>
      <div className="flex-1 overflow-y-auto px-5"><CartLines compact/></div>
      <div className="border-t border-sand/50 p-4"><QuoteSummary/>
        <div className="mt-2 text-center"><Link href="/cart" onClick={()=>setCartOpen(false)} className="inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4">View full cart</Link></div>
      </div>
    </aside>
  </div>;
}

export function Skeletons({n=6}:{n?:number}) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4" aria-label="Loading perfumes">
    {Array.from({length:n}).map((_,i)=><div key={i} className="animate-pulse overflow-hidden rounded-3xl border border-stone bg-white/50"><div className="aspect-[4/4.6] bg-stone"/><div className="space-y-2 p-4"><div className="h-3 w-1/2 rounded bg-stone"/><div className="h-5 w-3/4 rounded bg-stone"/><div className="h-11 rounded-full bg-stone"/></div></div>)}
  </div>;
}
