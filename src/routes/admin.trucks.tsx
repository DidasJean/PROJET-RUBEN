import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Power, Search, Truck, UserCircle, Wrench } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createAdminTruck,
  getAdminTrucks,
  getUsersForRole,
  setAdminTruckActive,
  updateAdminTruck,
} from "@/lib/api/backend.functions";
import type { TruckRecord, TruckStatus } from "@/lib/types";

export const Route = createFileRoute("/admin/trucks")({
  component: AdminTrucks,
});

function AdminTrucks() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTruck, setEditingTruck] = useState<TruckRecord | null>(null);
  const [form, setForm] = useState(() => getEmptyTruckForm());

  const { data: trucks = [] } = useQuery({
    queryKey: ["admin-trucks"],
    queryFn: () => getAdminTrucks(),
  });
  const { data: drivers = [] } = useQuery({
    queryKey: ["users", "driver"],
    queryFn: () => getUsersForRole({ data: { role: "driver" } }),
  });

  const saveTruck = useMutation({
    mutationFn: () => {
      const payload = {
        ...form,
        driverId: form.driverId === "none" ? undefined : form.driverId,
      };

      if (editingTruck) {
        return updateAdminTruck({ data: { id: editingTruck.id, ...payload } });
      }

      return createAdminTruck({ data: payload });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-trucks"] });
      toast.success(editingTruck ? "Camion modifie." : "Camion ajoute.");
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    },
  });

  const toggleTruck = useMutation({
    mutationFn: (truck: TruckRecord) =>
      setAdminTruckActive({ data: { id: truck.id, active: !truck.active } }),
    onSuccess: async (truck) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-trucks"] });
      toast.success(truck.active ? "Camion reactive." : "Camion desactive.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Action impossible.");
    },
  });

  const filtered = trucks.filter((truck) => {
    const needle = search.toLowerCase();
    return (
      truck.name.toLowerCase().includes(needle) ||
      truck.plateNumber.toLowerCase().includes(needle) ||
      truck.model.toLowerCase().includes(needle) ||
      (truck.driverName ?? "").toLowerCase().includes(needle)
    );
  });

  const activeCount = trucks.filter((truck) => truck.active).length;
  const availableCount = trucks.filter(
    (truck) => truck.active && truck.status === "available",
  ).length;
  const occupiedCount = trucks.filter(
    (truck) => truck.active && truck.status === "occupied",
  ).length;
  const maintenanceCount = trucks.filter(
    (truck) => truck.active && truck.status === "maintenance",
  ).length;

  const openCreateDialog = () => {
    setEditingTruck(null);
    setForm(getEmptyTruckForm());
    setDialogOpen(true);
  };

  const openEditDialog = (truck: TruckRecord) => {
    setEditingTruck(truck);
    setForm({
      name: truck.name,
      plateNumber: truck.plateNumber,
      model: truck.model,
      capacity: truck.capacity,
      status: truck.status,
      driverId: truck.driverId ?? "none",
    });
    setDialogOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveTruck.mutate();
  };

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
              Gestion des camions
            </h1>
            <p className="text-muted-foreground">
              {activeCount} actifs sur {trucks.length} camions
            </p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" /> Ajouter un camion
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TruckStat
            title="Camions actifs"
            value={activeCount}
            icon={<Truck className="h-4 w-4" />}
          />
          <TruckStat
            title="Disponibles"
            value={availableCount}
            icon={<Truck className="h-4 w-4" />}
          />
          <TruckStat
            title="Occupes"
            value={occupiedCount}
            icon={<UserCircle className="h-4 w-4" />}
          />
          <TruckStat
            title="Maintenance"
            value={maintenanceCount}
            icon={<Wrench className="h-4 w-4" />}
          />
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par camion, immatriculation, modele ou chauffeur..."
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
                    <th className="px-4 py-3 text-left font-medium">Camion</th>
                    <th className="px-4 py-3 text-left font-medium">Immatriculation</th>
                    <th className="px-4 py-3 text-left font-medium">Capacite</th>
                    <th className="px-4 py-3 text-left font-medium">Chauffeur affecte</th>
                    <th className="px-4 py-3 text-left font-medium">Disponibilite</th>
                    <th className="px-4 py-3 text-left font-medium">Etat</th>
                    <th className="px-4 py-3 text-left font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((truck) => (
                    <tr key={truck.id} className="border-b last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-medium">{truck.name}</p>
                        <p className="text-xs text-muted-foreground">{truck.model}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold">{truck.plateNumber}</td>
                      <td className="px-4 py-3">{truck.capacity}</td>
                      <td className="px-4 py-3">
                        {truck.driverName ? (
                          <div className="flex items-center gap-2">
                            <UserCircle className="h-4 w-4 text-muted-foreground" />
                            <span>{truck.driverName}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Non affecte</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={truck.status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={truck.active ? "active" : "inactive"} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEditDialog(truck)}>
                            <Pencil className="mr-1 h-3 w-3" /> Modifier
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className={truck.active ? "text-danger" : "text-success"}
                            disabled={toggleTruck.isPending}
                            onClick={() => toggleTruck.mutate(truck)}
                            title={truck.active ? "Desactiver" : "Reactiver"}
                          >
                            <Power className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                        Aucun camion enregistre.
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
              <DialogTitle>{editingTruck ? "Modifier le camion" : "Ajouter un camion"}</DialogTitle>
              <DialogDescription>
                Affectez un chauffeur et indiquez le statut operationnel du camion.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Nom du camion">
                  <Input
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    placeholder="Camion vidange 01"
                    required
                  />
                </FormField>
                <FormField label="Immatriculation">
                  <Input
                    value={form.plateNumber}
                    onChange={(event) => setForm({ ...form, plateNumber: event.target.value })}
                    placeholder="AB-123-CD"
                    required
                  />
                </FormField>
                <FormField label="Modele">
                  <Input
                    value={form.model}
                    onChange={(event) => setForm({ ...form, model: event.target.value })}
                    placeholder="Mercedes Actros"
                    required
                  />
                </FormField>
                <FormField label="Capacite">
                  <Input
                    value={form.capacity}
                    onChange={(event) => setForm({ ...form, capacity: event.target.value })}
                    placeholder="12 000 L"
                    required
                  />
                </FormField>
                <FormField label="Chauffeur affecte">
                  <Select
                    value={form.driverId}
                    onValueChange={(driverId) => setForm({ ...form, driverId })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir un chauffeur" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Non affecte</SelectItem>
                      {drivers.map((driver) => (
                        <SelectItem
                          key={driver.id}
                          value={driver.id}
                          disabled={driver.active === false}
                        >
                          {driver.name}
                          {driver.active === false ? " - inactif" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField label="Statut du camion">
                  <Select
                    value={form.status}
                    onValueChange={(status) => setForm({ ...form, status: status as TruckStatus })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir un statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="available">Disponible</SelectItem>
                      <SelectItem value="occupied">Occupe</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={saveTruck.isPending}>
                  {saveTruck.isPending ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
}

function getEmptyTruckForm() {
  return {
    name: "",
    plateNumber: "",
    model: "",
    capacity: "",
    status: "available" as TruckStatus,
    driverId: "none",
  };
}

function TruckStat({ title, value, icon }: { title: string; value: number; icon: ReactNode }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary">
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
