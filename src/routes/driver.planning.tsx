import { createFileRoute } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { CalendarDays } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAllAppointments } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/driver/planning")({
  component: DriverPlanning,
});

function DriverPlanning() {
  const { data: myApps = [] } = useQuery({
    queryKey: ["appointments", "driver"],
    queryFn: () => getAllAppointments(),
  });

  return (
    <AuthGuard allowedRole="driver">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Planning du jour
          </h1>
          <p className="text-muted-foreground">Vos interventions programmées</p>
        </div>
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            <CardTitle>{new Date().toLocaleDateString()}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {myApps.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune intervention.</p>
              ) : (
                myApps.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                        {a.time.split(":")[0]}h
                      </div>
                      <div>
                        <p className="font-medium">{a.service}</p>
                        <p className="text-sm text-muted-foreground">{a.clientName}</p>
                        <p className="text-xs text-muted-foreground">{a.clientAddress}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={a.status} />
                      <Link to={`/driver/interventions/${a.id}`}>
                        <Button size="sm" variant="outline">
                          Détails
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AuthGuard>
  );
}
