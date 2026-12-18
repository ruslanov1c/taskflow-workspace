import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Loader2, MailCheck } from "lucide-react";
import { z } from "zod";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — TaskFlow" },
      { name: "description", content: "Sign in or create a free TaskFlow account to manage your tasks." },
      { property: "og:title", content: "Sign in — TaskFlow" },
      { property: "og:description", content: "Sign in or create a free TaskFlow account to manage your tasks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

const email = z.string().trim().email("Enter a valid email address").max(255);
const password = z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer");
const name = z.string().trim().min(1, "Enter your name").max(80, "Name must be 80 characters or fewer");

const COPY: Record<Mode, { title: string; hint: string; submit: string }> = {
  signin: { title: "Welcome back", hint: "Sign in to your TaskFlow account.", submit: "Sign in" },
  signup: { title: "Create your account", hint: "Start organising your tasks in minutes.", submit: "Create account" },
  forgot: { title: "Reset your password", hint: "We'll email you a link to choose a new password.", submit: "Send reset link" },
};

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"form" | "google" | "lovable" | null>(null);
  const [sent, setSent] = useState<"confirm" | "reset" | null>(null);

  // Already signed in (or just finished signing in): go to the dashboard.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && event === "SIGNED_IN") void navigate({ to: "/dashboard", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setErrors({});
    setSent(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    const parsedEmail = email.safeParse(form.email);
    if (!parsedEmail.success) next["email"] = parsedEmail.error.issues[0]?.message ?? "Enter your email";
    if (mode === "signup") {
      const n = name.safeParse(form.name);
      if (!n.success) next["name"] = n.error.issues[0]?.message ?? "Enter your name";
      const p = password.safeParse(form.password);
      if (!p.success) next["password"] = p.error.issues[0]?.message ?? "Enter a password";
    } else if (mode === "signin" && !form.password) {
      next["password"] = "Enter your password";
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !parsedEmail.success) return;

    setBusy("form");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsedEmail.data,
          password: form.password,
        });
        if (error) {
          setErrors({
            form:
              error.code === "email_not_confirmed"
                ? "Please confirm your email first — check your inbox for the link."
                : "That email and password don't match. Please try again.",
          });
        }
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: parsedEmail.data,
          password: form.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: form.name.trim() },
          },
        });
        if (error) {
          setErrors({
            form:
              error.code === "weak_password"
                ? "That password is too easy to guess. Please choose a stronger one."
                : "We couldn't create your account. Please check your details and try again.",
          });
        } else if (!data.session) {
          setSent("confirm");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(parsedEmail.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) setErrors({ form: "We couldn't send the email. Please try again in a minute." });
        else setSent("reset");
      }
    } finally {
      setBusy(null);
    }
  };

  const oauth = async (provider: "google" | "lovable") => {
    setErrors({});
    setBusy(provider);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.redirected) return;
    setBusy(null);
    if (result.error) {
      setErrors({ form: "Sign-in didn't complete. Please try again." });
      return;
    }
    await navigate({ to: "/dashboard", replace: true });
  };

  const copy = COPY[mode];

  if (sent) {
    return (
      <AuthShell
        title="Check your email"
        hint={
          sent === "confirm"
            ? `We sent a confirmation link to ${form.email.trim()}. Open it to finish creating your account.`
            : `If an account exists for ${form.email.trim()}, a reset link is on its way.`
        }
      >
        <div className="flex flex-col items-center gap-5">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <MailCheck className="size-7" />
          </span>
          <Button variant="outline" className="w-full" onClick={() => switchMode("signin")}>
            Back to sign in
          </Button>
        </div>
      </AuthShell>
    );
  }

  const fieldError = (key: string) =>
    errors[key] ? (
      <p role="alert" className="text-xs font-medium text-destructive">
        {errors[key]}
      </p>
    ) : null;

  return (
    <AuthShell title={copy.title} hint={copy.hint}>
      {mode !== "forgot" && (
        <>
          <div className="grid gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="google-btn h-10 w-full [&_svg]:size-[18px]"
              disabled={busy !== null}
              onClick={() => void oauth("google")}
            >
              {busy === "google" ? <Loader2 className="animate-spin" /> : <GoogleLogo />}
              Continue with Google
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full gap-2.5 [&_svg]:size-[18px]"
              disabled={busy !== null}
              onClick={() => void oauth("lovable")}
            >
              {busy === "lovable" ? <Loader2 className="animate-spin" /> : <LovableMark />}
              Continue with Lovable
            </Button>
          </div>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or with email
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
        {mode === "signup" && (
          <div className="grid gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" autoComplete="name" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-10" />
            {fieldError("name")}
          </div>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={form.email} maxLength={255} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-10" />
          {fieldError("email")}
        </div>
        {mode !== "forgot" && (
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              {mode === "signin" && (
                <button type="button" onClick={() => switchMode("forgot")} className="text-xs font-medium text-primary hover:underline">
                  Forgot password?
                </button>
              )}
            </div>
            <Input
              id="password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={form.password}
              maxLength={72}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="h-10"
            />
            {fieldError("password")}
          </div>
        )}
        {fieldError("form")}
        <Button type="submit" className="h-10 w-full" disabled={busy !== null}>
          {busy === "form" && <Loader2 className="animate-spin" />}
          {copy.submit}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "signin" ? "New to TaskFlow? " : mode === "signup" ? "Already have an account? " : "Remembered it? "}
        <button
          type="button"
          onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
          className="font-medium text-primary hover:underline"
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </AuthShell>
  );
}
