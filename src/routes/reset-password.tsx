import { useEffect, useState, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — TaskFlow" },
      { name: "description", content: "Set a new password for your TaskFlow account." },
      { property: "og:title", content: "Choose a new password — TaskFlow" },
      { property: "og:description", content: "Set a new password for your TaskFlow account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

const password = z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer");

function ResetPassword() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && isRecovery)) setState("ready");
    });
    void supabase.auth.getSession().then(({ data: s }) => {
      setState((prev) => (prev === "ready" ? prev : s.session && isRecovery ? "ready" : prev));
    });
    const timer = window.setTimeout(() => setState((prev) => (prev === "checking" ? "invalid" : prev)), 4000);
    return () => {
      data.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = password.safeParse(value);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a new password");
      return;
    }
    setError("");
    setBusy(true);
    const { error: e2 } = await supabase.auth.updateUser({ password: parsed.data });
    setBusy(false);
    if (e2) {
      setError("We couldn't save that password. Please try a different one.");
      return;
    }
    toast.success("Password updated");
    await navigate({ to: "/dashboard", replace: true });
  };

  if (state === "checking") {
    return (
      <AuthShell title="Choose a new password" hint="Checking your reset link…">
        <div className="flex justify-center py-4" role="status">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      </AuthShell>
    );
  }
  if (state === "invalid") {
    return (
      <AuthShell title="This link has expired" hint="Reset links can be used once and expire after a while. Request a new one to continue.">
        <Button asChild className="w-full">
          <Link to="/auth">Back to sign in</Link>
        </Button>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Choose a new password" hint="Enter a new password for your account.">
      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input id="new-password" type="password" autoComplete="new-password" value={value} maxLength={72} onChange={(e) => setValue(e.target.value)} className="h-10" />
          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}
        </div>
        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          Save new password
        </Button>
      </form>
    </AuthShell>
  );
}
