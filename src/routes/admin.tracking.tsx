import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LocateFixed, RefreshCw, Search, Truck, UserCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AuthGuard } from "@/components/auth-guard";
import {
  GoogleTrackingMap,
  type TrackingDestination,
  type TrackingMarker,
} from "@/components/google-tracking-map";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getAdminDriverTracking } from "@/lib/api/backend.functions";
import type { DriverTrackingRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/tracking")({
  component: AdminTracking,
});

function AdminTracking() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const {
    data: tracking = [],
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["admin-driver-tracking"],
    queryFn: () => getAdminDriverTracking(),
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });

  const filtered = tracking.filter((item) => {
    const needle = search.toLowerCase();
    return (
      item.driverName.toLowerCase().includes(needle) ||
      item.driverEmail.toLowerCase().includes(needle) ||
      item.driverPhone.toLowerCase().includes(needle) ||
      (item.truckName ?? "").toLowerCase().includes(needle) ||
      (item.truckPlateNumber ?? "").toLowerCase().includes(needle)
    );
  });

  const markers = useMemo<TrackingMarker[]>(
    () =>
      filtered
        .filter((item) => typeof item.lat === "number" && typeof item.lng === "number")
        .map((item) => ({
          id: item.driverId,
          title: item.driverName,
          subtitle: item.truckName
            ? `${item.truckName} - ${item.truckPlateNumber ?? "Sans immatriculation"}`
            : "Aucun camion affecte",
          lat: item.lat as number,
          lng: item.lng as number,
          status: item.truckStatus,
        })),
    [filtered],
  );

  useEffect(() => {
    if (selectedId && filtered.some((item) => item.driverId === selectedId)) return;
    setSelectedId(markers[0]?.id);
  }, [filtered, markers, selectedId]);

  const selectedTracking = tracking.find((item) => item.driverId === selectedId);
  const selectedDestination = useMemo<TrackingDestination | undefined>(() => {
    if (
      !selectedTracking ||
      typeof selectedTracking.destinationLat !== "number" ||
      typeof selectedTracking.destinationLng !== "number"
    ) {
      return undefined;
    }

    return {
      title: selectedTracking.clientName
        ? `Client - ${selectedTracking.clientName}`
        : "Position client",
      subtitle: selectedTracking.clientAddress ?? "Adresse client",
      lat: selectedTracking.destinationLat,
      lng: selectedTracking.destinationLng,
    };
  }, [selectedTracking]);

  const positionedCount = tracking.filter(
    (item) => typeof item.lat === "number" && typeof item.lng === "number",
  ).length;
  const activeCount = tracking.filter((item) => item.driverActive).length;

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Suivi chauffeur
          </h1>
          <p className="text-muted-foreground">
            Visualisez les chauffeurs et camions en temps reel avec Google Maps.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <TrackingStat title="Chauffeurs actifs" value={activeCount} icon={<UserCircle />} />
          <TrackingStat title="Positions recues" value={positionedCount} icon={<LocateFixed />} />
          <TrackingStat
            title="Camions affectes"
            value={tracking.filter((i) => i.truckId).length}
            icon={<Truck />}
          />
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un chauffeur ou un camion..."
            className="pl-9"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
          <Card>
            <CardContent className="max-h-[620px] space-y-3 overflow-auto p-4">
              {filtered.map((item) => {
                const hasPosition = typeof item.lat === "number" && typeof item.lng === "number";
                const selected = selectedId === item.driverId;
                return (
                  <button
                    key={item.driverId}
                    type="button"
                    onClick={() => setSelectedId(item.driverId)}
                    className={cn(
                      "w-full rounded-xl border p-4 text-left transition-all hover:border-primary hover:bg-primary/10",
                      selected
                        ? "border-primary bg-primary/15 shadow-lg shadow-primary/10"
                        : "border-border bg-background/40",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{item.driverName}</p>
                        <p className="text-xs text-muted-foreground">{item.driverPhone}</p>
                      </div>
                      <StatusBadge status={item.driverActive ? "active" : "inactive"} />
                    </div>
                    <div className="mt-3 space-y-2 text-sm">
                      <InfoLine
                        label="Camion"
                        value={
                          item.truckName
                            ? `${item.truckName} (${item.truckPlateNumber ?? "Sans plaque"})`
                            : "Aucun camion"
                        }
                      />
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">Statut camion</span>
                        {item.truckStatus ? (
                          <StatusBadge status={item.truckStatus} />
                        ) : (
                          <span className="text-xs text-muted-foreground">Non affecte</span>
                        )}
                      </div>
                      <InfoLine
                        label="Position"
                        value={hasPosition ? `${item.lat}, ${item.lng}` : "Non partagee"}
                      />
                      <InfoLine
                        label="Derniere mise a jour"
                        value={item.recordedAt ? formatDate(item.recordedAt) : "Jamais"}
                      />
                      <InfoLine
                        label="Mission active"
                        value={
                          item.activeAppointmentService
                            ? `${item.activeAppointmentService} - ${item.clientName ?? "Client"}`
                            : "Aucune"
                        }
                      />
                      {item.activeAppointmentDate && (
                        <InfoLine
                          label="Rendez-vous"
                          value={`${item.activeAppointmentDate} a ${item.activeAppointmentTime ?? "--:--"}`}
                        />
                      )}
                      {item.clientAddress && (
                        <InfoLine label="Adresse client" value={item.clientAddress} />
                      )}
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Aucun chauffeur trouve.
                </p>
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <GoogleTrackingMap
              markers={markers}
              selectedId={selectedId}
              destination={selectedDestination}
              onMarkerClick={setSelectedId}
              className="min-h-[620px]"
            />
            <TrackingDetails
              item={selectedTracking}
              isFetching={isFetching}
              onRefresh={() => refetch()}
            />
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}

function TrackingStat({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary [&>svg]:h-4 [&>svg]:w-4">
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function TrackingDetails({
  item,
  isFetching,
  onRefresh,
}: {
  item?: DriverTrackingRecord;
  isFetching: boolean;
  onRefresh: () => void;
}) {
  const hasPosition = typeof item?.lat === "number" && typeof item?.lng === "number";

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Infos exactes du suivi</p>
            <h2 className="text-lg font-semibold">
              {item ? item.driverName : "Aucun chauffeur selectionne"}
            </h2>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onRefresh} disabled={isFetching}>
            <RefreshCw className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")} />
            Actualiser
          </Button>
        </div>

        {!item ? (
          <p className="text-sm text-muted-foreground">
            Activez le GPS depuis le compte chauffeur, puis la position apparaitra ici.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <DetailBox label="Chauffeur" value={item.driverName} />
            <DetailBox label="Telephone" value={item.driverPhone || "Non renseigne"} />
            <DetailBox
              label="Statut chauffeur"
              value={item.driverActive ? "Actif" : "Inactif"}
              badge={item.driverActive ? "active" : "inactive"}
            />
            <DetailBox
              label="Camion"
              value={
                item.truckName
                  ? `${item.truckName} (${item.truckPlateNumber ?? "Sans plaque"})`
                  : "Aucun camion affecte"
              }
            />
            <DetailBox
              label="Position GPS"
              value={hasPosition ? `${item.lat!.toFixed(6)}, ${item.lng!.toFixed(6)}` : "Non partagee"}
            />
            {hasPosition && <ReverseGeocodeBox lat={item.lat!} lng={item.lng!} />}
            <DetailBox
              label="Derniere mise a jour"
              value={item.recordedAt ? formatDate(item.recordedAt) : "Jamais"}
            />
            <DetailBox
              label="Mission active"
              value={
                item.activeAppointmentService
                  ? `${item.activeAppointmentService} - ${item.clientName ?? "Client"}`
                  : "Aucune mission active"
              }
            />
            <DetailBox
              label="Adresse client"
              value={item.clientAddress ?? "Aucune adresse active"}
            />
            <DetailBox
              label="Position client"
              value={
                typeof item.destinationLat === "number" && typeof item.destinationLng === "number"
                  ? `${item.destinationLat.toFixed(6)}, ${item.destinationLng.toFixed(6)}`
                  : "Aucune destination"
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ReverseGeocodeBox({ lat, lng }: { lat: number; lng: number }) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [address, setAddress] = useState<{
    avenue: string;
    quartier: string;
    commune: string;
    formatted: string;
    source: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!apiKey || apiKey === "TA_CLE_GOOGLE_MAPS") {
      setAddress(null);
      setErrorMessage("");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setErrorMessage("");

    findReadableAddress(lat, lng, apiKey, controller.signal)
      .then((googleAddress) => {
        if (googleAddress) {
          setAddress(googleAddress);
          return;
        }
        setErrorMessage("Adresse introuvable pour cette position.");
        setAddress(null);
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setErrorMessage(error instanceof Error ? error.message : "Adresse introuvable");
        setAddress(null);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [apiKey, lat, lng]);

  if (!apiKey || apiKey === "TA_CLE_GOOGLE_MAPS") {
    return <DetailBox label="Adresse GPS" value="Cle Google Maps manquante" />;
  }

  if (loading) return <DetailBox label="Adresse GPS" value="Recherche de l'adresse..." />;

  if (!address) {
    return (
      <DetailBox
        label="Adresse GPS"
        value={errorMessage || "Adresse introuvable pour cette position"}
      />
    );
  }

  return (
    <div className="rounded-xl border border-border bg-background/40 p-3 md:col-span-2 xl:col-span-3">
      <p className="text-xs text-muted-foreground">Adresse GPS ({address.source})</p>
      <div className="mt-2 grid gap-3 md:grid-cols-3">
        <SmallAddressPart label="Avenue" value={address.avenue || "Non detectee"} />
        <SmallAddressPart label="Quartier" value={address.quartier || "Non detecte"} />
        <SmallAddressPart label="Commune" value={address.commune || "Non detectee"} />
      </div>
      {address.formatted && (
        <p className="mt-3 text-xs text-muted-foreground">{address.formatted}</p>
      )}
    </div>
  );
}

async function findReadableAddress(lat: number, lng: number, apiKey: string, signal: AbortSignal) {
  let googleError = "";

  try {
    const googleAddress = await fetchGoogleAddress(lat, lng, apiKey, signal);
    if (googleAddress) return googleAddress;
  } catch (error) {
    googleError =
      error instanceof Error
        ? error.message
        : "Google n'a pas retourne d'adresse pour cette position.";
  }

  try {
    const osmAddress = await fetchOpenStreetMapAddress(lat, lng, signal);
    if (osmAddress) return osmAddress;
  } catch {
    // Keep the Google message below; it is usually the actionable one.
  }

  if (googleError) throw new Error(`${googleError} Fallback OpenStreetMap sans resultat.`);
  return null;
}

async function fetchGoogleAddress(lat: number, lng: number, apiKey: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    latlng: `${lat},${lng}`,
    key: apiKey,
    language: "fr",
  });

  const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params}`, {
    signal,
  });
  const data = await response.json();

  if (data?.status === "REQUEST_DENIED") {
    throw new Error(
      "Google refuse Geocoding API. Verifiez la cle, la facturation et l'activation de Geocoding API.",
    );
  }

  if (data?.status && !["OK", "ZERO_RESULTS"].includes(String(data.status))) {
    throw new Error(`Google Geocoding: ${String(data.status)}`);
  }

  const results = Array.isArray(data?.results) ? data.results : [];
  const result =
    results.find((item) => findAddressPart(item.address_components, ["route"])) ??
    results.find((item) => findAddressPart(item.address_components, ["neighborhood"])) ??
    results.find((item) => String(item.formatted_address ?? "").trim()) ??
    null;

  if (!result) return null;

  return {
    avenue: findAddressPart(result.address_components, [
      "route",
      "street_address",
      "premise",
      "plus_code",
    ]),
    quartier: findAddressPart(result.address_components, [
      "neighborhood",
      "sublocality",
      "sublocality_level_1",
      "sublocality_level_2",
      "administrative_area_level_4",
    ]),
    commune: findAddressPart(result.address_components, [
      "administrative_area_level_3",
      "locality",
      "administrative_area_level_2",
      "administrative_area_level_1",
    ]),
    formatted: String(result.formatted_address ?? ""),
    source: "Google",
  };
}

async function fetchOpenStreetMapAddress(lat: number, lng: number, signal: AbortSignal) {
  const params = new URLSearchParams({
    format: "jsonv2",
    lat: String(lat),
    lon: String(lng),
    addressdetails: "1",
    "accept-language": "fr",
  });

  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
    signal,
  });
  const data = await response.json();
  const details = data?.address ?? {};
  const formatted = String(data?.display_name ?? "");

  if (!formatted && Object.keys(details).length === 0) return null;

  return {
    avenue: String(details.road ?? details.pedestrian ?? details.footway ?? ""),
    quartier: String(
      details.neighbourhood ??
        details.suburb ??
        details.quarter ??
        details.city_district ??
        details.residential ??
        "",
    ),
    commune: String(
      details.municipality ??
        details.city ??
        details.town ??
        details.village ??
        details.county ??
        details.state ??
        "",
    ),
    formatted,
    source: "OpenStreetMap",
  };
}

function SmallAddressPart({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold">{value}</p>
    </div>
  );
}

function findAddressPart(
  components: Array<{ long_name?: string; types?: string[] }> = [],
  types: string[],
) {
  const component = components.find((item) => item.types?.some((type) => types.includes(type)));
  return component?.long_name ? String(component.long_name) : "";
}

function DetailBox({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <p className="break-words text-sm font-semibold">{value}</p>
        {badge && <StatusBadge status={badge} />}
      </div>
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
