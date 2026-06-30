import { useState } from "react";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowRight, Droplets, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import loginTruckHero from "@/assets/login-truck-hero.png";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");

  if (user) {
    const redirect =
      user.role === "admin" ? "/admin" : user.role === "driver" ? "/driver" : "/client";
    return <Navigate to={redirect} />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    login(email, password).catch((err) => {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
    });
  };

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[36rem_1fr]">
      <aside className="relative flex min-h-screen flex-col justify-between overflow-hidden border-r border-border bg-sidebar px-6 py-8 shadow-2xl shadow-black/30 sm:px-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_100%,rgba(37,99,235,0.24),transparent_28%),linear-gradient(180deg,rgba(15,23,42,0.35),transparent)]" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-40 w-40 bg-[radial-gradient(circle,rgba(37,99,235,0.45)_1px,transparent_1px)] bg-[length:18px_18px] opacity-35" />

        <div className="relative z-10">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-[1.6rem] bg-primary/15 text-primary shadow-2xl shadow-primary/20 ring-1 ring-primary/25">
              <Droplets className="h-12 w-12" />
            </div>
            <div>
              <h1 className="text-4xl font-bold leading-tight font-[family-name:var(--font-heading)]">
                Ruben&apos;s <span className="text-primary">SARL</span>
              </h1>
              <p className="mt-1 max-w-xs text-lg leading-7 text-foreground/90">
                Gestion intelligente des rendez-vous de vidange
              </p>
            </div>
          </div>

          <div className="mt-20">
            <h2 className="text-3xl font-bold font-[family-name:var(--font-heading)]">
              Bienvenue !
            </h2>
            <p className="mt-3 text-lg text-muted-foreground">Connectez-vous a votre espace</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-10 space-y-5">
            <div className="relative">
              <Mail className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/85" />
              <Input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="Email"
                className="h-16 rounded-xl border-slate-600/70 bg-background/35 pl-16 text-base shadow-none"
                required
              />
            </div>

            <div className="relative">
              <LockKeyhole className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/85" />
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                placeholder="Mot de passe"
                className="h-16 rounded-xl border-slate-600/70 bg-background/35 pl-16 pr-14 text-base shadow-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {showPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-5 w-5 rounded border border-primary bg-transparent accent-primary"
                />
                Se souvenir de moi
              </label>
              <a
                href="/forgot-password"
                className="text-sm font-medium text-primary hover:text-blue-300"
              >
                Mot de passe oublie ?
              </a>
            </div>

            {error && <p className="text-sm font-medium text-danger">{error}</p>}

            <Button type="submit" className="h-16 w-full text-base">
              <ArrowRight className="h-5 w-5" />
              Se connecter
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Pas encore client ?{" "}
            <Link to="/register" className="font-medium text-primary hover:text-blue-300">
              Creer un compte
            </Link>
          </p>
        </div>

        <p className="relative z-10 text-center text-sm text-muted-foreground">
          © 2025 Ruben&apos;s SARL. Tous droits reserves.
        </p>
      </aside>

      <main className="relative hidden min-h-screen overflow-hidden lg:block">
        <img src={loginTruckHero} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-background/32 backdrop-blur-[0.5px]" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/20 via-background/5 to-background/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/35 via-transparent to-background/15" />
      </main>
    </div>
  );
}
