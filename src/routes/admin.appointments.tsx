import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CheckCircle, LocateFixed, Plus, Search, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
import { SimulatedMap } from "@/components/simulated-map";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  assignAdminAppointmentDriver,
  createAdminAppointment,
  getAllAppointments,
  getUsersForRole,
  rescheduleAdminAppointment,
  updateAppointmentStatus,
} from "@/lib/api/backend.functions";
import type { Appointment } from "@/lib/types";

export const Route = createFileRoute("/admin/appointments")({
  component: AdminAppointments,
});

function AdminAppointments() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [rescheduleForm, setRescheduleForm] = useState({ date: "", time: "" });
  const [createForm, setCreateForm] = useState(() => getEmptyAppointmentForm());
  const queryClient = useQueryClient();

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", "admin"],
    queryFn: () => getAllAppointments(),
  });
  const { data: drivers = [] } = useQuery({
    queryKey: ["users", "driver"],
    queryFn: () => getUsersForRole({ data: { role: "driver" } }),
  });
  const { data: clients = [] } = useQuery({
    queryKey: ["users", "client"],
    queryFn: () => getUsersForRole({ data: { role: "client" } }),
  });

  const activeDrivers = drivers.filter((driver) => driver.active !== false);

  const refreshAppointments = async () => {
    await queryClient.invalidateQueries({ queryKey: ["appointments", "admin"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    await queryClient.invalidateQueries({ queryKey: ["payments", "admin"] });
  };

  const createAppointment = useMutation({
    mutationFn: () =>
      createAdminAppointment({
        data: {
          clientId: createForm.clientId,
          service: createForm.service,
          price: Number(createForm.price) || 0,
          date: createForm.date,
          time: createForm.time,
          address: createForm.address,
          notes: createForm.notes,
          lat: Number(createForm.lat) || 49.6116,
          lng: Number(createForm.lng) || 6.1319,
        },
      }),
    onSuccess: async () => {
      await refreshAppointments();
      toast.success("Rendez-vous cree.");
      setCreateOpen(false);
      setCreateForm(getEmptyAppointmentForm());
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Creation impossible.");
    },
  });

  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Appointment["status"] }) =>
      updateAppointmentStatus({ data: { id, status } }),
    onSuccess: async (_, variables) => {
      await refreshAppointments();
      toast.success(
        variables.status === "confirmed"
          ? "Rendez-vous confirme."
          : variables.status === "cancelled"
            ? "Rendez-vous annule."
            : "Statut mis a jour.",
      );
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Action impossible.");
    },
  });

  const assignDriver = useMutation({
    mutationFn: ({ appointmentId, driverId }: { appointmentId: string; driverId: string }) =>
      assignAdminAppointmentDriver({ data: { appointmentId, driverId } }),
    onSuccess: async () => {
      await refreshAppointments();
      toast.success("Chauffeur affecte.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Affectation impossible.");
    },
  });

  const reschedule = useMutation({
    mutationFn: () => {
      if (!selectedAppointment) throw new Error("Rendez-vous introuvable.");
      return rescheduleAdminAppointment({
        data: {
          appointmentId: selectedAppointment.id,
          date: rescheduleForm.date,
          time: rescheduleForm.time,
        },
      });
    },
    onSuccess: async () => {
      await refreshAppointments();
      toast.success("Rendez-vous reprogramme.");
      setRescheduleOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Reprogrammation impossible.");
    },
  });

  const filtered = appointments.filter((appointment) => {
    const matchesSearch =
      appointment.clientName.toLowerCase().includes(search.toLowerCase()) ||
      appointment.service.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || appointment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openReschedule = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setRescheduleForm({ date: appointment.date, time: appointment.time });
    setRescheduleOpen(true);
  };

  const isDriverUnavailable = (driverId: string, appointment: Appointment) =>
    appointments.some(
      (item) =>
        item.id !== appointment.id &&
        item.driverId === driverId &&
        item.date === appointment.date &&
        item.time === appointment.time &&
        item.status !== "cancelled" &&
        item.status !== "completed",
    );

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("La geolocalisation n'est pas disponible sur cet appareil.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCreateForm((form) => ({
          ...form,
          lat: position.coords.latitude.toFixed(6),
          lng: position.coords.longitude.toFixed(6),
        }));
        toast.success("Position GPS ajoutee.");
      },
      () => toast.error("Impossible de recuperer la position."),
    );
  };

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
              Gestion des rendez-vous
            </h1>
            <p className="text-muted-foreground">
              Creez, confirmez, annulez et assignez les interventions
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Nouveau rendez-vous
          </Button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher..."
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filtrer par statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="pending">En attente</SelectItem>
              <SelectItem value="confirmed">Confirme</SelectItem>
              <SelectItem value="en_route">En route</SelectItem>
              <SelectItem value="arrived">Arrive sur site</SelectItem>
              <SelectItem value="in_progress">En cours</SelectItem>
              <SelectItem value="completed">Termine</SelectItem>
              <SelectItem value="cancelled">Annule</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Rendez-vous</CardTitle>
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
                    <th className="pb-2 text-left font-medium">Chauffeur</th>
                    <th className="pb-2 text-left font-medium">Prix</th>
                    <th className="pb-2 text-left font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((appointment) => (
                    <tr key={appointment.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{appointment.clientName}</td>
                      <td className="py-3">{appointment.service}</td>
                      <td className="py-3">
                        {appointment.date} {appointment.time}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={appointment.status} />
                      </td>
                      <td className="py-3">
                        <Select
                          value={appointment.driverId ?? ""}
                          onValueChange={(driverId) =>
                            assignDriver.mutate({ appointmentId: appointment.id, driverId })
                          }
                          disabled={assignDriver.isPending || activeDrivers.length === 0}
                        >
                          <SelectTrigger className="h-9 min-w-44">
                            <SelectValue placeholder="Non assigne" />
                          </SelectTrigger>
                          <SelectContent>
                            {activeDrivers.map((driver) => (
                              <SelectItem
                                key={driver.id}
                                value={driver.id}
                                disabled={isDriverUnavailable(driver.id, appointment)}
                              >
                                {driver.name}
                                {isDriverUnavailable(driver.id, appointment) ? " - occupe" : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-3">${appointment.price}</td>
                      <td className="py-3">
                        <div className="flex gap-1">
                          {appointment.status === "pending" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={changeStatus.isPending}
                              onClick={() =>
                                changeStatus.mutate({
                                  id: appointment.id,
                                  status: "confirmed",
                                })
                              }
                              title="Confirmer"
                            >
                              <CheckCircle className="h-3 w-3" />
                            </Button>
                          )}
                          {appointment.status !== "completed" &&
                            appointment.status !== "cancelled" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-destructive"
                                disabled={changeStatus.isPending}
                                onClick={() =>
                                  changeStatus.mutate({
                                    id: appointment.id,
                                    status: "cancelled",
                                  })
                                }
                                title="Annuler"
                              >
                                <XCircle className="h-3 w-3" />
                              </Button>
                            )}
                          {appointment.status !== "completed" &&
                            appointment.status !== "cancelled" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openReschedule(appointment)}
                                title="Reprogrammer"
                              >
                                <CalendarClock className="h-3 w-3" />
                              </Button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-muted-foreground">
                        Aucun rendez-vous enregistre.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Suivi des chauffeurs</CardTitle>
          </CardHeader>
          <CardContent>
            <SimulatedMap
              lat={49.6116}
              lng={6.1319}
              label="Luxembourg"
              className="h-72"
              markers={activeDrivers.map((driver, index) => ({
                lat: 49.54 + index * 0.025,
                lng: 6.08 + index * 0.025,
                label: driver.name,
              }))}
            />
          </CardContent>
        </Card>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="border-border bg-card sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>Nouveau rendez-vous</DialogTitle>
              <DialogDescription>
                Creez une demande pour un client avec date, heure, adresse et GPS.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                createAppointment.mutate();
              }}
              className="space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Client</Label>
                  <Select
                    value={createForm.clientId}
                    onValueChange={(clientId) => setCreateForm({ ...createForm, clientId })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir un client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Service</Label>
                  <Input
                    value={createForm.service}
                    onChange={(event) =>
                      setCreateForm({ ...createForm, service: event.target.value })
                    }
                    placeholder="Vidange fosse septique"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={createForm.date}
                    onChange={(event) => setCreateForm({ ...createForm, date: event.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Heure</Label>
                  <Input
                    type="time"
                    value={createForm.time}
                    onChange={(event) => setCreateForm({ ...createForm, time: event.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Prix</Label>
                  <Input
                    value={createForm.price}
                    onChange={(event) =>
                      setCreateForm({ ...createForm, price: event.target.value })
                    }
                    inputMode="decimal"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Adresse d'intervention</Label>
                  <Input
                    value={createForm.address}
                    onChange={(event) =>
                      setCreateForm({ ...createForm, address: event.target.value })
                    }
                    required
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label>Notes</Label>
                  <Input
                    value={createForm.notes}
                    onChange={(event) =>
                      setCreateForm({ ...createForm, notes: event.target.value })
                    }
                    placeholder="Instructions particulieres"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border bg-background/40 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label>Localisation GPS</Label>
                    <p className="text-xs text-muted-foreground">
                      Coordonnees exactes du lieu d'intervention.
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={useCurrentLocation}>
                    <LocateFixed className="h-4 w-4" />
                    Ma position
                  </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Latitude</Label>
                    <Input
                      value={createForm.lat}
                      onChange={(event) =>
                        setCreateForm({ ...createForm, lat: event.target.value })
                      }
                      inputMode="decimal"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Longitude</Label>
                    <Input
                      value={createForm.lng}
                      onChange={(event) =>
                        setCreateForm({ ...createForm, lng: event.target.value })
                      }
                      inputMode="decimal"
                    />
                  </div>
                </div>

                <SimulatedMap
                  lat={Number(createForm.lat) || 49.6116}
                  lng={Number(createForm.lng) || 6.1319}
                  label={createForm.address || "Position intervention"}
                  className="h-48"
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={createAppointment.isPending}>
                  {createAppointment.isPending ? "Creation..." : "Creer le rendez-vous"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
          <DialogContent className="border-border bg-card sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Reprogrammer le rendez-vous</DialogTitle>
              <DialogDescription>
                Modifiez la date et l'heure du rendez-vous de {selectedAppointment?.clientName}.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                reschedule.mutate();
              }}
              className="space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={rescheduleForm.date}
                    onChange={(event) =>
                      setRescheduleForm({ ...rescheduleForm, date: event.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Heure</Label>
                  <Input
                    type="time"
                    value={rescheduleForm.time}
                    onChange={(event) =>
                      setRescheduleForm({ ...rescheduleForm, time: event.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setRescheduleOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={reschedule.isPending}>
                  {reschedule.isPending ? "Reprogrammation..." : "Enregistrer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
}

function getEmptyAppointmentForm() {
  return {
    clientId: "",
    service: "",
    date: "",
    time: "",
    address: "",
    notes: "",
    price: "",
    lat: "49.6116",
    lng: "6.1319",
  };
}
