import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle, FileText, MapPin, Navigation, Play, Truck } from "lucide-react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
import { SimulatedMap } from "@/components/simulated-map";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  getAppointmentById,
  updateAppointmentStatus,
  updateDriverInterventionReport,
} from "@/lib/api/backend.functions";
import type { AppointmentStatus } from "@/lib/types";

export const Route = createFileRoute("/driver/interventions/$id")({
  component: InterventionDetail,
});

function InterventionDetail() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: appointment } = useQuery({
    queryKey: ["appointment", id],
    queryFn: () => getAppointmentById({ data: { id } }),
  });
  const [status, setStatus] = useState<AppointmentStatus>("pending");
  const [report, setReport] = useState("");

  useEffect(() => {
    if (!appointment) return;
    setStatus(appointment.status);
    setReport(appointment.interventionNotes ?? "");
  }, [appointment]);

  const changeStatus = useMutation({
    mutationFn: (next: AppointmentStatus) =>
      updateAppointmentStatus({ data: { id, status: next } }),
    onSuccess: async (updated, next) => {
      if (updated) setStatus(updated.status);
      await queryClient.invalidateQueries({ queryKey: ["appointment", id] });
      await queryClient.invalidateQueries({ queryKey: ["appointments", "driver"] });
      toast.success(`Statut mis a jour : ${getStatusActionLabel(next)}`);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Mise a jour impossible.");
    },
  });

  const saveReport = useMutation({
    mutationFn: () =>
      updateDriverInterventionReport({
        data: {
          appointmentId: id,
          notes: report,
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["appointment", id] });
      toast.success("Rapport chauffeur enregistre.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    },
  });

  const actions: { label: string; icon: React.ReactNode; next: AppointmentStatus }[] = [
    { label: "Demarrer intervention", icon: <Play className="h-4 w-4" />, next: "in_progress" },
    { label: "En route", icon: <Navigation className="h-4 w-4" />, next: "en_route" },
    { label: "Arrive sur site", icon: <Truck className="h-4 w-4" />, next: "arrived" },
    {
      label: "Intervention terminee",
      icon: <CheckCircle className="h-4 w-4" />,
      next: "completed",
    },
  ];

  return (
    <AuthGuard allowedRole="driver">
      <div className="space-y-6">
        {!appointment ? (
          <p className="text-sm text-muted-foreground">
            Intervention introuvable ou en cours de chargement.
          </p>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <Link to="/driver/interventions">
                <Button variant="outline" size="icon">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
                  Intervention
                </h1>
                <p className="text-muted-foreground">{appointment.service}</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Informations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <InfoRow label="Client" value={appointment.clientName} />
                  <InfoRow label="Telephone" value={appointment.clientPhone} />
                  <InfoRow label="Date" value={appointment.date} />
                  <InfoRow label="Heure" value={appointment.time} />
                  <InfoRow label="Adresse" value={appointment.clientAddress} alignRight />
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Statut</span>
                    <StatusBadge status={status} />
                  </div>
                  <InfoRow label="Prix" value={`$${appointment.price}`} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" /> Localisation client
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <SimulatedMap
                    lat={appointment.lat}
                    lng={appointment.lng}
                    label={appointment.clientAddress}
                    className="h-56"
                  />
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Etat de l'intervention</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {actions.map((action) => (
                    <Button
                      key={action.label}
                      variant={status === action.next ? "default" : "outline"}
                      disabled={changeStatus.isPending || status === "completed"}
                      onClick={() => changeStatus.mutate(action.next)}
                    >
                      {action.icon} {action.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Rapport chauffeur
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Notes d'intervention</Label>
                  <Textarea
                    value={report}
                    onChange={(event) => setReport(event.target.value)}
                    className="min-h-36"
                    placeholder="Volume aspire, probleme rencontre, observations, signature client..."
                  />
                </div>
                <Button onClick={() => saveReport.mutate()} disabled={saveReport.isPending}>
                  {saveReport.isPending ? "Enregistrement..." : "Enregistrer le rapport"}
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AuthGuard>
  );
}

function InfoRow({
  label,
  value,
  alignRight,
}: {
  label: string;
  value: string;
  alignRight?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={alignRight ? "text-right font-medium" : "font-medium"}>{value}</span>
    </div>
  );
}

function getStatusActionLabel(status: AppointmentStatus) {
  const labels: Record<AppointmentStatus, string> = {
    pending: "En attente",
    confirmed: "Confirme",
    en_route: "En route",
    arrived: "Arrive sur site",
    in_progress: "Demarrer intervention",
    completed: "Intervention terminee",
    cancelled: "Annule",
  };
  return labels[status];
}
