import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import { Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAllAppointments } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/driver/interventions")({
  component: DriverInterventions,
});

function DriverInterventions() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const [search, setSearch] = useState("");
  const { data: myApps = [] } = useQuery({
    queryKey: ["appointments", "driver"],
    queryFn: () => getAllAppointments(),
  });
  const isDetailRoute = pathname !== "/driver/interventions";

  if (isDetailRoute) {
    return (
      <AuthGuard allowedRole="driver">
        <Outlet />
      </AuthGuard>
    );
  }

  const filtered = myApps.filter(
    (a) =>
      a.service.toLowerCase().includes(search.toLowerCase()) ||
      a.clientName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AuthGuard allowedRole="driver">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Interventions
          </h1>
          <p className="text-muted-foreground">Toutes vos interventions assignées</p>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Liste</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Service</th>
                    <th className="pb-2 text-left font-medium">Client</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Heure</th>
                    <th className="pb-2 text-left font-medium">Statut</th>
                    <th className="pb-2 text-left font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{a.service}</td>
                      <td className="py-3">{a.clientName}</td>
                      <td className="py-3">{a.date}</td>
                      <td className="py-3">{a.time}</td>
                      <td className="py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="py-3">
                        <Link
                          to="/driver/interventions/$id"
                          params={{ id: a.id }}
                          className="text-primary hover:underline"
                        >
                          Détails
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AuthGuard>
  );
}
