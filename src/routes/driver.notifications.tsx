import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Bell } from "lucide-react";

import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMyNotifications } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/driver/notifications")({
  component: DriverNotifications,
});

function DriverNotifications() {
  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", "driver"],
    queryFn: () => getMyNotifications(),
  });

  return (
    <AuthGuard allowedRole="driver">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Notifications
          </h1>
          <p className="text-muted-foreground">Vos alertes et affectations recentes</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Liste des notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {notifications.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune notification.</p>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`flex items-start gap-3 rounded-xl border border-border p-3 ${
                      notification.read ? "bg-background" : "bg-primary/5"
                    }`}
                  >
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-medium">{notification.title}</p>
                      <p className="text-xs text-muted-foreground">{notification.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(notification.createdAt).toLocaleString()}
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
