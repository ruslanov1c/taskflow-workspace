import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSessionUser } from "@/hooks/use-session-user";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions } from "@/lib/task-queries";
import { initials } from "@/lib/tasks";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — TaskFlow" },
      { name: "description", content: "Manage your TaskFlow profile, password and session." },
      { property: "og:title", content: "Settings — TaskFlow" },
      { property: "og:description", content: "Manage your TaskFlow profile, password and session." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

const nameSchema = z.string().trim().min(1, "Enter your name").max(80, "Name must be 80 characters or fewer");
const passwordSchema = z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer");

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card shadow-card">
      <div className="border-b px-5 py-4">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function ProfileForm() {
  const user = useSessionUser();
  const qc = useQueryClient();
  const [name, setName] = useState(user.displayName);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: async (displayName: string) => {
      const { error: e } = await supabase
        .from("profiles")
        .upsert({ id: user.id, display_name: displayName });
      if (e) throw new Error(e.message);
      return displayName;
    },
    onSuccess: (displayName) => {
      qc.setQueryData(profileQueryOptions.queryKey, { displayName });
      toast.success("Profile updated");
    },
    onError: () => toast.error("Couldn't update your profile. Please try again."),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = nameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter your name");
      return;
    }
    setError("");
    save.mutate(parsed.data);
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar className="size-14">
          <AvatarFallback className="bg-primary text-lg font-semibold text-primary-foreground">
            {initials(name || user.displayName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user.displayName}</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="display-name">Display name</Label>
          <Input
            id="display-name"
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={error ? true : undefined}
          />
          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={user.email} readOnly disabled />
        </div>
      </div>
      <Button type="submit" disabled={save.isPending || name.trim() === user.displayName}>
        {save.isPending && <Loader2 className="animate-spin" />}
        Save changes
      </Button>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const change = useMutation({
    mutationFn: async () => {
      const { error: e } = await supabase.auth.updateUser({ password: next, current_password: current });
      if (e) throw new Error(e.message);
    },
    onSuccess: () => {
      setCurrent("");
      setNext("");
      toast.success("Password changed");
    },
    onError: () =>
      setError("Couldn't change your password. Check your current password and try a different new one."),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!current) {
      setError("Enter your current password");
      return;
    }
    const parsed = passwordSchema.safeParse(next);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a new password");
      return;
    }
    setError("");
    change.mutate();
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="current-password">Current password</Label>
          <Input id="current-password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input id="new-password" type="password" autoComplete="new-password" value={next} maxLength={72} onChange={(e) => setNext(e.target.value)} />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" variant="outline" disabled={change.isPending}>
        {change.isPending && <Loader2 className="animate-spin" />}
        Change password
      </Button>
    </form>
  );
}

function SettingsPage() {
  const user = useSessionUser();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Couldn't sign out. Please try again.");
      return;
    }
    qc.clear();
    await navigate({ to: "/auth" });
  };
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground">Manage your profile and account.</p>
      </div>
      <Section title="Profile" hint="Your name appears on tasks assigned to you.">
        <ProfileForm />
      </Section>
      {user.hasPassword && (
        <Section title="Password" hint="Choose a password with at least 8 characters.">
          <PasswordForm />
        </Section>
      )}
      <Section title="Session" hint="Sign out of TaskFlow on this device.">
        <Button variant="outline" onClick={() => void signOut()}>
          <LogOut />
          Sign out
        </Button>
      </Section>
    </div>
  );
}
