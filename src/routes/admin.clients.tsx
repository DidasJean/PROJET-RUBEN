import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History, KeyRound, Mail, MapPin, Phone, Search, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteAdminUser,
  getAdminClientHistory,
  getUsersForRole,
  resetAdminUserPassword,
  updateAdminUser,
} from "@/lib/api/backend.functions";
import type { User } from "@/lib/types";

export const Route = createFileRoute("/admin/clients")({
  component: AdminClients,
});

function AdminClients() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<User | null>(null);
  const [historyClient, setHistoryClient] = useState<User | null>(null);
  const [resetClient, setResetClient] = useState<User | null>(null);
  const [form, setForm] = useState(() => getEmptyForm());
  const [newPassword, setNewPassword] = useState("");
  const queryClient = useQueryClient();

  const { data: clients = [] } = useQuery({
    queryKey: ["users", "client"],
    queryFn: () => getUsersForRole({ data: { role: "client" } }),
  });
  const { data: clientHistory } = useQuery({
    queryKey: ["client-history", historyClient?.id],
    queryFn: () =>
      historyClient ? getAdminClientHistory({ data: { clientId: historyClient.id } }) : null,
  });

  const saveClient = useMutation({
    mutationFn: () => {
      if (!editingClient) throw new Error("Client introuvable.");
      return updateAdminUser({
        data: {
          id: editingClient.id,
          role: "client",
          ...form,
        },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users", "client"] });
      toast.success("Client modifie.");
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    },
  });

  const resetPassword = useMutation({
    mutationFn: () => {
      if (!resetClient) throw new Error("Client introuvable.");
      return resetAdminUserPassword({
        data: {
          id: resetClient.id,
          password: newPassword,
        },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users", "client"] });
      toast.success("Mot de passe client reinitialise.");
      setResetDialogOpen(false);
      setNewPassword("");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Reinitialisation impossible.");
    },
  });

  const deleteClient = useMutation({
    mutationFn: (client: User) => deleteAdminUser({ data: { id: client.id, role: "client" } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users", "client"] });
      await queryClient.invalidateQueries({ queryKey: ["appointments", "admin"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success("Client supprime.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Suppression impossible.");
    },
  });

  const filtered = clients.filter(
    (client) =>
      client.name.toLowerCase().includes(search.toLowerCase()) ||
      client.email.toLowerCase().includes(search.toLowerCase()),
  );

  const openEditDialog = (client: User) => {
    setEditingClient(client);
    setForm({
      name: client.name,
      email: client.email,
      phone: client.phone,
      address: client.address ?? "",
      city: client.city ?? "",
    });
    setDialogOpen(true);
  };

  const openHistoryDialog = (client: User) => {
    setHistoryClient(client);
    setHistoryOpen(true);
  };

  const openResetDialog = (client: User) => {
    setResetClient(client);
    setNewPassword("");
    setResetDialogOpen(true);
  };

  const handleDeleteClient = (client: User) => {
    const confirmed = window.confirm(
      `Supprimer le client ${client.name} ? Ses rendez-vous, paiements et notifications seront aussi supprimes.`,
    );
    if (confirmed) deleteClient.mutate(client);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveClient.mutate();
  };

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div>
          <div>
            <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
              Gestion des clients
            </h1>
            <p className="text-muted-foreground">{clients.length} clients enregistres</p>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un client..."
            className="pl-9"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-muted-foreground">
                    <th className="px-4 py-3 text-left font-medium">Nom</th>
                    <th className="px-4 py-3 text-left font-medium">Email</th>
                    <th className="px-4 py-3 text-left font-medium">Telephone</th>
                    <th className="px-4 py-3 text-left font-medium">Ville</th>
                    <th className="px-4 py-3 text-left font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((client) => (
                    <tr key={client.id} className="border-b last:border-0">
                      <td className="px-4 py-3 font-medium">{client.name}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Mail className="h-3 w-3 text-muted-foreground" />
                          {client.email}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-muted-foreground" />
                          {client.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          {client.city}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEditDialog(client)}>
                            Editer
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openHistoryDialog(client)}
                            title="Historique"
                          >
                            <History className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openResetDialog(client)}
                            title="Reinitialiser le mot de passe"
                          >
                            <KeyRound className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-danger"
                            disabled={deleteClient.isPending}
                            onClick={() => handleDeleteClient(client)}
                            title="Supprimer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                        Aucun client enregistre.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="border-border bg-card sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Modifier le client</DialogTitle>
              <DialogDescription>
                Le client cree lui-meme son compte. Ici, l'admin met seulement a jour ses
                informations.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Nom complet">
                  <Input
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    required
                  />
                </FormField>
                <FormField label="Email">
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                    required
                  />
                </FormField>
                <FormField label="Telephone">
                  <Input
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    required
                  />
                </FormField>
                <FormField label="Ville">
                  <Input
                    value={form.city}
                    onChange={(event) => setForm({ ...form, city: event.target.value })}
                    required
                  />
                </FormField>
                <FormField label="Adresse">
                  <Input
                    value={form.address}
                    onChange={(event) => setForm({ ...form, address: event.target.value })}
                    required
                  />
                </FormField>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={saveClient.isPending}>
                  {saveClient.isPending ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogContent className="border-border bg-card sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>Historique client</DialogTitle>
              <DialogDescription>
                Rendez-vous, interventions et paiements de {historyClient?.name}.
              </DialogDescription>
            </DialogHeader>

            {!clientHistory ? (
              <p className="text-sm text-muted-foreground">Chargement de l'historique...</p>
            ) : (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-4">
                  <HistoryStat title="Rendez-vous" value={clientHistory.totalAppointments} />
                  <HistoryStat title="Termines" value={clientHistory.completed} />
                  <HistoryStat title="Total paye" value={`$${clientHistory.totalPaid}`} />
                  <HistoryStat title="Impayes" value={clientHistory.unpaid} />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="pb-2 text-left font-medium">Service</th>
                        <th className="pb-2 text-left font-medium">Date</th>
                        <th className="pb-2 text-left font-medium">Chauffeur</th>
                        <th className="pb-2 text-left font-medium">Statut</th>
                        <th className="pb-2 text-left font-medium">Paiement</th>
                        <th className="pb-2 text-left font-medium">Prix</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clientHistory.appointments.map((appointment) => (
                        <tr key={appointment.id} className="border-b last:border-0">
                          <td className="py-3">{appointment.service}</td>
                          <td className="py-3">
                            {appointment.date} {appointment.time}
                          </td>
                          <td className="py-3">{appointment.driverName ?? "Non assigne"}</td>
                          <td className="py-3">
                            <StatusBadge status={appointment.status} />
                          </td>
                          <td className="py-3">
                            <StatusBadge status={appointment.paymentStatus} />
                          </td>
                          <td className="py-3">${appointment.price}</td>
                        </tr>
                      ))}
                      {clientHistory.appointments.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-muted-foreground">
                            Aucun rendez-vous pour ce client.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
          <DialogContent className="border-border bg-card sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Reinitialiser le mot de passe</DialogTitle>
              <DialogDescription>
                Definissez un nouveau mot de passe pour {resetClient?.name ?? "ce client"}.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                resetPassword.mutate();
              }}
              className="space-y-5"
            >
              <FormField label="Nouveau mot de passe">
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
              </FormField>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setResetDialogOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={resetPassword.isPending}>
                  {resetPassword.isPending ? "Reinitialisation..." : "Reinitialiser"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
}

function HistoryStat({ title, value }: { title: string; value: string | number }) {
  return (
    <div className="rounded-xl border bg-background/40 p-4">
      <p className="text-xs text-muted-foreground">{title}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}

function getEmptyForm() {
  return {
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
  };
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
