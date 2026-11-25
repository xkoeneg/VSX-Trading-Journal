import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { Session, SupabaseClient, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getSupabase } from "@/lib/supabase/client";

export type AuthState =
  | { status: "loading" }
  | { status: "config-error"; message: string }
  | { status: "signed-out" }
  | { status: "signed-in"; user: User };

interface AuthContextValue {
  state: AuthState;
  /** Resolves to an error message, or null when it worked. */
  signIn: (email: string, password: string) => Promise<string | null>;
  /** `confirmEmail` is true when Supabase wants the email confirmed before the first sign-in. */
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null; confirmEmail: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Who is signed in. Browser only: the server (and the first client render) always say "loading",
 * so the two match and nothing hydrates wrongly. Mounted above the data providers, which only
 * exist while someone is signed in.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [state, setState] = useState<AuthState>({ status: "loading" });
  const prevStatus = useRef<AuthState["status"]>(state.status);

  useEffect(() => {
    let supabase: SupabaseClient;
    try {
      supabase = getSupabase();
    } catch (error) {
      setState({
        status: "config-error",
        message: error instanceof Error ? error.message : "Supabase isn't configured.",
      });
      return;
    }

    // Token refreshes hand over a new session object: keep the state when it is the same person.
    const apply = (session: Session | null) =>
      setState((prev) => {
        if (session === null) {
          return prev.status === "signed-out" ? prev : { status: "signed-out" };
        }
        return prev.status === "signed-in" && prev.user.id === session.user.id
          ? prev
          : { status: "signed-in", user: session.user };
      });

    void supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => apply(session));
    return () => data.subscription.unsubscribe();
  }, []);

  // When someone goes from signed-in to signed-out (manual logout, expired session, logout in
  // another tab), reset the URL to the dashboard so the next login starts there instead of on
  // the page they left. Only the transition counts: a fresh load that is signed-out keeps its
  // URL, so deep links still work.
  useEffect(() => {
    if (prevStatus.current === "signed-in" && state.status === "signed-out") {
      void navigate({ to: "/", replace: true });
    }
    prevStatus.current = state.status;
  }, [state.status, navigate]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await getSupabase().auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await getSupabase().auth.signUp({ email, password });
    return { error: error ? error.message : null, confirmEmail: !error && data.session === null };
  }, []);

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut();
    queryClient.clear(); // nothing of this user's data stays in memory
  }, [queryClient]);

  const value = useMemo(
    () => ({ state, signIn, signUp, signOut }),
    [state, signIn, signUp, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** The signed-in user. Only for components under <AuthGate>, which renders them once someone is in. */
export function useUser(): User {
  const { state } = useAuth();
  if (state.status !== "signed-in") throw new Error("useUser needs a signed-in user");
  return state.user;
}
