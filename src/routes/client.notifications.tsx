import { createFileRoute } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getMyNotifications } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/client/notifications")({
  component: ClientNotifications,
});

function ClientNotifications() {
  const { data: notifs = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => getMyNotifications(),
  });

  return (
    <AuthGuard allowedRole="client">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Notifications
          </h1>
          <p className="text-muted-foreground">Vos dernières alertes</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Liste des notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {notifs.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune notification.</p>
              ) : (
                notifs.map((n) => (
                  <div
                    key={n.id}
                    className={`flex items-start gap-3 rounded-lg border p-3 ${n.read ? "bg-background" : "bg-primary/5"}`}
                  >
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-muted-foreground">{n.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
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
