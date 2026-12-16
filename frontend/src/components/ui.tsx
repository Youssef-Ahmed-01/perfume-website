"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { adminUrl, api, AuthUser, Bundle, family, getAuthToken, isAdminUser, Offer, offerForProduct, Product, Quote, Settings } from "@/lib/api";
import { bundleName, familyLabel, offerLabelLocalized, productName, settingsAnnouncement, useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { BRAND } from "@/lib/brand";

export const btn = "inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full bg-charcoal px-6 text-sm font-semibold text-ivory transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-earth disabled:cursor-not-allowed disabled:opacity-40";
export const btnGhost = "inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-sand bg-white/50 px-6 text-sm font-semibold text-charcoal transition hover:bg-stone focus:outline-none focus-visible:ring-2 focus-visible:ring-earth";
export const inputCls = "min-h-[52px] w-full rounded-3xl border border-sand bg-white/70 px-4 text-base text-charcoal placeholder:text-charcoal/45 focus:border-earth focus:outline-none focus:ring-2 focus:ring-sand/60";

export function SkipLink() {
  const { t } = useLang();
  return <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-charcoal focus:px-5 focus:py-3 focus:font-bold focus:text-ivory">{t("skipToPerfumes")}</a>;
}

/* EN | عربي switcher — header and sidebar only. */
export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useLang();
  const base = "flex min-h-[40px] items-center rounded-full px-2.5 text-[13px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-earth sm:px-3";
  return (
    <div role="group" aria-label={t("language")}
      className={`flex w-fit shrink-0 items-center rounded-full border p-0.5 ${dark ? "border-ivory/30 bg-ivory/10" : "border-sand bg-white/60"}`}>
      <button aria-pressed={lang === "en"} onClick={() => setLang("en")}
        className={`${base} ${lang === "en" ? "bg-charcoal text-ivory" : dark ? "text-ivory" : "text-charcoal"}`}>EN</button>
      <button aria-pressed={lang === "ar"} onClick={() => setLang("ar")} lang="ar"
        className={`${base} ${lang === "ar" ? "bg-charcoal text-ivory" : dark ? "text-ivory" : "text-charcoal"}`}>عربي</button>
    </div>
  );
}

export function BottleArt({ name, familyKey, imageUrl, className = "", priority = false, compact = false, small = false }: { name: string; familyKey?: string; imageUrl?: string; test?: boolean; className?: string; priority?: boolean; compact?: boolean; small?: boolean }) {
  const { t } = useLang();
  const f = family(familyKey || "musk_clean");
  if (imageUrl) return <div className={`relative overflow-hidden ${className}`} style={{ background: f.bg }}><Image src={imageUrl} alt={name} fill priority={priority} sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 400px" className="object-cover" /></div>;
  return (
    <div className={`relative flex items-end justify-center overflow-hidden ${className}`} style={{ background: `radial-gradient(ellipse 90% 70% at 50% 30%, #fffaf0 0%, ${f.bg} 55%, ${f.deep}40 100%)` }} aria-label={t("bottleOf", { name })} role="img">
      <div className="absolute left-1/2 top-[7%] h-[82%] w-[66%] -translate-x-1/2 rounded-t-full border border-white/60 shadow-[inset_0_0_40px_rgba(255,255,255,0.55)]" style={{ background: `linear-gradient(180deg, ${f.bg} 0%, #ffffff55 70%, transparent 100%)` }} />
      <svg className="absolute bottom-[6%] start-[8%] h-[34%] w-[30%] opacity-25" viewBox="0 0 60 100" fill="none" stroke={f.deep} strokeWidth="2" aria-hidden><path d="M30 98 C30 60 28 35 30 4" /><path d="M30 70 C14 62 6 48 6 34 C20 38 28 50 30 70Z" /><path d="M30 52 C46 44 54 30 54 16 C40 20 32 32 30 52Z" /></svg>
      <div className={`relative mb-[7%] flex flex-col items-center ${compact ? "w-[62%]" : small ? "w-[36%] max-w-[140px]" : "w-[46%] max-w-[220px]"}`}>
        <div className="h-[26px] w-[52%] rounded-t-[6px] shadow" style={{ background: `linear-gradient(90deg, ${f.deep}, #2b2118 55%, ${f.deep})` }} />
        <div className="h-[7px] w-[34%] bg-gold" />
        <div className="relative flex aspect-[3/3.9] w-full flex-col items-center justify-center overflow-hidden rounded-[9%] border border-charcoal/20 px-1.5 shadow-[0_22px_38px_rgba(37,39,34,0.28)]" style={{ background: `linear-gradient(105deg, #fffdf6 0%, ${f.bg} 48%, #fff8ea 78%, ${f.deep}55 130%)` }}>
          <span className="pointer-events-none absolute inset-y-0 start-[14%] w-[16%] bg-white/50 blur-[6px]" aria-hidden />
          <span className={`font-serif leading-none text-charcoal ${compact ? "text-[11px]" : small ? "text-[clamp(14px,3.5vw,22px)]" : "text-[clamp(19px,4.5vw,30px)]"}`} dir="ltr">ANPU</span>
          {!compact && !small && <span className="mt-1 text-[7px] font-bold uppercase tracking-[0.34em] text-earth">{t("fragrances")}</span>}
          <span className={`mx-auto h-px w-3/5 bg-sand/80 ${compact ? "my-1" : "my-2.5"}`} />
        </div>
        <div className="mt-2 h-[10px] w-[86%] rounded-[50%] bg-charcoal/25 blur-[5px]" aria-hidden />
      </div>
    </div>
  );
}

