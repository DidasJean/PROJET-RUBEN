import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, DollarSign, FileText } from "lucide-react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getPayments, updateAdminPaymentStatus } from "@/lib/api/backend.functions";
import type { PaymentStatus } from "@/lib/types";

export const Route = createFileRoute("/admin/payments")({
  component: AdminPayments,
});

function AdminPayments() {
  const queryClient = useQueryClient();
  const { data: payments = [] } = useQuery({
    queryKey: ["payments", "admin"],
    queryFn: () => getPayments(),
  });

  const updateStatus = useMutation({
    mutationFn: ({ appointmentId, status }: { appointmentId: string; status: PaymentStatus }) =>
      updateAdminPaymentStatus({ data: { appointmentId, status } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["payments", "admin"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast.success("Statut de paiement mis a jour.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Mise a jour impossible.");
    },
  });

  const paid = payments.filter((payment) => payment.paymentStatus === "paid");
  const partial = payments.filter((payment) => payment.paymentStatus === "partial");
  const unpaid = payments.filter((payment) => payment.paymentStatus === "unpaid");
  const totalPaid = paid.reduce((sum, payment) => sum + payment.price, 0);
  const totalPending = [...partial, ...unpaid].reduce((sum, payment) => sum + payment.price, 0);

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
            Gestion des paiements
          </h1>
          <p className="text-muted-foreground">Suivi des factures, recouvrements et recus</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <PaymentStat title="Total paye" value={`$${totalPaid}`} icon={DollarSign} />
          <PaymentStat title="A encaisser" value={`$${totalPending}`} icon={CreditCard} />
          <PaymentStat title="Factures" value={payments.length} icon={FileText} />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Factures</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Client</th>
                    <th className="pb-2 text-left font-medium">Service</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Montant</th>
                    <th className="pb-2 text-left font-medium">Statut</th>
                    <th className="pb-2 text-left font-medium">Modifier</th>
                    <th className="pb-2 text-left font-medium">Recu</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{payment.clientName}</td>
                      <td className="py-3">{payment.service}</td>
                      <td className="py-3">{payment.date}</td>
                      <td className="py-3">${payment.price}</td>
                      <td className="py-3">
                        <StatusBadge status={payment.paymentStatus} />
                      </td>
                      <td className="py-3">
                        <Select
                          value={payment.paymentStatus}
                          onValueChange={(status) =>
                            updateStatus.mutate({
                              appointmentId: payment.id,
                              status: status as PaymentStatus,
                            })
                          }
                          disabled={updateStatus.isPending}
                        >
                          <SelectTrigger className="h-9 w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="paid">Paye</SelectItem>
                            <SelectItem value="partial">Partiel</SelectItem>
                            <SelectItem value="unpaid">Non paye</SelectItem>
                            <SelectItem value="refunded">Rembourse</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toast.info("Generation de recu a connecter au PDF.")}
                        >
                          <FileText className="h-3 w-3" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-muted-foreground">
                        Aucun paiement enregistre.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AuthGuard>
  );
}

function PaymentStat({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  icon: typeof DollarSign;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
          <Icon className="h-8 w-8 text-primary" />
        </div>
      </CardContent>
    </Card>
  );
}
