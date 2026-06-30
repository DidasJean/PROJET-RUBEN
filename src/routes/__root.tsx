import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page introuvable</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Cette page n'existe pas ou a ete deplacee.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retour a l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Cette page ne s'est pas chargee
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Quelque chose a bloque le chargement. Essayez de rafraichir la page ou revenez a
          l'accueil.
        </p>
        {error?.message && (
          <p className="mt-3 rounded-xl border border-border bg-card px-3 py-2 text-left text-xs text-muted-foreground">
            Detail technique : {error.message}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Reessayer
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Retour a l'accueil
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "google", content: "notranslate" },
      { title: "Ruben's SARL — Gestion de vidange" },
      {
        name: "description",
        content:
          "Application professionnelle de gestion des rendez-vous de vidange pour Ruben's SARL.",
      },
      { name: "author", content: "Ruben's SARL" },
      { property: "og:title", content: "Ruben's SARL" },
      {
        property: "og:description",
        content: "Gestion professionnelle des rendez-vous de vidange.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=Manrope:wght@300;400;500;600;700;800&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" translate="no">
      <head>
        <HeadContent />
      </head>
      <body className="notranslate">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

import { AuthProvider } from "@/lib/auth-context";
import { AppSidebar, MobileAppSidebar } from "@/components/app-sidebar";
import { Toaster } from "@/components/ui/sonner";

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppShell />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function AppShell() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const showSidebar = user != null;

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {showSidebar && <AppSidebar />}
      {showSidebar && <MobileAppSidebar open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} />}
      <main className={cn("min-w-0 flex-1", showSidebar && "md:ml-72")}>
        {showSidebar && <TopBar onMenuClick={() => setMobileMenuOpen(true)} />}
        <div className={cn(showSidebar && "p-4 md:p-6 lg:p-8")}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

import { Bell, Menu, Search, UserCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user } = useAuth();
  const roleLabel =
    user?.role === "admin" ? "Administrateur" : user?.role === "driver" ? "Chauffeur" : "Client";
  const notificationsPath =
    user?.role === "admin"
      ? "/admin/notifications"
      : user?.role === "driver"
        ? "/driver/notifications"
        : "/client/notifications";

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-4 border-b border-border bg-background/88 px-4 shadow-lg shadow-black/10 backdrop-blur md:px-6 lg:px-8">
      <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenuClick}>
        <Menu className="h-5 w-5" />
      </Button>
      <div className="relative hidden md:block md:flex-1">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher un client, un rendez-vous..."
          className="h-11 w-full max-w-xl pl-10"
        />
      </div>
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground shadow-sm shadow-black/10 sm:flex">
          <span className="h-2 w-2 rounded-full bg-success shadow-[0_0_12px_rgba(16,185,129,0.75)]" />
          Service actif
        </div>
        <Button asChild variant="outline" size="icon" className="relative">
          <Link to={notificationsPath}>
            <Bell className="h-5 w-5" />
            <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-warning ring-2 ring-background" />
            <span className="sr-only">Notifications</span>
          </Link>
        </Button>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-2.5 py-2 shadow-sm shadow-black/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            <UserCircle className="h-4 w-4" />
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{roleLabel}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
