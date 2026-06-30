import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Download, FileText, Printer } from "lucide-react";
import { useState, type FormEvent } from "react";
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
import { getPayments, simulateClientPayment } from "@/lib/api/backend.functions";
import airtelLogo from "@/assets/payment-airtel.png";
import afrimoneyLogo from "@/assets/payment-afrimoney.png";
import mpesaLogo from "@/assets/payment-mpesa.png";
import orangeLogo from "@/assets/payment-orange.png";
import visaLogo from "@/assets/payment-visa.png";

type PaymentMethod = "m_pesa" | "afrimoney" | "airtel_money" | "orange_money" | "visa";
type Invoice = Awaited<ReturnType<typeof getPayments>>[number];

const paymentMethods: Array<{
  id: PaymentMethod;
  label: string;
  logo: string;
  logoClassName?: string;
}> = [
  { id: "m_pesa", label: "M-Pesa", logo: mpesaLogo },
  { id: "afrimoney", label: "Afrimoney", logo: afrimoneyLogo },
  { id: "airtel_money", label: "Airtel Money", logo: airtelLogo },
  { id: "orange_money", label: "Orange Money", logo: orangeLogo },
  { id: "visa", label: "Visa", logo: visaLogo, logoClassName: "object-contain p-3" },
];

const paymentMethodLabels: Record<PaymentMethod, string> = {
  m_pesa: "M-Pesa",
  afrimoney: "Afrimoney",
  airtel_money: "Airtel Money",
  orange_money: "Orange Money",
  visa: "Visa",
};

export const Route = createFileRoute("/client/payments")({
  component: ClientPayments,
});

