import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    if (location.pathname !== "/preferences") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("preferences_completed")
        .eq("id", data.user.id)
        .maybeSingle();
      if (!profile?.preferences_completed) throw redirect({ to: "/preferences" });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
