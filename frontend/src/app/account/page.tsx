"use client";
import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { btn, btnGhost, inputCls } from "@/components/ui";
import { adminUrl, api, AuthResponse, AuthUser, CustomerOrder, getAuthToken, isAdminUser, Paged, setAuthToken, validEgyptianPhone } from "@/lib/api";
import { statusLabel, translateApiMessage, useLang } from "@/lib/i18n";

type Mode = "signin" | "register" | "forgot" | "reset";

export default function AccountPage() {
  const { lang, t, money } = useLang();
  const [mode, setMode] = useState<Mode>("signin");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [resetUid, setResetUid] = useState("");
  const [resetToken, setResetToken] = useState("");

  const loadAccount = useCallback(async () => {
    const me = await api<AuthUser>("/api/auth/me/");
    setUser(me);
    const data = await api<Paged<CustomerOrder> | CustomerOrder[]>("/api/my-orders/?page_size=100");
    setOrders(Array.isArray(data) ? data : data.results);
  }, []);

  useEffect(() => {
    // Password-reset link lands here: /account?reset_uid=...&reset_token=...
    const params = new URLSearchParams(window.location.search);
    const uid = params.get("reset_uid");
    const token = params.get("reset_token");
    if (uid && token) {
      setResetUid(uid); setResetToken(token); setMode("reset");
      window.history.replaceState(null, "", "/account");
      setChecking(false);
      return;
    }
    if (!getAuthToken()) { setChecking(false); return; }
    loadAccount()
      .catch(() => { setAuthToken(null); setUser(null); })
      .finally(() => setChecking(false));
  }, [loadAccount]);

  function switchMode(m: Mode) { setMode(m); setError(""); setNotice(""); setPassword(""); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setNotice("");
    if (mode === "register" && phone.trim() && !validEgyptianPhone(phone)) {
      setError(t("errPhoneOptional"));
      return;
    }
    setBusy(true);
    try {
      if (mode === "register" || mode === "signin") {
        const path = mode === "register" ? "/api/auth/register/" : "/api/auth/login/";
        const body = mode === "register"
          ? { name: name.trim(), email: email.trim(), password, phone: phone.trim() }
          : { email: email.trim(), password };
        const res = await api<AuthResponse>(path, { method: "POST", body: JSON.stringify(body) });
        setAuthToken(res.token);
        setPassword("");
        await loadAccount();
        setNotice(mode === "register" ? t("accountCreated") : t("welcomeBack"));
      } else if (mode === "forgot") {
        const res = await api<{ detail: string }>("/api/auth/forgot-password/", {
          method: "POST", body: JSON.stringify({ email: email.trim() }),
        });
        setNotice(`${translateApiMessage(res.detail, lang)} ${t("emailSetupNotice")}`);
      } else if (mode === "reset") {
        const res = await api<{ detail: string }>("/api/auth/reset-password/", {
          method: "POST",
          body: JSON.stringify({ uid: resetUid, token: resetToken, password }),
        });
        setAuthToken(null);
        switchMode("signin");
        setNotice(translateApiMessage(res.detail, lang));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("somethingWrong"));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true); setError("");
    try { await api("/api/auth/logout/", { method: "POST", body: "{}" }); }
    catch { /* token is cleared locally either way */ }
    setAuthToken(null);
    setUser(null); setOrders(null); setBusy(false);
    switchMode("signin");
    setNotice(t("signedOutNotice"));
  }

  if (checking) {
    return <div className="mx-auto max-w-md pb-12 pt-8 text-center">
      <h1 className="font-serif text-4xl">{t("account")}</h1>
      <p className="mt-6 text-sm text-charcoal/65">{t("checkingAccount")}</p>
    </div>;
  }

  if (user) {
    return <div className="mx-auto max-w-2xl pb-12 pt-8">
      <h1 className="text-center font-serif text-4xl">{t("myAccount")}</h1>
      <div className="mt-6 rounded-[28px] border border-stone bg-white/50 p-6">
        <p className="font-serif text-2xl">{t("hiName", { name: user.name })}</p>
        <p className="mt-1 text-sm text-charcoal/70"><span className="ltr-isolate">{user.email}</span>{user.phone ? <> · <span className="ltr-isolate">{user.phone}</span></> : ""}</p>
        {notice && <p role="status" className="mt-4 rounded-2xl bg-stone/70 px-4 py-3 text-sm">{notice}</p>}
        {error && <p role="alert" className="mt-4 rounded-2xl bg-[#F6E3DE] px-4 py-3 text-sm font-semibold text-[#7A2E22]">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          {isAdminUser(user) && <a href={adminUrl()} className={btn}>{t("openAdmin")}</a>}
          <Link href="/" className={isAdminUser(user) ? btnGhost : btn}>{t("continueShopping")}</Link>
          <button onClick={logout} disabled={busy} className={btnGhost}>{busy ? t("signingOut") : t("signOut")}</button>
        </div>
      </div>

      <h2 className="mt-8 font-serif text-2xl">{t("myOrders")}</h2>
      {orders === null ? (
        <p className="mt-3 text-sm text-charcoal/65">{t("loadingOrders")}</p>
      ) : orders.length === 0 ? (
        <div className="mt-3 rounded-[28px] border border-stone bg-white/50 p-6 text-sm leading-relaxed">
          <p>{t("noOrdersAccount")}{" "}
            <Link href="/track" className="font-semibold underline underline-offset-4">{t("myOrdersTracking")}</Link>.</p>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {orders.map(o => (
            <li key={o.code} className="rounded-[28px] border border-stone bg-white/50 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="ltr-isolate font-serif text-lg">{o.code}</p>
                <p className="text-sm font-bold">{statusLabel(o.status, lang)}</p>
              </div>
              <p className="mt-1 text-sm text-charcoal/70">
                {new Date(o.created_at).toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-EG")} · {money(o.total)} · {t("cod")}
              </p>
              <p className="mt-1 text-sm text-charcoal/70">
                {o.items.map(i => `${i.quantity} × ${lang === "ar" && i.name_ar ? i.name_ar : i.name}`).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>;
  }

  const titles: Record<Mode, string> = {
    signin: t("signIn"), register: t("createAccount"),
    forgot: t("forgotPassword"), reset: t("chooseNewPassword"),
  };

  return <div className="mx-auto max-w-md pb-12 pt-8">
    <h1 className="text-center font-serif text-4xl">{t("account")}</h1>
    {(mode === "signin" || mode === "register") && (
      <div className="mt-6 flex rounded-full border border-sand bg-white/60 p-1" role="tablist" aria-label={t("account")}>
        {(["signin", "register"] as const).map(m => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}
            className={`min-h-[48px] flex-1 rounded-full text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-earth ${mode === m ? "bg-charcoal text-ivory" : ""}`}>
            {m === "signin" ? t("signIn") : t("createAccount")}
          </button>))}
      </div>
    )}
    <div className="mt-5 rounded-[28px] border border-stone bg-white/50 p-6">
      <h2 className="font-serif text-2xl">{titles[mode]}</h2>
      {mode === "forgot" && <p className="mt-2 text-sm leading-relaxed text-charcoal/70">
        {t("forgotBody")}</p>}
      {notice && <p role="status" className="mt-4 rounded-2xl bg-stone/70 px-4 py-3 text-sm leading-relaxed">{notice}</p>}
      {error && <p role="alert" className="mt-4 rounded-2xl bg-[#F6E3DE] px-4 py-3 text-sm font-semibold text-[#7A2E22]">{error}</p>}
      <form className="mt-5 space-y-4" onSubmit={submit} aria-label={titles[mode]}>
        {mode === "register" && (
          <input aria-label={t("fullName")} placeholder={t("fullName")} autoComplete="name" required
            value={name} onChange={e => setName(e.target.value)} className={inputCls} />
        )}
        {mode !== "reset" && (
          <input aria-label={t("emailLabel")} placeholder={t("emailLabel")} type="email" dir="ltr" inputMode="email"
            autoComplete="email" required value={email}
            onChange={e => setEmail(e.target.value)} className={inputCls} />
        )}
        {mode === "register" && (
          <input aria-label={t("phoneOptional")} placeholder={t("phoneOptionalPlaceholder")} dir="ltr"
            inputMode="tel" autoComplete="tel" value={phone}
            onChange={e => setPhone(e.target.value)} className={inputCls} />
        )}
        {mode !== "forgot" && (
          <input aria-label={mode === "reset" ? t("newPassword") : t("password")}
            placeholder={mode === "reset" ? t("newPassword") : t("password")} type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required minLength={mode === "signin" ? undefined : 8}
            value={password} onChange={e => setPassword(e.target.value)} className={inputCls} />
        )}
        {(mode === "register" || mode === "reset") &&
          <p className="-mt-2 text-xs text-charcoal/60">{t("passwordHint")}</p>}
        <button disabled={busy} className={`${btn} w-full !min-h-[56px]`}>
          {busy ? t("pleaseWait") :
            mode === "signin" ? t("signIn") :
            mode === "register" ? t("createAccount") :
            mode === "forgot" ? t("sendReset") : t("setNewPassword")}
        </button>
      </form>
      <div className="mt-5 flex flex-col gap-1 text-center text-sm">
        {mode === "signin" && (
          <button onClick={() => switchMode("forgot")}
            className="inline-flex min-h-[44px] items-center justify-center font-semibold underline underline-offset-4">
            {t("forgotPasswordQ")}</button>
        )}
        {(mode === "forgot" || mode === "reset") && (
          <button onClick={() => switchMode("signin")}
            className="inline-flex min-h-[44px] items-center justify-center font-semibold underline underline-offset-4">
            {t("backToSignIn")}</button>
        )}
        <Link href="/track" className="inline-flex min-h-[44px] items-center justify-center font-semibold underline underline-offset-4">{t("myOrdersTracking")}</Link>
        <Link href="/" className="inline-flex min-h-[44px] items-center justify-center font-semibold underline underline-offset-4">{t("continueAsGuest")}</Link>
      </div>
    </div>
  </div>;
}
