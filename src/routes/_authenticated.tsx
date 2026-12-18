import { useEffect } from "react";
import { Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { AppSidebar } from "@/components/app-sidebar";
import { TaskActionsProvider } from "@/components/task-actions";
import { TopBar } from "@/components/top-bar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions, tasksQueryOptions } from "@/lib/task-queries";

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background" role="status">
      <Loader2 className="size-6 animate-spin text-primary" />
      <span className="sr-only">Loading TaskFlow…</span>
    </div>
  );
}

export const Route = createFileRoute("/_authenticated")({
  // The session lives in the browser, so the signed-in area renders there only.
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) throw redirect({ to: "/auth" });
    const providers: unknown = user.app_metadata["providers"];
    return {
      user: {
        id: user.id,
        email: user.email ?? "",
        hasPassword: Array.isArray(providers) && providers.includes("email"),
      },
    };
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(tasksQueryOptions),
      context.queryClient.ensureQueryData(profileQueryOptions),
    ]);
  },
  pendingComponent: Loading,
  component: AppLayout,
});

function AppLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        qc.clear();
        void navigate({ to: "/auth" });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [navigate, qc]);

  return (
    <SidebarProvider>
      <TaskActionsProvider>
        <div className="flex min-h-screen w-full bg-background">
          <AppSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar />
            <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6 lg:p-8">
              <Outlet />
            </main>
          </div>
        </div>
      </TaskActionsProvider>
    </SidebarProvider>
  );
}
