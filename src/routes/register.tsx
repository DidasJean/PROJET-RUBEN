import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Droplets,
  EyeOff,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerClientUser } from "@/lib/api/auth.functions";
import { useAuth } from "@/lib/auth-context";
import loginTruckHero from "@/assets/login-truck-hero.png";

export const Route = createFileRoute("/register")({
  component: RegisterPage,
});

function RegisterPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    const redirect =
      user.role === "admin" ? "/admin" : user.role === "driver" ? "/driver" : "/client";
    return <Navigate to={redirect} />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await registerClientUser({ data: form });
      toast.success("Compte client cree.");
      window.location.assign("/client");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inscription impossible.");
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[36rem_1fr]">
      <aside className="relative flex min-h-screen flex-col justify-between overflow-hidden border-r border-border bg-sidebar px-6 py-8 shadow-2xl shadow-black/30 sm:px-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_100%,rgba(37,99,235,0.24),transparent_28%),linear-gradient(180deg,rgba(15,23,42,0.35),transparent)]" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-40 w-40 bg-[radial-gradient(circle,rgba(37,99,235,0.45)_1px,transparent_1px)] bg-[length:18px_18px] opacity-35" />

        <div className="relative z-10">
          <Link
            to="/login"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour connexion
          </Link>

          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-[1.6rem] bg-primary/15 text-primary shadow-2xl shadow-primary/20 ring-1 ring-primary/25">
              <Droplets className="h-12 w-12" />
            </div>
            <div>
              <h1 className="text-4xl font-bold leading-tight font-[family-name:var(--font-heading)]">
                Ruben&apos;s <span className="text-primary">SARL</span>
              </h1>
              <p className="mt-1 max-w-xs text-lg leading-7 text-foreground/90">
                Creation de compte client
              </p>
            </div>
          </div>

          <div className="mt-12">
            <h2 className="text-3xl font-bold font-[family-name:var(--font-heading)]">
              Inscription client
            </h2>
            <p className="mt-3 text-lg text-muted-foreground">
              Creez votre espace pour demander une vidange.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <IconInput
              icon={<UserRound className="h-5 w-5" />}
              placeholder="Nom complet"
              value={form.name}
              onChange={(value) => setForm({ ...form, name: value })}
            />
            <IconInput
              icon={<Mail className="h-5 w-5" />}
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(value) => setForm({ ...form, email: value })}
            />
            <IconInput
              icon={<Phone className="h-5 w-5" />}
              placeholder="Telephone"
              value={form.phone}
              onChange={(value) => setForm({ ...form, phone: value })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <IconInput
                icon={<MapPin className="h-5 w-5" />}
                placeholder="Adresse"
                value={form.address}
                onChange={(value) => setForm({ ...form, address: value })}
              />
              <IconInput
                icon={<MapPin className="h-5 w-5" />}
                placeholder="Ville"
                value={form.city}
                onChange={(value) => setForm({ ...form, city: value })}
              />
            </div>
            <div className="relative">
              <LockKeyhole className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/85" />
              <Input
                type="password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                placeholder="Mot de passe"
                className="h-14 rounded-xl border-slate-600/70 bg-background/35 pl-16 pr-14 text-base shadow-none"
                required
              />
              <EyeOff className="absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            </div>

            {error && <p className="text-sm font-medium text-danger">{error}</p>}

            <Button type="submit" className="h-14 w-full text-base" disabled={submitting}>
              <ArrowRight className="h-5 w-5" />
              {submitting ? "Creation..." : "Creer mon compte"}
            </Button>
          </form>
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

function IconInput({
  icon,
  type = "text",
  placeholder,
  value,
  onChange,
}: {
  icon: React.ReactNode;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <span className="absolute left-5 top-1/2 -translate-y-1/2 text-foreground/85">{icon}</span>
      <Input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-14 rounded-xl border-slate-600/70 bg-background/35 pl-16 text-base shadow-none"
        required
      />
    </div>
  );
}
