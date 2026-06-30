import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle, ClipboardList, FileText, Play, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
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
import { Textarea } from "@/components/ui/textarea";
import {
  getAllAppointments,
  updateAdminInterventionReport,
  updateAppointmentStatus,
} from "@/lib/api/backend.functions";
import type { Appointment, AppointmentStatus } from "@/lib/types";

export const Route = createFileRoute("/admin/interventions")({
  component: AdminInterventions,
});

function AdminInterventions() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedIntervention, setSelectedIntervention] = useState<Appointment | null>(null);
  const [reportNotes, setReportNotes] = useState("");
  const queryClient = useQueryClient();

  const { data: appointments = [] } = useQuery({
    queryKey: ["appointments", "admin"],
    queryFn: () => getAllAppointments(),
  });

  const interventions = appointments.filter((appointment) => appointment.driverId);
  const filtered = interventions.filter((intervention) => {
    const matchesSearch =
      intervention.clientName.toLowerCase().includes(search.toLowerCase()) ||
      intervention.service.toLowerCase().includes(search.toLowerCase()) ||
      (intervention.driverName ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || intervention.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["appointments", "admin"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
  };

  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) =>
      updateAppointmentStatus({ data: { id, status } }),
    onSuccess: async (_, variables) => {
      await refresh();
      toast.success(
        variables.status === "completed" ? "Intervention cloturee." : "Intervention mise a jour.",
      );
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Mise a jour impossible.");
    },
  });

  const saveReport = useMutation({
    mutationFn: () => {
      if (!selectedIntervention) throw new Error("Intervention introuvable.");
      return updateAdminInterventionReport({
        data: {
          appointmentId: selectedIntervention.id,
          notes: reportNotes,
        },
      });
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Rapport enregistre.");
      setReportOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    },
  });

  const openReport = (intervention: Appointment) => {
    setSelectedIntervention(intervention);
    setReportNotes(intervention.interventionNotes ?? "");
    setReportOpen(true);
  };

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Gestion des interventions
          </h1>
          <p className="text-muted-foreground">
            Suivez les interventions affectees et validez les rapports chauffeur
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <InterventionStat title="Interventions" value={interventions.length} />
          <InterventionStat
            title="En cours"
            value={
              interventions.filter((item) =>
                ["en_route", "arrived", "in_progress"].includes(item.status),
              ).length
            }
          />
          <InterventionStat
            title="Terminees"
            value={interventions.filter((item) => item.status === "completed").length}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher une intervention..."
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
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
            <CardTitle>Interventions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Client</th>
                    <th className="pb-2 text-left font-medium">Service</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Chauffeur</th>
                    <th className="pb-2 text-left font-medium">Statut</th>
                    <th className="pb-2 text-left font-medium">Rapport</th>
                    <th className="pb-2 text-left font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((intervention) => (
                    <tr key={intervention.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{intervention.clientName}</td>
                      <td className="py-3">{intervention.service}</td>
                      <td className="py-3">
                        {intervention.date} {intervention.time}
                      </td>
                      <td className="py-3">{intervention.driverName}</td>
                      <td className="py-3">
                        <StatusBadge status={intervention.status} />
                      </td>
                      <td className="py-3">
                        {intervention.interventionNotes ? (
                          <span className="text-xs text-muted-foreground">Rapport saisi</span>
                        ) : (
                          <span className="text-xs text-warning">A completer</span>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1">
                          {intervention.status !== "completed" &&
                            intervention.status !== "cancelled" && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={changeStatus.isPending}
                                onClick={() =>
                                  changeStatus.mutate({
                                    id: intervention.id,
                                    status:
                                      intervention.status === "in_progress"
                                        ? "completed"
                                        : "in_progress",
                                  })
                                }
                              >
                                {intervention.status === "in_progress" ? (
                                  <CheckCircle className="h-3 w-3" />
                                ) : (
                                  <Play className="h-3 w-3" />
                                )}
                              </Button>
                            )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openReport(intervention)}
                          >
                            <FileText className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-muted-foreground">
                        Aucune intervention enregistree.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Dialog open={reportOpen} onOpenChange={setReportOpen}>
          <DialogContent className="border-border bg-card sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Rapport chauffeur</DialogTitle>
              <DialogDescription>
                Consultez ou completez le rapport de {selectedIntervention?.driverName}.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                saveReport.mutate();
              }}
              className="space-y-5"
            >
              <div className="space-y-2">
                <Label>Notes d'intervention</Label>
                <Textarea
                  value={reportNotes}
                  onChange={(event) => setReportNotes(event.target.value)}
                  className="min-h-40"
                  placeholder="Observation, volume aspire, probleme rencontre, signature client..."
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={saveReport.isPending}>
                  {saveReport.isPending ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
}

function InterventionStat({ title, value }: { title: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
          <ClipboardList className="h-8 w-8 text-primary" />
        </div>
      </CardContent>
    </Card>
  );
}
