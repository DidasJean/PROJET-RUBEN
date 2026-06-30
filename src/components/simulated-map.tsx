import { MapPin, Navigation } from "lucide-react";
import { cn } from "@/lib/utils";

interface SimulatedMapProps {
  lat: number;
  lng: number;
  label?: string;
  className?: string;
  markers?: Array<{ lat: number; lng: number; label?: string; color?: string }>;
}

export function SimulatedMap({ lat, lng, label, className, markers }: SimulatedMapProps) {
  const mapUrl = `https://www.google.com/maps?q=${lat},${lng}&z=12&output=embed`;
  const markerCount = 1 + (markers?.length ?? 0);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl border bg-card shadow-lg shadow-black/20",
        className,
      )}
    >
      <iframe
        title={label ? `Google Maps - ${label}` : "Google Maps"}
        src={mapUrl}
        className="absolute inset-0 h-full w-full border-0 opacity-90"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-background/90 to-transparent p-4">
        <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-sidebar/90 px-3 py-2 text-xs font-semibold text-foreground shadow-lg shadow-black/20">
          <MapPin className="h-4 w-4 text-primary" />
          <span>{label ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`}</span>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 rounded-xl border border-border bg-sidebar/90 px-3 py-2 text-xs text-muted-foreground shadow-lg shadow-black/20">
        <div className="flex items-center gap-2">
          <Navigation className="h-3.5 w-3.5 text-primary" />
          <span>Google Maps</span>
          <span className="text-border">|</span>
          <span>
            {markerCount} position{markerCount > 1 ? "s" : ""}
          </span>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 -z-10 flex min-h-[180px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <MapPin className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            {label ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
          </p>
        </div>
      </div>
    </div>
  );
}