function ClientPayments() {
  const queryClient = useQueryClient();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoiceToView, setInvoiceToView] = useState<Invoice | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("m_pesa");
  const [form, setForm] = useState(getEmptyPaymentForm());
  const [lastReference, setLastReference] = useState("");

  const { data: invoices = [] } = useQuery({
    queryKey: ["payments", "client"],
    queryFn: () => getPayments(),
  });

  const payInvoice = useMutation({
    mutationFn: () => {
      if (!selectedInvoice) throw new Error("Facture introuvable.");
      return simulateClientPayment({
        data: {
          appointmentId: selectedInvoice.id,
          method,
          phoneNumber: form.phoneNumber,
          cardNumber: form.cardNumber,
          cardName: form.cardName,
          cardExpiry: form.cardExpiry,
          cardCvv: form.cardCvv,
        },
      });
    },
    onSuccess: async (result) => {
      const paidInvoice = selectedInvoice
        ? ({
            ...selectedInvoice,
            paymentStatus: "paid",
            paymentMethod: method,
            paymentReference: result.reference,
            payerNumber: method === "visa" ? "" : form.phoneNumber,
            cardLast4: method === "visa" ? form.cardNumber.replace(/\s/g, "").slice(-4) : "",
            paidAt: new Date().toLocaleString("fr-FR"),
          } as Invoice)
        : null;

      await queryClient.invalidateQueries({ queryKey: ["payments", "client"] });
      await queryClient.invalidateQueries({ queryKey: ["client-dashboard"] });
      setLastReference(result.reference);
      if (paidInvoice) {
        setInvoiceToView(paidInvoice);
        setInvoiceOpen(true);
      }
      toast.success(`Paiement confirme. Facture generee. Reference ${result.reference}`);
      setPaymentOpen(false);
      setForm(getEmptyPaymentForm());
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Paiement impossible.");
    },
  });

  const totalPaid = invoices
    .filter((invoice) => invoice.paymentStatus === "paid")
    .reduce((sum, invoice) => sum + invoice.price, 0);
  const totalDue = invoices
    .filter((invoice) => invoice.paymentStatus !== "paid" && invoice.paymentStatus !== "refunded")
    .reduce((sum, invoice) => sum + invoice.price, 0);

  const openPayment = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setMethod("m_pesa");
    setForm(getEmptyPaymentForm());
    setPaymentOpen(true);
  };

  const openInvoice = (invoice: Invoice) => {
    setInvoiceToView(invoice);
    setInvoiceOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    payInvoice.mutate();
  };

  return (
    <AuthGuard allowedRole="client">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Paiements</h1>
          <p className="text-muted-foreground">Reglez vos factures avec un paiement simule</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <PaymentTotal title="Total paye" value={`$${totalPaid}`} />
          <PaymentTotal title="Restant du" value={`$${totalDue}`} />
          <PaymentTotal title="Factures" value={invoices.length} />
        </div>

        {lastReference && (
          <div className="rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success">
            Dernier paiement confirme. Reference :{" "}
            <span className="font-semibold">{lastReference}</span>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Factures</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Service</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Montant</th>
                    <th className="pb-2 text-left font-medium">Statut</th>
                    <th className="pb-2 text-left font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((invoice) => (
                    <tr key={invoice.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{invoice.service}</td>
                      <td className="py-3">{invoice.date}</td>
                      <td className="py-3">${invoice.price}</td>
                      <td className="py-3">
                        <StatusBadge status={invoice.paymentStatus} />
                      </td>
                      <td className="py-3">
                        {invoice.paymentStatus !== "paid" &&
                        invoice.paymentStatus !== "refunded" ? (
                          <Button size="sm" onClick={() => openPayment(invoice)}>
                            <CreditCard className="mr-1 h-3 w-3" /> Payer
                          </Button>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => openInvoice(invoice)}>
                            <FileText className="mr-1 h-3 w-3" /> Facture
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-muted-foreground">
                        Aucune facture enregistree.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
          <DialogContent className="border-border bg-card sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>Mode de paiement</DialogTitle>
              <DialogDescription>
                Facture {selectedInvoice?.service} - ${selectedInvoice?.price}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {paymentMethods.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMethod(item.id)}
                    className={`rounded-xl border p-5 text-center transition-all hover:border-primary hover:bg-primary/10 ${
                      method === item.id
                        ? "border-primary bg-primary/15 shadow-lg shadow-primary/15"
                        : "border-border bg-background/40"
                    }`}
                  >
                    <div className="mx-auto flex h-20 w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-white">
                      <img
                        src={item.logo}
                        alt={item.label}
                        className={item.logoClassName ?? "h-full w-full object-contain"}
                      />
                    </div>
                    <p className="mt-4 font-semibold">{item.label}</p>
                  </button>
                ))}
              </div>

              {method === "visa" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Nom sur la carte">
                    <Input
                      value={form.cardName}
                      onChange={(event) => setForm({ ...form, cardName: event.target.value })}
                      placeholder="DIDAS K."
                      required
                    />
                  </FormField>
                  <FormField label="Numero de carte">
                    <Input
                      value={form.cardNumber}
                      onChange={(event) => setForm({ ...form, cardNumber: event.target.value })}
                      placeholder="4242 4242 4242 4242"
                      inputMode="numeric"
                      required
                    />
                  </FormField>
                  <FormField label="Expiration">
                    <Input
                      value={form.cardExpiry}
                      onChange={(event) => setForm({ ...form, cardExpiry: event.target.value })}
                      placeholder="12/28"
                      required
                    />
                  </FormField>
                  <FormField label="CVV">
                    <Input
                      value={form.cardCvv}
                      onChange={(event) => setForm({ ...form, cardCvv: event.target.value })}
                      placeholder="123"
                      inputMode="numeric"
                      required
                    />
                  </FormField>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Numero de telephone">
                    <Input
                      value={form.phoneNumber}
                      onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })}
                      placeholder="+243 000 000 000"
                      inputMode="tel"
                      required
                    />
                  </FormField>
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPaymentOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" className="min-w-48" disabled={payInvoice.isPending}>
                  {payInvoice.isPending ? "Traitement..." : "Confirmer paiement"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={invoiceOpen} onOpenChange={setInvoiceOpen}>
          <DialogContent className="border-border bg-card sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>Facture de paiement</DialogTitle>
              <DialogDescription>Facture generee apres confirmation du paiement.</DialogDescription>
            </DialogHeader>

            {invoiceToView && <InvoicePreview invoice={invoiceToView} />}

            <DialogFooter className="gap-2 sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => invoiceToView && downloadInvoice(invoiceToView)}
              >
                <Download className="mr-2 h-4 w-4" />
                Telecharger
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setInvoiceOpen(false)}>
                  Fermer
                </Button>
                <Button type="button" onClick={() => invoiceToView && printInvoice(invoiceToView)}>
                  <Printer className="mr-2 h-4 w-4" />
                  Imprimer
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
}

function getEmptyPaymentForm() {
  return {
    phoneNumber: "",
    cardNumber: "",
    cardName: "",
    cardExpiry: "",
    cardCvv: "",
  };
}

