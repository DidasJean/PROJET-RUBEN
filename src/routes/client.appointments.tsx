import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import { Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAllAppointments } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/client/appointments")({
  component: ClientAppointments,
});

function ClientAppointments() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const [search, setSearch] = useState("");
  const { data: myApps = [] } = useQuery({
    queryKey: ["appointments", "client"],
    queryFn: () => getAllAppointments(),
  });
  const isDetailRoute = pathname !== "/client/appointments";

  if (isDetailRoute) {
    return (
      <AuthGuard allowedRole="client">
        <Outlet />
      </AuthGuard>
    );
  }

  const filtered = myApps.filter(
    (a) => a.service.toLowerCase().includes(search.toLowerCase()) || a.date.includes(search),
  );

  return (
    <AuthGuard allowedRole="client">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Mes rendez-vous
          </h1>
          <p className="text-muted-foreground">Gérez vos rendez-vous de vidange</p>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par service ou date..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Liste des rendez-vous</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Service</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Heure</th>
                    <th className="pb-2 text-left font-medium">Statut</th>
                    <th className="pb-2 text-left font-medium">Paiement</th>
                    <th className="pb-2 text-left font-medium">Prix</th>
                    <th className="pb-2 text-left font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{a.service}</td>
                      <td className="py-3">{a.date}</td>
                      <td className="py-3">{a.time}</td>
                      <td className="py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="py-3">
                        <StatusBadge status={a.paymentStatus} />
                      </td>
                      <td className="py-3">${a.price}</td>
                      <td className="py-3">
                        <Link
                          to="/client/appointments/$id"
                          params={{ id: a.id }}
                          className="text-primary hover:underline"
                        >
                          Détails
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-muted-foreground">
                        Aucun rendez-vous enregistré.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AuthGuard>
  );
}
