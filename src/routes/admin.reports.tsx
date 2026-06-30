import { createFileRoute } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { DollarSign, Users, Truck, CalendarDays } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAdminDashboard, getAllAppointments } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/admin/reports")({
  component: AdminReports,
});

function AdminReports() {
  const { data: dashboard } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => getAdminDashboard(),
  });
  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", "admin"],
    queryFn: () => getAllAppointments(),
  });
  const statusData = [
    {
      name: "Terminés",
      value: appointments.filter((a) => a.status === "completed").length,
      color: "#10b981",
    },
    {
      name: "En attente",
      value: appointments.filter((a) => a.status === "pending").length,
      color: "#f59e0b",
    },
    {
      name: "Annulés",
      value: appointments.filter((a) => a.status === "cancelled").length,
      color: "#ef4444",
    },
    {
      name: "En cours",
      value: appointments.filter((a) => ["in_progress", "en_route", "arrived"].includes(a.status))
        .length,
      color: "#3b82f6",
    },
  ];
  const revenueData =
    dashboard?.monthlyInterventions.map((item) => ({
      name: item.name,
      revenue: item.interventions,
    })) ?? [];

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Rapports et statistiques
          </h1>
          <p className="text-muted-foreground">Analyse de l'activité</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard title="Clients" value={dashboard?.totalClients ?? 0} icon={Users} />
          <StatCard title="Chauffeurs" value={dashboard?.totalDrivers ?? 0} icon={Truck} />
          <StatCard title="Rendez-vous" value={appointments.length} icon={CalendarDays} />
          <StatCard title="Revenus" value={`$${dashboard?.totalRevenue ?? 0}`} icon={DollarSign} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Revenus mensuels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Répartition des statuts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: "8px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AuthGuard>
  );
}
