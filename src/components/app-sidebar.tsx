import { Link, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  History,
  CreditCard,
  Bell,
  UserCircle,
  Users,
  Truck,
  LocateFixed,
  BarChart3,
  Settings,
  LogOut,
  Droplets,
} from "lucide-react";

const clientNav = [
  { title: "Tableau de bord", url: "/client", icon: LayoutDashboard },
  { title: "Prendre RDV", url: "/client/book", icon: CalendarDays },
  { title: "Mes rendez-vous", url: "/client/appointments", icon: ClipboardList },
  { title: "Historique", url: "/client/history", icon: History },
  { title: "Paiements", url: "/client/payments", icon: CreditCard },
  { title: "Notifications", url: "/client/notifications", icon: Bell },
  { title: "Profil", url: "/client/profile", icon: UserCircle },
];

const driverNav = [
  { title: "Tableau de bord", url: "/driver", icon: LayoutDashboard },
  { title: "Planning du jour", url: "/driver/planning", icon: CalendarDays },
  { title: "Interventions", url: "/driver/interventions", icon: ClipboardList },
  { title: "Historique", url: "/driver/history", icon: History },
  { title: "Notifications", url: "/driver/notifications", icon: Bell },
  { title: "Profil", url: "/driver/profile", icon: UserCircle },
];

const adminNav = [
  { title: "Tableau de bord", url: "/admin", icon: LayoutDashboard },
  { title: "Clients", url: "/admin/clients", icon: Users },
  { title: "Chauffeurs", url: "/admin/drivers", icon: Truck },
  { title: "Camions", url: "/admin/trucks", icon: Truck },
  { title: "Suivi chauffeur", url: "/admin/tracking", icon: LocateFixed },
  { title: "Rendez-vous", url: "/admin/appointments", icon: CalendarDays },
  { title: "Interventions", url: "/admin/interventions", icon: ClipboardList },
  { title: "Paiements", url: "/admin/payments", icon: CreditCard },
  { title: "Rapports", url: "/admin/reports", icon: BarChart3 },
  { title: "Notifications", url: "/admin/notifications", icon: Bell },
  { title: "Paramètres", url: "/admin/settings", icon: Settings },
];

export function AppSidebar() {
  const { user, logout } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!user) return null;

  const items = user.role === "admin" ? adminNav : user.role === "driver" ? driverNav : clientNav;
  const roleLabel =
    user.role === "admin" ? "Administrateur" : user.role === "driver" ? "Chauffeur" : "Client";

  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-2xl shadow-black/30 md:flex">
      <SidebarContent
        items={items}
        pathname={pathname}
        roleLabel={roleLabel}
        userName={user.name}
        logout={logout}
      />
    </aside>
  );
}

export function MobileAppSidebar({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user, logout } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!user) return null;

  const items = user.role === "admin" ? adminNav : user.role === "driver" ? driverNav : clientNav;
  const roleLabel =
    user.role === "admin" ? "Administrateur" : user.role === "driver" ? "Chauffeur" : "Client";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-80 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground sm:max-w-80"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Menu principal</SheetTitle>
          <SheetDescription>Navigation de l'espace {roleLabel.toLowerCase()}</SheetDescription>
        </SheetHeader>
        <SidebarContent
          items={items}
          pathname={pathname}
          roleLabel={roleLabel}
          userName={user.name}
          logout={logout}
          onNavigate={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  );
}

function SidebarContent({
  items,
  pathname,
  roleLabel,
  userName,
  logout,
  onNavigate,
}: {
  items: typeof adminNav;
  pathname: string;
  roleLabel: string;
  userName: string;
  logout: () => void;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="flex h-20 items-center gap-3 border-b border-sidebar-border px-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
          <Droplets className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <span className="block truncate text-lg font-bold font-[family-name:var(--font-heading)]">
            Ruben&apos;s SARL
          </span>
          <span className="text-xs font-medium text-sidebar-foreground/55">
            Operations dashboard
          </span>
        </div>
      </div>

      <nav className="flex-1 overflow-auto px-3 py-5">
        <p className="mb-3 px-3 text-xs font-semibold uppercase text-sidebar-foreground/45">
          Navigation
        </p>
        <ul className="space-y-1.5">
          {items.map((item) => {
            const active = isNavItemActive(pathname, item.url);
            return (
              <li key={item.title}>
                <Link
                  to={item.url}
                  onClick={onNavigate}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-primary/20"
                      : "text-sidebar-foreground/68 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/55",
                    )}
                  />
                  {item.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3 rounded-xl border border-sidebar-border bg-sidebar-accent/70 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-primary">
              <UserCircle className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{userName}</p>
              <p className="text-xs text-sidebar-foreground/55">{roleLabel}</p>
            </div>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <LogOut className="h-4 w-4" />
          Déconnexion
        </button>
      </div>
    </>
  );
}

function isNavItemActive(pathname: string, itemUrl: string) {
  const dashboardRoutes = ["/admin", "/client", "/driver"];
  if (dashboardRoutes.includes(itemUrl)) return pathname === itemUrl || pathname === `${itemUrl}/`;
  return pathname === itemUrl || pathname.startsWith(`${itemUrl}/`);
}
