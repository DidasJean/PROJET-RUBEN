import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";

import { cn } from "@/lib/utils";

type GoogleMapsWindow = Window & {
  google?: {
    maps: {
      Map: new (element: HTMLElement, options: Record<string, unknown>) => GoogleMapInstance;
      Marker: new (options: Record<string, unknown>) => GoogleMarkerInstance;
      InfoWindow: new (options: Record<string, unknown>) => GoogleInfoWindowInstance;
      LatLngBounds: new () => GoogleBoundsInstance;
      DirectionsService: new () => GoogleDirectionsServiceInstance;
      DirectionsRenderer: new (options: Record<string, unknown>) => GoogleDirectionsRendererInstance;
      TravelMode: {
        DRIVING: string;
      };
    };
  };
  __rubensGoogleMapsPromise?: Promise<void>;
};

type GoogleMapInstance = {
  setCenter: (position: { lat: number; lng: number }) => void;
  setZoom: (zoom: number) => void;
  fitBounds: (bounds: GoogleBoundsInstance) => void;
};

type GoogleMarkerInstance = {
  setMap: (map: GoogleMapInstance | null) => void;
  addListener: (eventName: string, handler: () => void) => void;
};

type GoogleInfoWindowInstance = {
  open: (options: { anchor: GoogleMarkerInstance; map: GoogleMapInstance }) => void;
};

type GoogleBoundsInstance = {
  extend: (position: { lat: number; lng: number }) => void;
};

type GoogleDirectionsServiceInstance = {
  route: (
    request: Record<string, unknown>,
    callback: (result: unknown, status: string) => void,
  ) => void;
};

type GoogleDirectionsRendererInstance = {
  setMap: (map: GoogleMapInstance | null) => void;
  setDirections: (result: unknown) => void;
};

export type TrackingMarker = {
  id: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  status?: string;
};

export type TrackingDestination = {
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
};

