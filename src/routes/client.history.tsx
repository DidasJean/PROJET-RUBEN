import { createFileRoute } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { useQuery } from "@tanstack/react-query";
import { getAllAppointments } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/client/history")({
  component: ClientHistory,
});

function ClientHistory() {
  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", "client"],
    queryFn: () => getAllAppointments(),
  });
  const history = appointments.filter((a) => a.status === "completed" || a.status === "cancelled");

  return (
    <AuthGuard allowedRole="client">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Historique</h1>
          <p className="text-muted-foreground">Vos interventions passées</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Interventions terminées / annulées</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Service</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Chauffeur</th>
                    <th className="pb-2 text-left font-medium">Statut</th>
                    <th className="pb-2 text-left font-medium">Prix</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((a) => (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{a.service}</td>
                      <td className="py-3">{a.date}</td>
                      <td className="py-3">{a.driverName ?? "—"}</td>
                      <td className="py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="py-3">${a.price}</td>
                    </tr>
                  ))}
                  {history.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-muted-foreground">
                        Aucun historique disponible.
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