function PaymentTotal({ title, value }: { title: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="mt-1 text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function InvoicePreview({ invoice }: { invoice: Invoice }) {
  const method = getInvoicePaymentMethod(invoice);
  const reference = getInvoiceReference(invoice);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background">
      <div className="border-b border-border bg-primary/10 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Ruben's SARL</p>
            <h3 className="mt-1 text-2xl font-bold">Facture</h3>
            <p className="mt-1 text-sm text-muted-foreground">Service de vidange professionnel</p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="text-muted-foreground">Reference</p>
            <p className="font-semibold">{reference}</p>
            <p className="mt-2 text-muted-foreground">Date paiement</p>
            <p className="font-medium">{invoice.paidAt || "Paiement confirme"}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-6 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">Facture a</p>
          <p className="mt-2 font-semibold">{invoice.clientName}</p>
          <p className="text-sm text-muted-foreground">{invoice.clientEmail}</p>
          <p className="text-sm text-muted-foreground">{invoice.clientPhone}</p>
        </div>
        <div className="md:text-right">
          <p className="text-sm font-semibold text-muted-foreground">Paiement</p>
          <p className="mt-2 font-semibold">{method}</p>
          <p className="text-sm text-muted-foreground">
            {invoice.cardLast4
              ? `Carte terminee par ${invoice.cardLast4}`
              : invoice.payerNumber || "Reference paiement enregistree"}
          </p>
          <StatusBadge status={invoice.paymentStatus} />
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground">
              <tr>
                <th className="p-3 text-left font-medium">Service</th>
                <th className="p-3 text-left font-medium">Date</th>
                <th className="p-3 text-left font-medium">Heure</th>
                <th className="p-3 text-right font-medium">Montant</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-3 font-medium">{invoice.service}</td>
                <td className="p-3">{invoice.date}</td>
                <td className="p-3">{invoice.time}</td>
                <td className="p-3 text-right font-semibold">${invoice.price}</td>
              </tr>
            </tbody>
            <tfoot className="border-t border-border bg-muted/20">
              <tr>
                <td colSpan={3} className="p-3 text-right font-semibold">
                  Total paye
                </td>
                <td className="p-3 text-right text-lg font-bold">${invoice.price}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

function getInvoicePaymentMethod(invoice: Invoice) {
  const method = invoice.paymentMethod as PaymentMethod;
  return paymentMethodLabels[method] ?? invoice.paymentMethod ?? "Paiement";
}

function getInvoiceReference(invoice: Invoice) {
  return invoice.paymentReference || `FAC-${invoice.id.slice(0, 8).toUpperCase()}`;
}

function downloadInvoice(invoice: Invoice) {
  const blob = new Blob([buildInvoiceHtml(invoice)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${getInvoiceReference(invoice)}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function printInvoice(invoice: Invoice) {
  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    toast.error("Impossible d'ouvrir la fenetre d'impression.");
    return;
  }
  printWindow.document.write(buildInvoiceHtml(invoice, true));
  printWindow.document.close();
  printWindow.focus();
}

function buildInvoiceHtml(invoice: Invoice, autoPrint = false) {
  const reference = escapeHtml(getInvoiceReference(invoice));
  const method = escapeHtml(getInvoicePaymentMethod(invoice));
  const paidAt = escapeHtml(invoice.paidAt || "Paiement confirme");
  const clientName = escapeHtml(invoice.clientName);
  const clientEmail = escapeHtml(invoice.clientEmail);
  const clientPhone = escapeHtml(invoice.clientPhone);
  const service = escapeHtml(invoice.service);
  const date = escapeHtml(invoice.date);
  const time = escapeHtml(invoice.time);
  const paymentDetail = escapeHtml(
    invoice.cardLast4
      ? `Carte terminee par ${invoice.cardLast4}`
      : invoice.payerNumber || "Reference paiement enregistree",
  );

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${reference}</title>
  <style>
    body { margin: 0; font-family: Arial, sans-serif; color: #0f172a; background: #f8fafc; }
    .invoice { max-width: 820px; margin: 32px auto; background: white; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }
    .header { display: flex; justify-content: space-between; gap: 24px; padding: 32px; background: #eff6ff; border-bottom: 1px solid #dbeafe; }
    .brand { color: #2563eb; font-weight: 700; }
    h1 { margin: 8px 0; font-size: 34px; }
    .muted { color: #64748b; font-size: 14px; }
    .section { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 28px 32px; }
    .right { text-align: right; }
    table { width: calc(100% - 64px); margin: 0 32px 32px; border-collapse: collapse; border: 1px solid #e2e8f0; }
    th, td { padding: 14px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { background: #f1f5f9; color: #475569; font-weight: 600; }
    .amount { text-align: right; font-weight: 700; }
    .total td { background: #f8fafc; font-size: 18px; font-weight: 700; }
    @media print { body { background: white; } .invoice { margin: 0; border: none; border-radius: 0; } }
  </style>
</head>
<body>
  <main class="invoice">
    <div class="header">
      <div>
        <div class="brand">Ruben's SARL</div>
        <h1>Facture</h1>
        <div class="muted">Service de vidange professionnel</div>
      </div>
      <div class="right">
        <div class="muted">Reference</div>
        <strong>${reference}</strong>
        <div class="muted" style="margin-top:12px;">Date paiement</div>
        <strong>${paidAt}</strong>
      </div>
    </div>
    <div class="section">
      <div>
        <div class="muted">Facture a</div>
        <p><strong>${clientName}</strong><br />${clientEmail}<br />${clientPhone}</p>
      </div>
      <div class="right">
        <div class="muted">Paiement</div>
        <p><strong>${method}</strong><br />${paymentDetail}<br />Statut : paye</p>
      </div>
    </div>
    <table>
      <thead>
        <tr><th>Service</th><th>Date</th><th>Heure</th><th class="amount">Montant</th></tr>
      </thead>
      <tbody>
        <tr><td>${service}</td><td>${date}</td><td>${time}</td><td class="amount">$${invoice.price}</td></tr>
      </tbody>
      <tfoot>
        <tr class="total"><td colspan="3" class="amount">Total paye</td><td class="amount">$${invoice.price}</td></tr>
      </tfoot>
    </table>
  </main>
  ${autoPrint ? "<script>window.print();</script>" : ""}
</body>
</html>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