export function GoogleTrackingMap({
  markers,
  selectedId,
  destination,
  className,
  onMarkerClick,
}: {
  markers: TrackingMarker[];
  selectedId?: string;
  destination?: TrackingDestination;
  className?: string;
  onMarkerClick?: (id: string) => void;
}) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const mapRef = useRef<HTMLDivElement | null>(null);
  const googleMapRef = useRef<GoogleMapInstance | null>(null);
  const googleMarkersRef = useRef<GoogleMarkerInstance[]>([]);
  const destinationMarkersRef = useRef<GoogleMarkerInstance[]>([]);
  const directionsRendererRef = useRef<GoogleDirectionsRendererInstance | null>(null);
  const [loadError, setLoadError] = useState("");
  const [routeError, setRouteError] = useState("");
  const [mapReady, setMapReady] = useState(false);

  const center = useMemo(() => markers[0] ?? { lat: 49.6116, lng: 6.1319 }, [markers]);

  useEffect(() => {
    if (!apiKey) return;
    if (!mapRef.current) return;

    let cancelled = false;
    setLoadError("");

    loadGoogleMaps(apiKey)
      .then(() => {
        if (cancelled || !mapRef.current) return;
        const win = window as GoogleMapsWindow;
        if (!win.google?.maps) throw new Error("Google Maps indisponible.");

        if (!googleMapRef.current) {
          googleMapRef.current = new win.google.maps.Map(mapRef.current, {
            center: { lat: center.lat, lng: center.lng },
            zoom: markers.length ? 12 : 10,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
            styles: darkMapStyles,
          });
        }

        if (!directionsRendererRef.current) {
          directionsRendererRef.current = createDirectionsRenderer(win);
          directionsRendererRef.current.setMap(googleMapRef.current);
        }

        if (!cancelled) setMapReady(true);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Impossible de charger Google Maps.");
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey, center.lat, center.lng, markers.length]);

  useEffect(() => {
    const win = window as GoogleMapsWindow;
    const map = googleMapRef.current;
    if (!mapReady || !map || !win.google?.maps) return;

    googleMarkersRef.current.forEach((marker) => marker.setMap(null));
    googleMarkersRef.current = [];

    if (markers.length === 0) return;

    const bounds = new win.google.maps.LatLngBounds();
    for (const markerData of markers) {
      const position = { lat: markerData.lat, lng: markerData.lng };
      bounds.extend(position);

      const marker = new win.google.maps.Marker({
        map,
        position,
        title: markerData.title,
        label: selectedId === markerData.id ? "D" : undefined,
      });
      const info = new win.google.maps.InfoWindow({
        content: `<div style="color:#0f172a;font-family:Arial,sans-serif;min-width:180px"><strong>${escapeHtml(markerData.title)}</strong><br/><span>${escapeHtml(markerData.subtitle)}</span></div>`,
      });
      marker.addListener("click", () => {
        info.open({ anchor: marker, map });
        onMarkerClick?.(markerData.id);
      });
      googleMarkersRef.current.push(marker);
    }

    if (markers.length === 1) {
      map.setCenter({ lat: markers[0].lat, lng: markers[0].lng });
      map.setZoom(15);
    } else {
      map.fitBounds(bounds);
    }
  }, [mapReady, markers, onMarkerClick, selectedId]);

  useEffect(() => {
    const selected = markers.find((marker) => marker.id === selectedId);
    const map = googleMapRef.current;
    if (!mapReady || !selected || !map) return;
    map.setCenter({ lat: selected.lat, lng: selected.lng });
    map.setZoom(16);
  }, [mapReady, markers, selectedId]);

  useEffect(() => {
    const win = window as GoogleMapsWindow;
    const map = googleMapRef.current;
    const selected = markers.find((marker) => marker.id === selectedId);
    if (!mapReady || !map || !win.google?.maps) return;

    destinationMarkersRef.current.forEach((marker) => marker.setMap(null));
    destinationMarkersRef.current = [];
    setRouteError("");

    if (!selected || !destination) {
      directionsRendererRef.current?.setMap(null);
      directionsRendererRef.current = null;
      return;
    }

    if (!directionsRendererRef.current) directionsRendererRef.current = createDirectionsRenderer(win);
    directionsRendererRef.current.setMap(map);

    const destinationPosition = { lat: destination.lat, lng: destination.lng };
    const clientMarker = new win.google.maps.Marker({
      map,
      position: destinationPosition,
      title: destination.title,
      label: "C",
    });
    const info = new win.google.maps.InfoWindow({
      content: `<div style="color:#0f172a;font-family:Arial,sans-serif;min-width:180px"><strong>${escapeHtml(destination.title)}</strong><br/><span>${escapeHtml(destination.subtitle)}</span></div>`,
    });
    clientMarker.addListener("click", () => info.open({ anchor: clientMarker, map }));
    destinationMarkersRef.current.push(clientMarker);

    const service = new win.google.maps.DirectionsService();
    service.route(
      {
        origin: { lat: selected.lat, lng: selected.lng },
        destination: destinationPosition,
        travelMode: win.google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === "OK" && result) {
          directionsRendererRef.current?.setDirections(result);
          return;
        }
        setRouteError("Impossible de tracer l'itineraire chauffeur-client.");
      },
    );
  }, [destination, mapReady, markers, selectedId]);

  return (
    <div
      className={cn("relative overflow-hidden rounded-xl border border-border bg-muted", className)}
    >
      {!apiKey ? (
        <MapMessage
          title="Cle Google Maps manquante"
          message="Ajoutez VITE_GOOGLE_MAPS_API_KEY dans le fichier .env puis redemarrez le serveur."
        />
      ) : loadError ? (
        <MapMessage title="Google Maps indisponible" message={loadError} />
      ) : (
        <>
          <div ref={mapRef} className="h-full min-h-[420px] w-full" />
          {markers.length === 0 && (
            <MapMessage
              title="Aucune position GPS"
              message="Les chauffeurs doivent activer le suivi GPS depuis leur espace."
            />
          )}
          {routeError && (
            <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-warning/40 bg-sidebar/90 p-3 text-sm text-warning shadow-lg shadow-black/20">
              {routeError}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MapMessage({ title, message }: { title: string; message: string }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-sidebar/80 p-6 text-center">
      <div className="max-w-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary">
          <MapPin className="h-5 w-5" />
        </div>
        <p className="mt-4 font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}

function createDirectionsRenderer(win: GoogleMapsWindow) {
  return new win.google!.maps.DirectionsRenderer({
    suppressMarkers: true,
    preserveViewport: true,
    polylineOptions: {
      strokeColor: "#38BDF8",
      strokeOpacity: 0.9,
      strokeWeight: 5,
    },
  });
}

function loadGoogleMaps(apiKey: string) {
  const win = window as GoogleMapsWindow;
  if (win.google?.maps) return Promise.resolve();
  if (win.__rubensGoogleMapsPromise) return win.__rubensGoogleMapsPromise;

  win.__rubensGoogleMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google Maps load failed"));
    document.head.appendChild(script);
  });

  return win.__rubensGoogleMapsPromise;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const darkMapStyles = [
  { elementType: "geometry", stylers: [{ color: "#1E293B" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#E2E8F0" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0F172A" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#334155" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#0F172A" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#2563EB" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#020617" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#172033" }] },
];
