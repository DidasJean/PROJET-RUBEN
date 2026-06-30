import { cn } from "@/lib/utils";

const statusConfig: Record<string, { label: string; classes: string }> = {
  pending: { label: "En attente", classes: "border-warning/35 bg-warning/12 text-warning" },
  confirmed: { label: "Confirme", classes: "border-primary/35 bg-primary/12 text-blue-300" },
  en_route: { label: "En route", classes: "border-primary/35 bg-primary/12 text-blue-300" },
  arrived: { label: "Arrive sur site", classes: "border-primary/35 bg-primary/12 text-blue-300" },
  in_progress: { label: "En cours", classes: "border-warning/35 bg-warning/12 text-warning" },
  completed: { label: "Termine", classes: "border-success/35 bg-success/12 text-success" },
  cancelled: { label: "Annule", classes: "border-danger/35 bg-danger/12 text-danger" },
  paid: { label: "Paye", classes: "border-success/35 bg-success/12 text-success" },
  partial: { label: "Partiel", classes: "border-primary/35 bg-primary/12 text-blue-300" },
  unpaid: { label: "Non paye", classes: "border-warning/35 bg-warning/12 text-warning" },
  refunded: { label: "Rembourse", classes: "border-slate-500/40 bg-slate-500/15 text-slate-300" },
  available: { label: "Disponible", classes: "border-success/35 bg-success/12 text-success" },
  occupied: { label: "Occupe", classes: "border-primary/35 bg-primary/12 text-blue-300" },
  maintenance: { label: "Maintenance", classes: "border-warning/35 bg-warning/12 text-warning" },
  active: { label: "Actif", classes: "border-success/35 bg-success/12 text-success" },
  inactive: { label: "Inactif", classes: "border-danger/35 bg-danger/12 text-danger" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const config = statusConfig[status] ?? {
    label: status,
    classes: "bg-muted text-muted-foreground",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        config.classes,
        className,
      )}
    >
      {config.label}
    </span>
  );
}
