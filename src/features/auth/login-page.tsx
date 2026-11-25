import { useState, type FormEvent } from "react";
import { Cloud, Eye, EyeOff, LoaderCircle, ShieldCheck, Users } from "lucide-react";
import { BrandMark } from "@/components/common/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { siteConfig } from "@/config/site";
import { LoginBackdrop } from "@/features/auth/login-backdrop";
import { useForceDark } from "@/features/auth/use-force-dark";
import { ViewerAccess } from "@/features/viewer/viewer-access";
import { useAuth } from "@/providers/auth-provider";

type Mode = "signin" | "signup";

/** Google's "G" must keep Google's own colours (the one place a brand logo is not themed). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-[18px]">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.27-2.09 3.57-5.17 3.57-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.27a12 12 0 0 0 0 10.76l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.87 8.87 4.76 12 4.76Z"
      />
    </svg>
  );
}

/** Email + password sign in / sign up. Shown by <AuthGate> in place of the app while signed out. */
export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // True while the viewer preview covers this screen: it is hidden, so its animated background stops.
  const [viewing, setViewing] = useState(false);
  // The login screen is always dark, even when the journal's saved theme is light.
  useForceDark(!viewing);

  const signingIn = mode === "signin";

  function changeMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  /** Google sign-in and password reset are drawn but not connected yet. */
  function comingSoon(feature: string) {
    setError(null);
    setNotice(`${feature} is coming soon.`);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (signingIn) {
        // On success the auth state changes and <AuthGate> swaps this screen for the app.
        setError(await signIn(email, password));
      } else {
        const result = await signUp(email, password);
        setError(result.error);
        if (result.confirmEmail) {
          setNotice("Almost there: open the confirmation email we just sent, then sign in.");
        }
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`app-backdrop relative isolate min-h-dvh place-items-center overflow-hidden p-4 ${viewing ? "hidden" : "grid"}`}
    >
      <LoginBackdrop />
      <div className="glass w-full max-w-sm overflow-hidden">
        <div
          aria-hidden
          className="h-px bg-linear-to-r from-transparent via-foreground/15 to-transparent"
        />
        <div className="grid gap-5 p-6 sm:p-7">
          <header className="grid justify-items-center gap-3 text-center">
            <BrandMark size="md" className="shadow-none!" />
            <div className="grid gap-1">
              <p className="font-mono text-[11px] font-semibold tracking-[0.3em] text-muted-foreground uppercase">
                {siteConfig.shortName}
              </p>
              <h1 className="text-xl font-semibold tracking-tight">
                {signingIn ? "Sign in" : "Create your account"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {signingIn
                  ? "Enter your account details to open your journal."
                  : "A few details and your journal is ready."}
              </p>
            </div>
          </header>

          <Button
            type="button"
            variant="outline"
            className="h-10 w-full gap-2.5"
            disabled={busy}
            onClick={() => comingSoon("Google sign-in")}
          >
            <GoogleMark />
            Continue with Google
          </Button>

          <div
            role="separator"
            className="flex items-center gap-3 text-[11px] tracking-wider text-muted-foreground uppercase"
          >
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="h-10"
                required
              />
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="auth-password">Password</Label>
                {signingIn && (
                  <button
                    type="button"
                    onClick={() => comingSoon("Password reset")}
                    className="rounded text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={signingIn ? "current-password" : "new-password"}
                  minLength={signingIn ? undefined : 6}
                  className="h-10 pr-10 [&::-ms-clear]:hidden [&::-ms-reveal]:hidden"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 grid w-10 cursor-pointer place-items-center rounded-r-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {!signingIn && (
                <p className="text-xs text-muted-foreground">At least 6 characters.</p>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-loss/30 bg-loss/10 px-3 py-2 text-sm text-loss"
              >
                {error}
              </p>
            )}
            {notice && (
              <p
                role="status"
                className="rounded-lg border bg-muted/30 px-3 py-2 text-sm text-muted-foreground"
              >
                {notice}
              </p>
            )}

            <Button
              type="submit"
              className="h-10 w-full transition-shadow duration-200 enabled:hover:glow-profit"
              disabled={busy}
            >
              {busy ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" />
                  Please wait…
                </>
              ) : signingIn ? (
                "Sign in"
              ) : (
                "Create account"
              )}
            </Button>
          </form>

          <div className="grid justify-items-center gap-2 text-sm text-muted-foreground">
            <p>
              {signingIn ? "Don’t have an account? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => changeMode(signingIn ? "signup" : "signin")}
                className="cursor-pointer rounded font-medium text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {signingIn ? "Sign up" : "Sign in"}
              </button>
            </p>
            {signingIn && <ViewerAccess onViewing={setViewing} />}
          </div>

          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 border-t pt-4 text-[10px] tracking-wider text-muted-foreground uppercase">
            <li className="flex items-center gap-1.5">
              <Cloud className="size-3.5" /> Cloud synced
            </li>
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" /> Encrypted
            </li>
            <li className="flex items-center gap-1.5">
              <Users className="size-3.5" /> Multi-account
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
