import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { SimulatedMap } from "@/components/simulated-map";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  Phone,
  Truck,
  User,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAppointmentById } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/client/appointments/$id")({
  component: AppointmentDetail,
});

function AppointmentDetail() {
  const { id } = Route.useParams();
  const {
    data: appointment,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["appointment", id],
    queryFn: () => getAppointmentById({ data: { id } }),
    enabled: Boolean(id),
  });

  return (
    <AuthGuard allowedRole="client">
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link to="/client/appointments">
            <Button variant="outline" size="icon" aria-label="Retour aux rendez-vous">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
              Details du rendez-vous
            </h1>
            <p className="text-muted-foreground">
              Consultez les informations de votre intervention.
            </p>
          </div>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="py-8 text-sm text-muted-foreground">
              Chargement du rendez-vous...
            </CardContent>
          </Card>
        ) : isError ? (
          <Card className="border-destructive/40">
            <CardContent className="flex items-start gap-3 py-8 text-sm">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-destructive" />
              <div>
                <p className="font-medium text-destructive">Impossible d'ouvrir ce rendez-vous.</p>
                <p className="text-muted-foreground">
                  {error instanceof Error ? error.message : "Veuillez reessayer."}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : !appointment ? (
          <Card>
            <CardContent className="py-8 text-sm text-muted-foreground">
              Rendez-vous introuvable.
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Service demande</p>
                  <h2 className="text-xl font-semibold">{appointment.service}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Cree le {appointment.createdAt}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={appointment.status} />
                  <StatusBadge status={appointment.paymentStatus} />
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-1">
                <Card>
                  <CardHeader>
                    <CardTitle>Planning</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <DetailRow icon={CalendarDays} label="Date" value={appointment.date} />
                    <DetailRow icon={Clock} label="Heure" value={appointment.time} />
                    <DetailRow
                      icon={MapPin}
                      label="Adresse d'intervention"
                      value={appointment.clientAddress}
                    />
                    <DetailRow
                      icon={Truck}
                      label="Chauffeur"
                      value={appointment.driverName ?? "Non assigne"}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Client et paiement</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <DetailRow icon={User} label="Client" value={appointment.clientName} />
                    <DetailRow icon={Phone} label="Telephone" value={appointment.clientPhone} />
                    <DetailRow icon={CreditCard} label="Montant" value={`$${appointment.price}`} />
                    <DetailRow
                      icon={FileText}
                      label="Notes"
                      value={appointment.notes?.trim() || "Aucune note"}
                    />
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <MapPin className="h-4 w-4" />
                    Localisation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <SimulatedMap
                    lat={appointment.lat}
                    lng={appointment.lng}
                    label={appointment.clientAddress}
                    className="h-80"
                  />
                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <div className="rounded-xl border border-border bg-muted/30 p-3">
                      <p className="text-muted-foreground">Latitude</p>
                      <p className="font-medium">{appointment.lat}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-3">
                      <p className="text-muted-foreground">Longitude</p>
                      <p className="font-medium">{appointment.lng}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </AuthGuard>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="break-words font-medium">{value}</p>
      </div>
    </div>
  );
}
