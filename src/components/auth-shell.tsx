import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/logo";

export function AuthShell({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <Link to="/" className="mb-6">
        <Logo />
      </Link>
      <main className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-pop sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