export function Header() {
  const { cartCount, setCartOpen } = useStore();
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => { api<Settings>("/api/settings/").then(setSettings).catch(() => {}); }, []);
  useEffect(() => {
    // Admin link is staff-only: guests/customers never render it.
    if (!getAuthToken()) { setIsAdmin(false); return; }
    api<AuthUser>("/api/auth/me/").then(u => setIsAdmin(isAdminUser(u))).catch(() => setIsAdmin(false));
  }, [open]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
  const nav: [string, string][] = [[t("allProducts"), "/?tab=perfumes"], [t("bundles"), "/?tab=bundles"], [t("collectionMens"), "/?collection=mens"], [t("collectionWomens"), "/?collection=womens"], [t("collectionUnisex"), "/?collection=unisex"], [t("contactUs"), "/contact"], [t("myOrdersTracking"), "/track"], [t("wishlist"), "/wishlist"]];
  const announcement = settingsAnnouncement(settings, lang);
  return <>
    {announcement && <div className="bg-charcoal px-4 py-2 text-center text-xs font-semibold text-ivory">{announcement}</div>}
    <header className="sticky top-0 z-50 border-b border-sand/50 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-1 px-2 sm:px-6">
        <button aria-label={t("openMenu")} onClick={() => setOpen(true)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">☰</button>
        <Link href="/" aria-label={BRAND.logoAlt} className="rounded-lg px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">
          <Image src={BRAND.logoSrc} alt={BRAND.logoAlt} width={180} height={48} priority className="h-9 w-auto object-contain sm:h-11" />
        </Link>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <LanguageSwitcher />
          <Link href="/account" aria-label={t("account")} className="flex h-11 w-11 items-center justify-center rounded-full text-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-earth"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="8" r="3.6" /><path d="M5 20c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5" /></svg></Link>
          <button aria-label={t("cartItems", { n: cartCount })} onClick={() => setCartOpen(true)} className="relative flex h-11 w-11 items-center justify-center rounded-full text-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-earth"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M5 8h14l-1.2 12H6.2L5 8Z" /><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10" /></svg>{cartCount > 0 && <span className="absolute end-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-charcoal px-1 text-[11px] font-bold text-ivory">{cartCount}</span>}</button>
        </div>
      </div>
    </header>
    {open && <div className="fixed inset-0 z-[70]">
      <button aria-label={t("closeMenu")} className="absolute inset-0 bg-charcoal/45" onClick={() => setOpen(false)} />
      <aside className="drawer-start absolute start-0 top-0 flex h-full w-full flex-col bg-ivory shadow-2xl sm:w-[400px]" aria-label={t("menu")}>
        <div className="flex h-14 items-center justify-between border-b border-sand/50 px-3">
          <button aria-label={t("closeMenu")} onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full text-2xl">×</button>
          <LanguageSwitcher />
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {nav.map(([label, href]) => (
            <Link key={href + label} href={href} onClick={() => setOpen(false)} className="flex min-h-[50px] items-center border-b border-stone px-6 text-base font-medium hover:bg-stone/60">
              <span>{label}</span>
            </Link>))}
        </nav>
        {isAdmin && <a href={adminUrl()} className="flex min-h-[50px] items-center justify-between border-t border-sand/60 bg-charcoal px-6 font-semibold text-ivory">
          <span>{t("admin")}</span><span className="rounded-full bg-ivory/15 px-3 py-1 text-xs font-bold">{t("staffOnly")}</span>
        </a>}
        <Link href="/account" onClick={() => setOpen(false)} className="flex min-h-[50px] items-center border-t border-sand/60 px-6 font-semibold">{t("account")}</Link>
      </aside>
    </div>}
    <CartDrawer />
  </>;
}

export function Footer() {
  const { t } = useLang();
  const [s, setS] = useState<Settings | null>(null);
  useEffect(() => { api<Settings>("/api/settings/").then(setS).catch(() => {}); }, []);
  const hasContact = Boolean(s && (s.whatsapp || s.contact_email || s.instagram));
  return <footer className="mt-10 bg-charcoal text-ivory">
    <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-start justify-between gap-6 px-5 py-6 sm:px-8">
      <div>
        <Image src={BRAND.footerLogoSrc} alt={BRAND.logoAlt} width={200} height={64} className="h-10 w-auto object-contain" />
        <p className="mt-2 max-w-xs text-sm text-ivory/70">{t("footerTagline")}</p>
      </div>
      <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label={t("menu")}>
        <Link className="inline-flex min-h-[44px] items-center hover:underline" href="/?tab=perfumes">{t("allProducts")}</Link>
        <Link className="inline-flex min-h-[44px] items-center hover:underline" href="/?tab=bundles">{t("bundles")}</Link>
        <Link className="inline-flex min-h-[44px] items-center hover:underline" href="/track">{t("trackYourOrder")}</Link>
        <Link className="inline-flex min-h-[44px] items-center hover:underline" href="/contact">{t("contactUs")}</Link>
        <Link className="inline-flex min-h-[44px] items-center hover:underline" href="/policies">{t("deliveryReturns")}</Link>
      </nav>
      {hasContact && <div className="space-y-1 text-sm text-ivory/75">
        {s!.whatsapp && <p>{t("whatsapp")}: <a className="ltr-isolate underline underline-offset-4" href={`https://wa.me/${s!.whatsapp.replace(/\D/g, "")}`}>{s!.whatsapp}</a></p>}
        {s!.contact_email && <p><a className="ltr-isolate underline underline-offset-4" href={`mailto:${s!.contact_email}`}>{s!.contact_email}</a></p>}
        {s!.instagram && <p>{t("instagram")}: <span className="ltr-isolate">{s!.instagram}</span></p>}
      </div>}
    </div>
    <div className="border-t border-ivory/15 px-5 py-3 text-center text-xs text-ivory/55">{BRAND.name} {t("fragrances")} · {t("egypt")} · {t("cod")}</div>
  </footer>;
}

export function ProductCard({ p, offers, priority = false }: { p: Product; offers: Offer[]; priority?: boolean }) {
  const { addToCart, toggleWish, isWished, showToast } = useStore();
  const { lang, t, money } = useLang();
  const v = p.variants.find(x => x.active) || p.variants[0];
  const offer = offerForProduct(p, offers);
  const wished = isWished(p.id);
  const name = productName(p, lang);
  if (!v) return null;
  return <article className="flex flex-col overflow-hidden rounded-3xl border border-stone bg-white/55 shadow-[0_8px_30px_rgba(37,39,34,0.06)]">
    <div className="relative">
      <Link href={`/product/${p.slug}`}><BottleArt name={name} familyKey={p.scent_family} imageUrl={p.image_url} test={p.is_test} priority={priority} className="aspect-[4/4.15] w-full" /></Link>
      {offer && <span className="absolute start-2 top-2 rounded-full bg-offer px-2.5 py-1 text-[11px] font-bold text-white">{offerLabelLocalized(offer, t)}</span>}
      <button aria-label={wished ? t("removeFromWishlist", { name }) : t("saveToWishlist", { name })} aria-pressed={wished}
        onClick={() => { const added = toggleWish({ id: p.id, name: p.name, name_ar: p.name_ar, slug: p.slug, price: v.price, scent_family: p.scent_family, gender: p.gender, gender_label: p.gender_label }); showToast(added ? t("savedWishlist") : t("removedWishlist")); }}
        className="absolute bottom-2 end-2 flex h-11 w-11 items-center justify-center rounded-full bg-ivory/95 text-xl shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-earth">{wished ? "♥" : "♡"}</button>
    </div>
    <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4">
      <p className="text-[10px] font-bold uppercase leading-relaxed tracking-wide sm:text-[11px] sm:tracking-wider" style={{ color: family(p.scent_family).text }}>{familyLabel(p.scent_family, lang, p.scent_family_label, true)}</p>
      <Link href={`/product/${p.slug}`} className="mt-1 font-serif text-lg leading-snug hover:underline sm:text-xl">{name}</Link>
      {p.inspired_by && <p className="mt-0.5 text-[13px] leading-snug text-charcoal/65">{t("inspiredByPrefix")} <bdi>{p.inspired_by}</bdi></p>}
      <div className="mt-auto pt-2">
        <p className="text-base font-bold">{money(v.price)} {!offer && v.compare_at_price && <span className="ms-1 text-sm font-medium text-charcoal/50 line-through">{money(v.compare_at_price)}</span>}</p>
        {v.stock === 0 ? <p className="mt-1 text-xs font-bold text-offer">{t("soldOut")}</p> : v.stock <= 3 ? <p className="mt-1 text-xs font-bold text-offer">{t("onlyLeft", { n: v.stock })}</p> : null}
        <button disabled={v.stock === 0} onClick={() => addToCart({ type: "variant", id: v.id, name: p.name, name_ar: p.name_ar, unit_price: v.price, slug: p.slug, scent_family: p.scent_family })}
          className="mt-2 flex min-h-[48px] w-full items-center justify-center whitespace-nowrap rounded-full bg-charcoal px-3 text-sm font-semibold text-ivory transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-earth disabled:opacity-40">{t("addToCart")}</button>
      </div>
    </div>
  </article>;
}

export function BundleCard({ b }: { b: Bundle }) {
  const { addToCart } = useStore();
  const { lang, t, money } = useLang();
  const name = bundleName(b, lang);
  return <article className="flex flex-col overflow-hidden rounded-3xl border border-stone bg-white/55 shadow-[0_8px_30px_rgba(37,39,34,0.06)]">
    <div className="relative">
      <Link href={`/bundle/${b.slug}`}><BottleArt name={name} familyKey="night" imageUrl={b.image_url} test={b.is_test} small className="aspect-[4/3.4] w-full" /></Link>
      {Number(b.saving) > 0 && <span className="absolute bottom-2 start-2 rounded-full bg-bundle px-2.5 py-1 text-[11px] font-bold text-white shadow">{t("saveAmount", { amount: money(b.saving) })}</span>}
    </div>
    <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-bundle">{t("bundleCount", { n: b.items.length })}</p>
      <Link href={`/bundle/${b.slug}`} className="mt-1 font-serif text-lg leading-snug hover:underline sm:text-xl">{name}</Link>
      <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-charcoal/65">{b.items.map(i => lang === "ar" && i.product_name_ar ? i.product_name_ar : i.product_name).join(" · ")}</p>
      <div className="mt-auto pt-2">
        <p className="text-base font-bold">{money(b.price)}</p>
        {b.available_quantity === 0 && <p className="mt-1 text-xs font-bold text-offer">{t("soldOut")}</p>}
        <button disabled={b.available_quantity === 0} onClick={() => addToCart({ type: "bundle", id: b.id, name: b.name, name_ar: b.name_ar, unit_price: b.price, slug: b.slug, scent_family: "night" })}
          className="mt-2 flex min-h-[48px] w-full items-center justify-center whitespace-nowrap rounded-full bg-charcoal px-3 text-sm font-semibold text-ivory transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-earth disabled:opacity-40">{t("addBundle")}</button>
      </div>
    </div>
  </article>;
}

export function useQuote() {
  const { cart } = useStore();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!cart.length) { setQuote(null); setError(""); return; }
    setLoading(true);
    const t = setTimeout(() => {
      api<Quote>("/api/cart/quote/", { method: "POST", body: JSON.stringify({ items: cart.map(x => ({ type: x.type, id: x.id, quantity: x.quantity })) }) })
        .then(q => { setQuote(q); setError(""); }).catch(e => { setQuote(null); setError(e.message); }).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [cart]);
  return { quote, error, loading };
}

export function CartLines({ readOnly = false }: { readOnly?: boolean }) {
  const { cart, setQty, removeLine, setCartOpen } = useStore();
  const { lang, t, money } = useLang();
  if (!cart.length) return <div className="py-10 text-center"><p className="font-serif text-2xl">{t("cartEmpty")}</p><p className="mt-2 text-sm text-charcoal/65">{t("cartEmptyBody")}</p><Link href="/" onClick={() => setCartOpen(false)} className={`${btn} mt-5`}>{t("shopPerfumes")}</Link></div>;
  return <ul className="divide-y divide-stone">
    {cart.map(line => {
      const name = lang === "ar" && line.name_ar ? line.name_ar : line.name;
      return (
      <li key={`${line.type}-${line.id}`} className="flex gap-3 py-4">
        <BottleArt name={name} familyKey={line.scent_family} compact className="h-24 w-20 shrink-0 rounded-3xl" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-serif text-lg leading-snug">{name}</p>
            {!readOnly && <button aria-label={t("removeItem", { name })} onClick={() => removeLine(line.type, line.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl hover:bg-stone">×</button>}
          </div>
          {line.type === "bundle" && <p className="text-xs font-bold uppercase tracking-wider text-earth">{t("bundle")}</p>}
          <div className="mt-2 flex items-center justify-between">
            {readOnly
              ? <span className="text-sm font-semibold text-charcoal/70" aria-label={t("quantityN", { n: line.quantity })}>× {line.quantity}</span>
              : <div className="flex items-center rounded-full border border-sand">
                  <button aria-label={t("decreaseQty")} onClick={() => setQty(line.type, line.id, line.quantity - 1)} className="flex h-11 w-11 items-center justify-center text-xl">−</button>
                  <span className="w-8 text-center font-bold" aria-label={t("quantityN", { n: line.quantity })}>{line.quantity}</span>
                  <button aria-label={t("increaseQty")} onClick={() => setQty(line.type, line.id, line.quantity + 1)} className="flex h-11 w-11 items-center justify-center text-xl">+</button>
                </div>}
            <p className="font-bold">{money(Number(line.unit_price) * line.quantity)}</p>
          </div>
        </div>
      </li>); })}
  </ul>;
}

/* Drawer: progress + one hint + total + Checkout. Checkout page: full
   breakdown, read-only. Delivery fee lives here and at checkout only. */
export function QuoteSummary({ variant = "drawer" }: { variant?: "drawer" | "checkout" }) {
  const { cart, setCartOpen } = useStore();
  const { lang, t, money } = useLang();
  const { quote, error, loading } = useQuote();
  if (!cart.length) return null;
  const pct = quote ? Math.min(100, (Number(quote.subtotal_after_offers) / Number(quote.free_delivery_threshold || 1)) * 100) : 0;
  const breakdownNames = quote?.offer_breakdown.map(o => lang === "ar" && o.offer_ar ? o.offer_ar : o.offer).join(", ");
  const hint = quote?.hints[0];
  return <div className={variant === "checkout" ? "rounded-3xl border border-stone bg-white/60 p-5" : ""}>
    {error && <p role="alert" className="mb-3 rounded-3xl bg-dangerbg px-4 py-3 text-sm font-semibold text-danger">{error}</p>}
    {quote && <>
      <div className="mb-3">
        {Number(quote.amount_to_free_delivery) > 0
          ? <p className="text-sm">{t("addMoreFreeDelivery", { amount: money(quote.amount_to_free_delivery) })}</p>
          : <p className="text-sm font-bold text-earth">{t("youHaveFreeDelivery")} 🎉</p>}
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone"><div className="h-full rounded-full bg-earth transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
      {hint && <p className="mb-3 rounded-3xl bg-stone/70 px-4 py-2.5 text-sm">{t("offerHint", { n: hint.add_more, offer: lang === "ar" && hint.offer_ar ? hint.offer_ar : hint.offer })}</p>}
      {variant === "checkout"
        ? <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt>{t("subtotal")}</dt><dd>{money(quote.subtotal_before_offers)}</dd></div>
            {Number(quote.offer_discount) > 0 && <div className="flex justify-between font-semibold text-danger"><dt>{t("offers")}{breakdownNames ? ` (${breakdownNames})` : ""}</dt><dd>−{money(quote.offer_discount)}</dd></div>}
            <div className="flex justify-between"><dt>{t("delivery")}</dt><dd>{Number(quote.delivery_fee) === 0 ? t("free") : money(quote.delivery_fee)}</dd></div>
            <div className="flex justify-between border-t border-stone pt-3 text-lg font-bold"><dt>{t("total")}</dt><dd>{money(quote.total)}</dd></div>
          </dl>
        : <div className="flex justify-between text-lg font-bold"><span>{t("total")}</span><span>{money(quote.total)}</span></div>}
    </>}
    {loading && !quote && <p className="text-sm text-charcoal/60">{t("calculating")}</p>}
    {variant === "drawer" && <Link href="/checkout" onClick={() => setCartOpen(false)} className={`${btn} mt-4 w-full ${error ? "pointer-events-none opacity-40" : ""}`}>{t("checkout")}</Link>}
  </div>;
}

export function CartDrawer() {
  const { cartOpen, setCartOpen, cartCount } = useStore();
  const { t } = useLang();
  useEffect(() => { document.body.style.overflow = cartOpen ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [cartOpen]);
  if (!cartOpen) return null;
  return <div className="fixed inset-0 z-[80]">
    <button aria-label={t("closeCart")} className="absolute inset-0 bg-charcoal/45" onClick={() => setCartOpen(false)} />
    <aside className="drawer-end absolute end-0 top-0 flex h-full w-full flex-col bg-ivory shadow-2xl sm:w-[440px]" aria-label={t("cart")}>
      <div className="flex h-14 items-center justify-between border-b border-sand/50 px-5">
        <h2 className="font-serif text-xl">{t("yourCart")} {cartCount > 0 && `(${cartCount})`}</h2>
        <button aria-label={t("closeCart")} onClick={() => setCartOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full text-2xl">×</button>
      </div>
      <div className="flex-1 overflow-y-auto px-5"><CartLines /></div>
      {cartCount > 0 && <div className="border-t border-sand/50 p-4"><QuoteSummary /></div>}
    </aside>
  </div>;
}

export function Skeletons({ n = 6 }: { n?: number }) {
  const { t } = useLang();
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4" aria-label={t("loadingPerfumes")}>
    {Array.from({ length: n }).map((_, i) => <div key={i} className="animate-pulse overflow-hidden rounded-3xl border border-stone bg-white/50"><div className="aspect-[4/4.6] bg-stone" /><div className="space-y-2 p-4"><div className="h-3 w-1/2 rounded bg-stone" /><div className="h-5 w-3/4 rounded bg-stone" /><div className="h-11 rounded-full bg-stone" /></div></div>)}
  </div>;
}
