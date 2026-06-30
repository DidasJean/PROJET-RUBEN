import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Mail, MapPin, Phone, Plus, Power, Search, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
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
  createAdminUser,
  deleteAdminUser,
  getUsersForRole,
  resetAdminUserPassword,
  setAdminDriverActive,
  updateAdminUser,
} from "@/lib/api/backend.functions";
import type { User } from "@/lib/types";

export const Route = createFileRoute("/admin/drivers")({
  component: AdminDrivers,
});

function AdminDrivers() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<User | null>(null);
  const [resetDriver, setResetDriver] = useState<User | null>(null);
  const [form, setForm] = useState(() => getEmptyForm());
  const [newPassword, setNewPassword] = useState("");
  const queryClient = useQueryClient();

  const { data: drivers = [] } = useQuery({
    queryKey: ["users", "driver"],
    queryFn: () => getUsersForRole({ data: { role: "driver" } }),
  });

  const saveDriver = useMutation({
    mutationFn: () => {
      if (editingDriver) {
        return updateAdminUser({
          data: {
            id: editingDriver.id,
            role: "driver",
            ...form,
            password: form.password.trim() || undefined,
          },
        });
      }

      return createAdminUser({
        data: {
          role: "driver",
          ...form,
        },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users", "driver"] });
      toast.success(editingDriver ? "Chauffeur modifie." : "Chauffeur cree.");
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    },
  });

  const toggleDriver = useMutation({
    mutationFn: (driver: User) =>
      setAdminDriverActive({
        data: {
          id: driver.id,
          active: driver.active === false,
        },
      }),
    onSuccess: async (driver) => {
      await queryClient.invalidateQueries({ queryKey: ["users", "driver"] });
      toast.success(driver?.active ? "Chauffeur reactive." : "Chauffeur desactive.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Action impossible.");
    },
  });

  const resetPassword = useMutation({
    mutationFn: () => {
      if (!resetDriver) throw new Error("Chauffeur introuvable.");
      return resetAdminUserPassword({
        data: {
          id: resetDriver.id,
          password: newPassword,
        },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users", "driver"] });
      toast.success("Mot de passe reinitialise.");
      setResetDialogOpen(false);
      setNewPassword("");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Reinitialisation impossible.");
    },
  });

  const deleteDriver = useMutation({
    mutationFn: (driver: User) => deleteAdminUser({ data: { id: driver.id, role: "driver" } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users", "driver"] });
      await queryClient.invalidateQueries({ queryKey: ["appointments", "admin"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success("Chauffeur supprime.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Suppression impossible.");
    },
  });

  const filtered = drivers.filter(
    (driver) =>
      driver.name.toLowerCase().includes(search.toLowerCase()) ||
      driver.email.toLowerCase().includes(search.toLowerCase()),
  );
  const activeCount = drivers.filter((driver) => driver.active !== false).length;

  const openCreateDialog = () => {
    setEditingDriver(null);
    setForm(getEmptyForm());
    setDialogOpen(true);
  };

  const openEditDialog = (driver: User) => {
    setEditingDriver(driver);
    setForm({
      name: driver.name,
      email: driver.email,
      phone: driver.phone,
      address: driver.address ?? "",
      city: driver.city ?? "",
      password: "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveDriver.mutate();
  };

  const openResetDialog = (driver: User) => {
    setResetDriver(driver);
    setNewPassword("");
    setResetDialogOpen(true);
  };

  const handleDeleteDriver = (driver: User) => {
    const confirmed = window.confirm(
      `Supprimer le chauffeur ${driver.name} ? Ses interventions seront desassignees.`,
    );
    if (confirmed) deleteDriver.mutate(driver);
  };

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
              Gestion des chauffeurs
            </h1>
            <p className="text-muted-foreground">
              {activeCount} actifs sur {drivers.length} chauffeurs
            </p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" /> Nouveau chauffeur
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un chauffeur..."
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
                    <th className="px-4 py-3 text-left font-medium">Adresse</th>
                    <th className="px-4 py-3 text-left font-medium">Statut</th>
                    <th className="px-4 py-3 text-left font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((driver) => (
                    <tr key={driver.id} className="border-b last:border-0">
                      <td className="px-4 py-3 font-medium">{driver.name}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Mail className="h-3 w-3 text-muted-foreground" />
                          {driver.email}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-muted-foreground" />
                          {driver.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          {driver.address}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            driver.active === false
                              ? "rounded-full bg-danger/15 px-2 py-1 text-xs font-medium text-danger"
                              : "rounded-full bg-success/15 px-2 py-1 text-xs font-medium text-success"
                          }
                        >
                          {driver.active === false ? "Inactif" : "Actif"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEditDialog(driver)}>
                            Editer
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openResetDialog(driver)}
                            title="Reinitialiser le mot de passe"
                          >
                            <KeyRound className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className={driver.active === false ? "text-success" : "text-danger"}
                            disabled={toggleDriver.isPending}
                            onClick={() => toggleDriver.mutate(driver)}
                            title={driver.active === false ? "Reactiver" : "Desactiver"}
                          >
                            <Power className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-danger"
                            disabled={deleteDriver.isPending}
                            onClick={() => handleDeleteDriver(driver)}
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
                      <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                        Aucun chauffeur enregistre.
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
              <DialogTitle>
                {editingDriver ? "Modifier le chauffeur" : "Nouveau chauffeur"}
              </DialogTitle>
              <DialogDescription>
                Les informations seront enregistrees dans la base de donnees.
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
                <FormField label={editingDriver ? "Nouveau mot de passe" : "Mot de passe"}>
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                    required={!editingDriver}
                    placeholder={editingDriver ? "Laisser vide pour garder l'actuel" : ""}
                  />
                </FormField>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={saveDriver.isPending}>
                  {saveDriver.isPending ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
          <DialogContent className="border-border bg-card sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Reinitialiser le mot de passe</DialogTitle>
              <DialogDescription>
                Definissez un nouveau mot de passe pour {resetDriver?.name ?? "ce chauffeur"}.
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

function getEmptyForm() {
  return {
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    password: "",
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
