/* ============================================================
   Bloomify AI — auth-service.js  (ES module)
   ------------------------------------------------------------
   Integrasi rasmi Supabase Authentication melalui SDK v2.

   Konfigurasi dibaca daripada window.BLOOMIFY_CONFIG:
     supabaseUrl
     supabasePublishableKey   (kunci awam — BUKAN service_role)

   Jika kedua-duanya kosong, klien TIDAK dicipta dan setiap
   panggilan memulangkan { ok:false, reason:"not_configured" }.
   Tiada sesi palsu, tiada akaun hardcoded.

   NOTA KESELAMATAN:
   - Kunci service_role TIDAK BOLEH berada di sini.
   - Semakan peranan di sini adalah UX sahaja. Server (n8n) mesti
     mengesahkan token dan peranan sekali lagi.
   - Sesi disimpan oleh SDK Supabase (localStorage) — tingkah laku
     standard SPA. Tiada PII pelanggan lain disimpan sendiri.
   ============================================================ */

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const CFG = window.BLOOMIFY_CONFIG || {};
const configured = Boolean(CFG.supabaseUrl && CFG.supabasePublishableKey);

let client = null;

if (configured) {
  client = createClient(CFG.supabaseUrl, CFG.supabasePublishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce"
    }
  });
}

function notConfigured() {
  return { ok: false, reason: "not_configured", error: "Supabase belum dikonfigurasikan." };
}

/* ---------- Sesi ---------- */
async function getSession() {
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data ? data.session : null;
}

async function getUser() {
  if (!client) return null;
  const { data } = await client.auth.getUser();
  return data ? data.user : null;
}

function onChange(cb) {
  if (!client) return () => {};
  const { data } = client.auth.onAuthStateChange((event, session) => cb(event, session));
  return () => data.subscription.unsubscribe();
}

/* ---------- Daftar / log masuk ---------- */
async function signUp({ email, password, name, phone, whatsappConsent, redirectTo }) {
  if (!client) return notConfigured();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: redirectTo || (location.origin + "/customer/login.html?verified=1"),
      data: {
        full_name: name || "",
        phone: phone || "",
        whatsapp_consent: Boolean(whatsappConsent)
      }
    }
  });
  if (error) return { ok: false, reason: "auth_error", code: error.code || error.error_code || null, error: error.message };
  return { ok: true, needsVerification: !data.session, user: data.user };
}

async function signIn({ email, password }) {
  if (!client) return notConfigured();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, reason: "auth_error", code: error.code || error.error_code || null, error: error.message };
  return { ok: true, session: data.session, user: data.user };
}

async function signOut() {
  if (!client) return notConfigured();
  const { error } = await client.auth.signOut();
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ---------- Reset kata laluan ---------- */
async function requestPasswordReset(email) {
  if (!client) return notConfigured();
  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin + "/customer/login.html?reset=1"
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

async function updatePassword(newPassword) {
  if (!client) return notConfigured();
  const { error } = await client.auth.updateUser({ password: newPassword });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ---------- Google & tetamu ---------- */
async function signInWithGoogle() {
  if (!client) return notConfigured();
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: location.origin + "/customer/redirect.html" }
  });
  return error ? { ok: false, reason: "provider_error", error: error.message } : { ok: true, redirect: true };
}

async function signInAnonymously() {
  if (!client) return notConfigured();
  if (CFG.features && CFG.features.anonymous === false) {
    return { ok: false, reason: "disabled", error: "Log masuk tetamu dimatikan." };
  }
  const { data, error } = await client.auth.signInAnonymously();
  if (error) return { ok: false, reason: "auth_error", error: error.message };
  return { ok: true, session: data.session, user: data.user };
}

/* ---------- MFA TOTP ---------- */
async function verifyMfa(code) {
  if (!client) return notConfigured();
  const list = await client.auth.mfa.listFactors();
  if (list.error) return { ok: false, reason: "list_failed", error: list.error.message };
  const factors = list.data.all || [];
  const factor = factors.find(f => f.factor_type === "totp" && f.status === "verified") || factors[0];
  if (!factor) return { ok: false, reason: "no_factor", error: "Tiada faktor MFA berdaftar." };

  const { data, error } = await client.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: String(code).trim()
  });
  if (error) return { ok: false, reason: "mfa_failed", code: error.code || null, error: error.message };
  return { ok: true, session: data.session || null };
}

async function enrollTotp() {
  if (!client) return notConfigured();
  const { data, error } = await client.auth.mfa.enroll({ factorType: "totp" });
  if (error) return { ok: false, error: error.message };
  return { ok: true, factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/* ---------- Provider tersedia (cache) ---------- */
let settingsCache = null;

async function providers() {
  if (!configured) return null;
  if (settingsCache) return settingsCache;
  try {
    const res = await fetch(`${CFG.supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: CFG.supabasePublishableKey }
    });
    if (!res.ok) return null;
    const s = await res.json();
    settingsCache = {
      google: Boolean(s.external && s.external.google),
      email: Boolean(s.external && s.external.email),
      anonymous: Boolean(s.external && s.external.anonymous_users),
      autoconfirm: Boolean(s.mailer_autoconfirm)
    };
    return settingsCache;
  } catch (e) {
    return null;
  }
}

/* ---------- Peranan & MFA (UX sahaja) ---------- */
function roleOf(user) {
  if (!user) return null;
  const meta = user.app_metadata || {};
  return meta.role || (user.is_anonymous ? "guest" : "customer");
}

function assuranceOf(session) {
  // aal daripada claim JWT; disahkan oleh Supabase, bukan dikira sendiri
  try {
    const token = session && session.access_token;
    if (!token) return null;
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.aal || null;
  } catch (e) {
    return null;
  }
}

async function requireSeller() {
  const session = await getSession();
  if (!session) return { ok: false, reason: "no_session" };
  const role = roleOf(session.user);
  if (role !== "seller") return { ok: false, reason: "not_seller", role };
  const aal = assuranceOf(session);
  if (aal !== "aal2") return { ok: false, reason: "mfa_required", aal };
  return { ok: true, role, aal, session };
}

async function listMfaFactors() {
  if (!client) return notConfigured();
  const { data, error } = await client.auth.mfa.listFactors();
  return error ? { ok: false, error: error.message } : { ok: true, factors: data };
}

const api = {
  configured,
  client: () => client,
  getSession, getUser, onChange,
  signUp, signIn, signOut,
  requestPasswordReset, updatePassword,
  signInWithGoogle, signInAnonymously,
  roleOf, assuranceOf, requireSeller, listMfaFactors, providers, verifyMfa, enrollTotp
};

window.BloomifyAuth = api;
window.dispatchEvent(new CustomEvent("bloomify:auth-ready", { detail: { configured } }));

export default api;
export {
  configured, getSession, getUser, onChange, signUp, signIn, signOut,
  requestPasswordReset, updatePassword, signInWithGoogle, signInAnonymously,
  roleOf, assuranceOf, requireSeller, listMfaFactors, providers, verifyMfa, enrollTotp
};
