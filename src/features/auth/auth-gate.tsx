import type { ReactNode } from "react";
import { Splash } from "@/components/common/splash";
import { LoginPage } from "@/features/auth/login-page";
import { useAuth } from "@/providers/auth-provider";

/** Shows the app only to a signed-in user; everyone else gets the login screen. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { state } = useAuth();

  switch (state.status) {
    case "loading":
      return <Splash description="Loading…" />;
    case "config-error":
      return <Splash title="Supabase isn't set up yet" description={state.message} />;
    case "signed-out":
      return <LoginPage />;
    case "signed-in":
      return <>{children}</>;
  }
}
