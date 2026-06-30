import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { CalendarIcon, Droplets, LoaderCircle, LocateFixed, Search } from "lucide-react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
import { SimulatedMap } from "@/components/simulated-map";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createAppointment } from "@/lib/api/backend.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/client/book")({
  component: BookAppointment,
});

const services: Record<string, { label: string; price: number }> = {
  "vidange-standard": { label: "Vidange standard", price: 95 },
  "vidange-complete": { label: "Vidange complete", price: 120 },
  "vidange-filtre": { label: "Vidange + filtre", price: 150 },
  "vidange-premium": { label: "Vidange premium", price: 180 },
};

const defaultPosition = { lat: 49.6116, lng: 6.1319 };

function BookAppointment() {
  const [date, setDate] = useState<Date>();
  const [service, setService] = useState("");
  const [time, setTime] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [lat, setLat] = useState(String(defaultPosition.lat));
  const [lng, setLng] = useState(String(defaultPosition.lng));
  const [locationStatus, setLocationStatus] = useState("");
  const [addressResolved, setAddressResolved] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const runSafely = (action: () => void | Promise<void | boolean>) => {
    try {
      const result = action();
      if (result && typeof result === "object" && "catch" in result) {
        result.catch((error) => {
          const message =
            error instanceof Error ? error.message : "Action de localisation impossible.";
          setLocationStatus(message);
          toast.error(message);
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Action de localisation impossible.";
      setLocationStatus(message);
      toast.error(message);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (!date || !service || !time || !address) {
      toast.error("Veuillez completer le service, la date, l'heure et l'adresse.");
      return;
    }

    setSubmitting(true);
    setSuccessMessage("");

    try {
      if (!addressResolved) {
        const resolved = await resolveAddressToCoordinates({ showSuccess: false });
        if (!resolved) return;
      }

      const selectedService = services[service];
      await createAppointment({
        data: {
          service: selectedService.label,
          price: selectedService.price,
          date: format(date, "yyyy-MM-dd"),
          time,
          address,
          notes,
          lat: Number(lat) || defaultPosition.lat,
          lng: Number(lng) || defaultPosition.lng,
        },
      });

      setSuccessMessage("Rendez-vous avec succes");
      toast.success("Rendez-vous avec succes");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Demande de rendez-vous impossible.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddressChange = (value: string) => {
    setAddress(value);
    setAddressResolved(false);
    setLocationStatus("");
  };

  const resolveAddressToCoordinates = async ({ showSuccess = true } = {}) => {
    if (!address.trim()) {
      toast.error("Veuillez indiquer une adresse d'intervention.");
      return false;
    }

    setGeocoding(true);
    setLocationStatus("Verification de l'adresse...");
    try {
      const result = await geocodeAddress(address);
      if (!result) {
        setLocationStatus("Adresse non reconnue. Ajoutez la commune ou un repere connu.");
        toast.error("Adresse non reconnue par la carte.");
        return false;
      }

      setAddress(result.formatted || address);
      setLat(result.lat.toFixed(6));
      setLng(result.lng.toFixed(6));
      setAddressResolved(true);
      setLocationStatus("Adresse reconnue par la carte.");
      if (showSuccess) toast.success("Adresse reconnue par la carte.");
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Adresse impossible a verifier.";
      setLocationStatus(message);
      toast.error(message);
      return false;
    } finally {
      setGeocoding(false);
    }
  };

  const useCurrentLocation = () => {
    try {
      if (typeof window === "undefined" || !navigator.geolocation) {
        toast.error("La geolocalisation n'est pas disponible sur cet appareil.");
        return;
      }

      setLocating(true);
      setLocationStatus("Recuperation de votre position...");

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const currentLat = position.coords.latitude;
          const currentLng = position.coords.longitude;
          setLat(currentLat.toFixed(6));
          setLng(currentLng.toFixed(6));
          if (!address.trim()) setAddress("Position actuelle du client");
          setAddressResolved(true);
          setLocationStatus("Position GPS recuperee. Le chauffeur pourra tracer l'itineraire.");
          toast.success("Position GPS ajoutee.");
          setLocating(false);
        },
        (error) => {
          const message = getGeolocationErrorMessage(error);
          setAddressResolved(false);
          setLocationStatus(message);
          toast.error(message);
          setLocating(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        },
      );
    } catch {
      const message = "Impossible de recuperer votre position.";
      setAddressResolved(false);
      setLocationStatus(message);
      toast.error(message);
      setLocating(false);
    }
  };

  return (
    <AuthGuard allowedRole="client">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Prendre rendez-vous
          </h1>
          <p className="text-muted-foreground">Reservez votre prochaine vidange</p>
        </div>

        {successMessage && (
          <div className="rounded-xl border border-success/40 bg-success/10 px-5 py-4 text-center font-semibold text-success">
            {successMessage}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Nouveau rendez-vous</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label>Type de service</Label>
                <Select value={service} onValueChange={setService}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un service" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(services).map(([value, item]) => (
                      <SelectItem key={value} value={value}>
                        {item.label} - ${item.price}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !date && "text-muted-foreground",
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "yyyy-MM-dd") : "Choisir une date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Heure</Label>
                  <Select value={time} onValueChange={setTime}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir une heure" />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        "08:00",
                        "09:00",
                        "10:00",
                        "11:00",
                        "12:00",
                        "14:00",
                        "15:00",
                        "16:00",
                        "17:00",
                      ].map((slot) => (
                        <SelectItem key={slot} value={slot}>
                          {slot}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Adresse d'intervention</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(event) => handleAddressChange(event.target.value)}
                  placeholder="Ex: Avenue Kasa-Vubu, quartier..., commune..., ville..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Instructions particulieres..."
                />
              </div>

              <div className="space-y-3 rounded-xl border bg-background/40 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Label>Localisation GPS</Label>
                    <p className="text-xs text-muted-foreground">
                      Position exacte du lieu d'intervention.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        runSafely(() => resolveAddressToCoordinates());
                      }}
                      disabled={geocoding || locating}
                      className={cn(
                        "inline-flex h-8 items-center justify-center gap-2 rounded-xl border border-input bg-card px-3 text-xs font-semibold shadow-sm transition-all hover:border-primary/60 hover:bg-secondary disabled:pointer-events-none disabled:opacity-50",
                      )}
                    >
                      {geocoding ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      Verifier adresse
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        runSafely(useCurrentLocation);
                      }}
                      disabled={locating || geocoding}
                      className={cn(
                        "inline-flex h-8 items-center justify-center gap-2 rounded-xl border border-input bg-card px-3 text-xs font-semibold shadow-sm transition-all hover:border-primary/60 hover:bg-secondary disabled:pointer-events-none disabled:opacity-50",
                      )}
                    >
                      {locating ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <LocateFixed className="h-4 w-4" />
                      )}
                      Ma position
                    </button>
                  </div>
                </div>

                {locationStatus && (
                  <div
                    className={cn(
                      "rounded-xl border px-3 py-2 text-sm",
                      addressResolved
                        ? "border-success/40 bg-success/10 text-success"
                        : "border-warning/40 bg-warning/10 text-warning",
                    )}
                  >
                    {locationStatus}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="lat">Latitude</Label>
                    <Input
                      id="lat"
                      value={lat}
                      onChange={(event) => setLat(event.target.value)}
                      inputMode="decimal"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lng">Longitude</Label>
                    <Input
                      id="lng"
                      value={lng}
                      onChange={(event) => setLng(event.target.value)}
                      inputMode="decimal"
                    />
                  </div>
                </div>

                <SimulatedMap
                  lat={Number(lat) || defaultPosition.lat}
                  lng={Number(lng) || defaultPosition.lng}
                  label={address || "Position intervention"}
                  className="h-48"
                />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Droplets className="mr-2 h-4 w-4" />
                )}
                {submitting ? "Demande en cours..." : "Demander le rendez-vous"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AuthGuard>
  );
}

async function geocodeAddress(address: string) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (apiKey && apiKey !== "TA_CLE_GOOGLE_MAPS") {
    try {
      const googleResult = await fetchGoogleGeocode({ address, apiKey });
      if (googleResult) return googleResult;
    } catch {
      // OpenStreetMap fallback below keeps the workflow usable if Google blocks Geocoding.
    }
  }

  return fetchOpenStreetMapGeocode(address);
}

async function fetchGoogleGeocode(input: {
  address?: string;
  lat?: number;
  lng?: number;
  apiKey: string;
}) {
  const params = new URLSearchParams({
    key: input.apiKey,
    language: "fr",
  });

  if (input.address) params.set("address", input.address);
  if (typeof input.lat === "number" && typeof input.lng === "number") {
    params.set("latlng", `${input.lat},${input.lng}`);
  }

  const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params}`);
  const data = await response.json();
  if (data?.status !== "OK") return null;

  const result = data?.results?.[0];
  const location = result?.geometry?.location;
  if (typeof location?.lat !== "number" || typeof location?.lng !== "number") return null;

  return {
    lat: location.lat,
    lng: location.lng,
    formatted: String(result.formatted_address ?? input.address ?? ""),
  };
}

async function fetchOpenStreetMapGeocode(address: string) {
  const params = new URLSearchParams({
    format: "jsonv2",
    q: address,
    limit: "1",
    addressdetails: "1",
    "accept-language": "fr",
  });

  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  const data = await response.json();
  const result = Array.isArray(data) ? data[0] : null;
  if (!result?.lat || !result?.lon) return null;

  return {
    lat: Number(result.lat),
    lng: Number(result.lon),
    formatted: String(result.display_name ?? address),
  };
}

function getGeolocationErrorMessage(error: GeolocationPositionError) {
  if (error.code === 1) return "Autorisez la position GPS dans le navigateur.";
  if (error.code === 3) return "La recuperation GPS a pris trop de temps. Reessayez.";
  if (error.code === 2) return "Position GPS indisponible.";
  return "Impossible de recuperer votre position.";
}
