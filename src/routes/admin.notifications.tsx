import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  getAdminNotificationList,
  getUsersForRole,
  sendAdminNotification,
} from "@/lib/api/backend.functions";

type Audience = "all" | "clients" | "drivers" | "custom";

export const Route = createFileRoute("/admin/notifications")({
  component: AdminNotifications,
});

function AdminNotifications() {
  const [audience, setAudience] = useState<Audience>("clients");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", "admin"],
    queryFn: () => getAdminNotificationList(),
  });
  const { data: clients = [] } = useQuery({
    queryKey: ["users", "client"],
    queryFn: () => getUsersForRole({ data: { role: "client" } }),
  });
  const { data: drivers = [] } = useQuery({
    queryKey: ["users", "driver"],
    queryFn: () => getUsersForRole({ data: { role: "driver" } }),
  });
  const users = [...clients, ...drivers];

  const sendNotification = useMutation({
    mutationFn: () =>
      sendAdminNotification({
        data: {
          audience,
          userIds: audience === "custom" && selectedUserId ? [selectedUserId] : [],
          title,
          message,
        },
      }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["notifications", "admin"] });
      toast.success(`Notification envoyee a ${result.sent} destinataire(s).`);
      setTitle("");
      setMessage("");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Envoi impossible.");
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendNotification.mutate();
  };

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Notifications
          </h1>
          <p className="text-muted-foreground">Envoyer des messages aux clients et chauffeurs</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Nouvelle notification</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Destinataires</Label>
                  <Select
                    value={audience}
                    onValueChange={(value) => setAudience(value as Audience)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="clients">Tous les clients</SelectItem>
                      <SelectItem value="drivers">Tous les chauffeurs</SelectItem>
                      <SelectItem value="all">Clients et chauffeurs</SelectItem>
                      <SelectItem value="custom">Utilisateur precis</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {audience === "custom" && (
                  <div className="space-y-2">
                    <Label>Utilisateur</Label>
                    <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir un utilisateur" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.name} - {user.role === "driver" ? "chauffeur" : "client"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Titre</Label>
                <Input value={title} onChange={(event) => setTitle(event.target.value)} required />
              </div>

              <div className="space-y-2">
                <Label>Message</Label>
                <Textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="min-h-28"
                  required
                />
              </div>

              <Button type="submit" disabled={sendNotification.isPending}>
                <Send className="h-4 w-4" />
                {sendNotification.isPending ? "Envoi..." : "Envoyer"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Historique des notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {notifications.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune notification envoyee.</p>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`flex items-start gap-3 rounded-lg border p-3 ${
                      notification.read ? "bg-background" : "bg-primary/5"
                    }`}
                  >
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{notification.title}</p>
                      <p className="text-xs text-muted-foreground">{notification.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Pour {notification.userName} ({notification.userRole}) -{" "}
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
