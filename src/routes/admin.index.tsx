import { createFileRoute } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Users, Truck, CalendarDays, DollarSign, ClipboardList } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAdminDashboard } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { data } = useQuery({ queryKey: ["admin-dashboard"], queryFn: () => getAdminDashboard() });
  const dashboard = data ?? {
    totalClients: 0,
    totalDrivers: 0,
    totalAppointments: 0,
    totalRevenue: 0,
    pending: 0,
    todayAppointments: [],
    pendingAppointments: [],
    monthlyInterventions: [],
  };

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Tableau de bord
          </h1>
          <p className="text-muted-foreground">Vue d'ensemble de l'activité</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Clients" value={dashboard.totalClients} icon={Users} />
          <StatCard title="Chauffeurs" value={dashboard.totalDrivers} icon={Truck} />
          <StatCard title="Rendez-vous" value={dashboard.totalAppointments} icon={CalendarDays} />
          <StatCard title="Revenus" value={`$${dashboard.totalRevenue}`} icon={DollarSign} />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Interventions mensuelles</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.monthlyInterventions}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: "8px",
                      }}
                      labelStyle={{ color: "var(--color-foreground)" }}
                    />
                    <Bar
                      dataKey="interventions"
                      fill="var(--color-primary)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Rendez-vous du jour</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {dashboard.todayAppointments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun rendez-vous aujourd'hui.</p>
                ) : (
                  dashboard.todayAppointments.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="font-medium text-sm">{a.service}</p>
                        <p className="text-xs text-muted-foreground">
                          {a.clientName} — {a.time}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary" />
            <CardTitle>Rendez-vous en attente ({dashboard.pending})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Client</th>
                    <th className="pb-2 text-left font-medium">Service</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Statut</th>
                    <th className="pb-2 text-left font-medium">Prix</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.pendingAppointments.map((a) => (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{a.clientName}</td>
                      <td className="py-3">{a.service}</td>
                      <td className="py-3">
                        {a.date} {a.time}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="py-3">${a.price}</td>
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
