import { createFileRoute } from "@tanstack/react-router";
import { AuthGuard } from "@/components/auth-guard";
import { StatCard } from "@/components/stat-card";
import { SimulatedMap } from "@/components/simulated-map";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { StatusBadge } from "@/components/status-badge";
import { Link } from "@tanstack/react-router";
import { CheckCircle, ClipboardList, LocateFixed, MapPin, Route as RouteIcon } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getDriverDashboard, updateMyDriverPosition } from "@/lib/api/backend.functions";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/driver/")({
  component: DriverDashboard,
});

function DriverDashboard() {
  const { user } = useAuth();
  const watchIdRef = useRef<number | null>(null);
  const [trackingActive, setTrackingActive] = useState(false);
  const [lastPositionUpdate, setLastPositionUpdate] = useState("");
  const { data } = useQuery({
    queryKey: ["driver-dashboard"],
    queryFn: () => getDriverDashboard(),
  });
  const savePosition = useMutation({
    mutationFn: (position: { lat: number; lng: number }) =>
      updateMyDriverPosition({ data: position }),
    onSuccess: () => {
      setLastPositionUpdate(new Date().toLocaleTimeString("fr-FR"));
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Position GPS non envoyee.");
    },
  });
  const today = data?.todayAppointments ?? [];
  const completed = data?.completedCount ?? 0;
  const inProgress = data?.inProgressCount ?? 0;

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  const sendPosition = (position: GeolocationPosition) => {
    savePosition.mutate({
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    });
  };

  const requestCurrentPosition = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocalisation indisponible sur ce navigateur.");
      return;
    }
    navigator.geolocation.getCurrentPosition(sendPosition, handlePositionError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 10000,
    });
  };

  const toggleLiveTracking = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocalisation indisponible sur ce navigateur.");
      return;
    }

    if (trackingActive && watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setTrackingActive(false);
      toast.success("Suivi GPS arrete.");
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(sendPosition, handlePositionError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 5000,
    });
    setTrackingActive(true);
    toast.success("Suivi GPS active.");
  };

  return (
    <AuthGuard allowedRole="driver">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Bonjour, {user?.name}
          </h1>
          <p className="text-muted-foreground">Votre planning et interventions du jour</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard title="Interventions aujourd'hui" value={today.length} icon={ClipboardList} />
          <StatCard title="Terminées" value={completed} icon={CheckCircle} />
          <StatCard title="En cours" value={inProgress} icon={RouteIcon} />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Interventions du jour</CardTitle>
              <Link to="/driver/planning">
                <Button variant="outline" size="sm">
                  Planning complet
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {today.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune intervention aujourd'hui.</p>
              ) : (
                <div className="space-y-3">
                  {today.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="font-medium">{a.service}</p>
                        <p className="text-sm text-muted-foreground">
                          {a.clientName} — {a.time}
                        </p>
                        <p className="text-xs text-muted-foreground">{a.clientAddress}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={a.status} />
                        <Link to={`/driver/interventions/${a.id}`}>
                          <Button size="sm" variant="outline">
                            Détails
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-4 w-4" /> Carte
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 rounded-xl border border-border bg-background/40 p-3">
                <div>
                  <p className="text-sm font-semibold">Position chauffeur</p>
                  <p className="text-xs text-muted-foreground">
                    Partagez votre GPS pour le suivi admin en temps reel.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={requestCurrentPosition}
                    disabled={savePosition.isPending}
                  >
                    <LocateFixed className="mr-2 h-4 w-4" />
                    Mettre a jour
                  </Button>
                  <Button type="button" size="sm" onClick={toggleLiveTracking}>
                    {trackingActive ? "Arreter le suivi" : "Activer le suivi"}
                  </Button>
                </div>
                {lastPositionUpdate && (
                  <p className="text-xs text-success">
                    Derniere position envoyee a {lastPositionUpdate}
                  </p>
                )}
              </div>
              {today[0] ? (
                <SimulatedMap
                  lat={today[0].lat}
                  lng={today[0].lng}
                  label={today[0].clientAddress}
                  className="h-48"
                />
              ) : (
                <div className="flex h-48 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                  Aucune localisation
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AuthGuard>
  );
}

function handlePositionError(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) {
    toast.error("Autorisez la position GPS dans le navigateur.");
    return;
  }
  toast.error("Impossible de recuperer votre position GPS.");
}
