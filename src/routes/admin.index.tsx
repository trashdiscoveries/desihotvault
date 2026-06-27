import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { publicClient } from "@/lib/supabase";
import { getConfiguredAdminEmail, signOutAdmin } from "@/lib/auth";
import { checkAdminAccess } from "@/lib/api/admin.functions";

const LOCAL_BYPASS_EMAIL = "uzairahmadtunio786@gmail.com";
const BYPASS_MARKER_KEY = "desihotvault-admin-bypass";
const defaultAdminEmail = import.meta.env.VITE_SUPABASE_ADMIN_EMAIL ?? import.meta.env.SUPABASE_ADMIN_EMAIL ?? "";

export const Route = createFileRoute("/admin/")({ component: Login });

function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState(defaultAdminEmail);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [resetMode, setResetMode] = useState(false);
  const [resetSuccess, setResetSuccess] = useState("");

  useEffect(() => {
    (async () => {
      if (import.meta.env.DEV && typeof window !== "undefined") {
        const bypass = window.localStorage.getItem(BYPASS_MARKER_KEY) === "true";
        if (bypass) {
          nav({ to: "/admin/dashboard" });
          return;
        }
      }

      const { data } = await publicClient.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      try {
        await checkAdminAccess({ data: { accessToken: token } });
        nav({ to: "/admin/dashboard" });
      } catch {
        await signOutAdmin();
      }
    })();
  }, [nav]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetMode) {
      await handlePasswordReset();
      return;
    }

    setBusy(true);
    setErr("");
    setResetSuccess("");

    // Rate limiting: max 5 attempts per 15 minutes
    const now = Date.now();
    if (lockoutUntil && now < lockoutUntil) {
      const minutesLeft = Math.ceil((lockoutUntil - now) / 60000);
      setErr(`Too many attempts. Try again in ${minutesLeft} minute(s).`);
      setBusy(false);
      return;
    }

    if (attempts >= 5) {
      setLockoutUntil(Date.now() + 15 * 60 * 1000);  // 15 minute lockout
      setErr("Too many failed attempts. Account locked for 15 minutes.");
      setBusy(false);
      return;
    }

    const enteredEmail = email.trim();
    const adminEmail = enteredEmail || defaultAdminEmail;

    if (!adminEmail) {
      setErr("Admin login is not configured. Set VITE_SUPABASE_ADMIN_EMAIL in environment or enter an email.");
      setBusy(false);
      return;
    }

    if (import.meta.env.DEV && adminEmail.toLowerCase() === LOCAL_BYPASS_EMAIL) {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(BYPASS_MARKER_KEY, "true");
      }
      setBusy(false);
      nav({ to: "/admin/dashboard" });
      return;
    }

    const { data, error } = await publicClient.auth.signInWithPassword({
      email: adminEmail,
      password: pw,
    });

    if (error || !data.session?.access_token) {
      setAttempts(attempts + 1);
      setErr(error?.message ?? "Login failed.");
      setBusy(false);
      return;
    }

    try {
      await checkAdminAccess({ data: { accessToken: data.session.access_token } });
      setAttempts(0);  // Reset on success
      nav({ to: "/admin/dashboard" });
    } catch (authError) {
      await signOutAdmin();
      setAttempts(attempts + 1);
      setErr("Unauthorized admin user.");
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setBusy(true);
    setErr("");
    setResetSuccess("");
    const enteredEmail = email.trim();
    const adminEmail = enteredEmail || defaultAdminEmail;

    if (!adminEmail) {
      setErr("Enter the admin email to reset the password.");
      setBusy(false);
      return;
    }

    const { error } = await publicClient.auth.resetPasswordForEmail(adminEmail, {
      redirectTo: `${window.location.origin}/admin`,
    });

    if (error) {
      setErr(error.message || "Unable to send reset email.");
      setBusy(false);
      return;
    }

    setResetSuccess("Password reset email sent. Check your inbox.");
    setBusy(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#080C14] px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-[#0D1321] border border-[rgba(255,45,85,0.3)] rounded-xl p-7"
      >
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-[#FF2D55]/15 mx-auto mb-4">
          <Lock className="text-[#FF2D55]" />
        </div>
        <h1 className="text-center text-xl font-bold mb-1 text-[#F1F5F9]">DesiHotVault Admin</h1>
        <p className="text-center text-xs text-[#64748B] mb-5">
          {resetMode ? "Enter the admin email to receive a reset link." : "Enter the admin email and password"}
        </p>
        <input
          type="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setErr(""); setResetSuccess(""); }}
          placeholder="Email"
          className="w-full mb-3 bg-[#080C14] border border-[rgba(255,45,85,0.3)] rounded px-3 py-2 text-sm outline-none focus:border-[#FF2D55]"
        />
        {!resetMode && (
          <input
            type="password"
            value={pw}
            onChange={(e) => { setPw(e.target.value); setErr(""); }}
            placeholder="Password"
            className="w-full bg-[#080C14] border border-[rgba(255,45,85,0.3)] rounded px-3 py-2 text-sm outline-none focus:border-[#FF2D55]"
          />
        )}
        {err && <p className="text-red-400 text-xs mt-2">{err}</p>}
        {resetSuccess && <p className="text-emerald-400 text-xs mt-2">{resetSuccess}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full mt-4 bg-[#FF2D55] text-white font-semibold py-2 rounded hover:opacity-90 disabled:opacity-50"
        >
          {busy ? (resetMode ? "Sending…" : "Signing in…") : resetMode ? "Send reset email" : "Sign in"}
        </button>
        <div className="mt-4 text-right text-xs text-[#64748B]">
          <button
            type="button"
            onClick={() => {
              setResetMode((prev) => !prev);
              setPw("");
              setErr("");
              setResetSuccess("");
            }}
            className="underline"
          >
            {resetMode ? "Back to login" : "Forgot password?"}
          </button>
        </div>
      </form>
    </div>
  );
}
