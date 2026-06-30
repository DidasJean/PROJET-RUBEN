import { createFileRoute } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { StatCard } from "@/components/stat-card";
import { SimulatedMap } from "@/components/simulated-map";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CalendarDays, ClipboardList, CreditCard, Droplets, MapPin } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Link } from "@tanstack/react-router";
import { StatusBadge } from "@/components/status-badge";
import { useQuery } from "@tanstack/react-query";
import { getClientDashboard } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/client/")({
  component: ClientDashboard,
});

function ClientDashboard() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["client-dashboard"],
    queryFn: () => getClientDashboard(),
  });
  const upcoming = data?.upcoming ?? [];
  const completed = data?.completed ?? [];
  const totalPaid = data?.totalPaid ?? 0;

  return (
    <AuthGuard allowedRole="client">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Bonjour, {user?.name}
          </h1>
          <p className="text-muted-foreground">Voici un aperçu de vos rendez-vous</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Rendez-vous à venir" value={upcoming.length} icon={CalendarDays} />
          <StatCard title="Interventions terminées" value={completed.length} icon={ClipboardList} />
          <StatCard title="Total payé" value={`$${totalPaid}`} icon={CreditCard} />
          <StatCard title="Prochain RDV" value={upcoming[0]?.date ?? "—"} icon={Droplets} />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Mes prochains rendez-vous</CardTitle>
              <Link to="/client/appointments">
                <Button variant="outline" size="sm">
                  Voir tout
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun rendez-vous à venir.</p>
              ) : (
                <div className="space-y-3">
                  {upcoming.slice(0, 4).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="font-medium">{a.service}</p>
                        <p className="text-sm text-muted-foreground">
                          {a.date} à {a.time}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Localisation</CardTitle>
            </CardHeader>
            <CardContent>
              {upcoming[0] ? (
                <SimulatedMap
                  lat={upcoming[0].lat}
                  lng={upcoming[0].lng}
                  label={upcoming[0].clientAddress}
                  className="h-48"
                />
              ) : (
                <div className="flex h-48 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                  <MapPin className="mr-2 h-4 w-4" /> Aucune adresse
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <div className="flex justify-end">
          <Link to="/client/book">
            <Button>
              <Droplets className="mr-2 h-4 w-4" /> Prendre un rendez-vous
            </Button>
          </Link>
        </div>
      </div>
    </AuthGuard>
  );
}
