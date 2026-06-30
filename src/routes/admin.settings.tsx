import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth-guard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  changeAdminPassword,
  getAdminSettings,
  updateAdminSettings,
} from "@/lib/api/backend.functions";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
});

function AdminSettings() {
  const [settingsForm, setSettingsForm] = useState(getEmptySettings());
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "" });

  const { data: settings } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => getAdminSettings(),
  });

  useEffect(() => {
    if (!settings) return;
    setSettingsForm({
      companyName: settings.companyName ?? "",
      contactEmail: settings.contactEmail ?? "",
      phone: settings.phone ?? "",
      address: settings.address ?? "",
      septicPrice: settings.septicPrice ?? "",
      greaseTrapPrice: settings.greaseTrapPrice ?? "",
      emailNotifications: settings.emailNotifications === "true",
      smsNotifications: settings.smsNotifications === "true",
      clientReminders: settings.clientReminders === "true",
    });
  }, [settings]);

  const saveSettings = useMutation({
    mutationFn: () => updateAdminSettings({ data: settingsForm }),
    onSuccess: () => toast.success("Parametres enregistres."),
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    },
  });

  const savePassword = useMutation({
    mutationFn: () => changeAdminPassword({ data: passwordForm }),
    onSuccess: () => {
      toast.success("Mot de passe admin modifie.");
      setPasswordForm({ currentPassword: "", newPassword: "" });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Modification impossible.");
    },
  });

  const handleSettingsSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveSettings.mutate();
  };

  const handlePasswordSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    savePassword.mutate();
  };

  return (
    <AuthGuard allowedRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Parametres</h1>
          <p className="text-muted-foreground">Configuration de l'application admin</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Entreprise et tarifs</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSettingsSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Nom de l'entreprise">
                  <Input
                    value={settingsForm.companyName}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, companyName: event.target.value })
                    }
                    required
                  />
                </FormField>
                <FormField label="Email de contact">
                  <Input
                    type="email"
                    value={settingsForm.contactEmail}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, contactEmail: event.target.value })
                    }
                    required
                  />
                </FormField>
                <FormField label="Telephone">
                  <Input
                    value={settingsForm.phone}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, phone: event.target.value })
                    }
                  />
                </FormField>
                <FormField label="Adresse">
                  <Input
                    value={settingsForm.address}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, address: event.target.value })
                    }
                  />
                </FormField>
                <FormField label="Tarif fosse septique">
                  <Input
                    value={settingsForm.septicPrice}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, septicPrice: event.target.value })
                    }
                  />
                </FormField>
                <FormField label="Tarif bac a graisse">
                  <Input
                    value={settingsForm.greaseTrapPrice}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, greaseTrapPrice: event.target.value })
                    }
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <SettingSwitch
                  title="Notifications email"
                  description="Recevoir les alertes par email"
                  checked={settingsForm.emailNotifications}
                  onCheckedChange={(checked) =>
                    setSettingsForm({ ...settingsForm, emailNotifications: checked })
                  }
                />
                <SettingSwitch
                  title="Notifications SMS"
                  description="Recevoir les alertes par SMS"
                  checked={settingsForm.smsNotifications}
                  onCheckedChange={(checked) =>
                    setSettingsForm({ ...settingsForm, smsNotifications: checked })
                  }
                />
                <SettingSwitch
                  title="Rappels clients"
                  description="Rappel 24h avant le RDV"
                  checked={settingsForm.clientReminders}
                  onCheckedChange={(checked) =>
                    setSettingsForm({ ...settingsForm, clientReminders: checked })
                  }
                />
              </div>

              <Button type="submit" disabled={saveSettings.isPending}>
                {saveSettings.isPending ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mot de passe administrateur</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Mot de passe actuel">
                  <Input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(event) =>
                      setPasswordForm({ ...passwordForm, currentPassword: event.target.value })
                    }
                    required
                  />
                </FormField>
                <FormField label="Nouveau mot de passe">
                  <Input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(event) =>
                      setPasswordForm({ ...passwordForm, newPassword: event.target.value })
                    }
                    required
                  />
                </FormField>
              </div>
              <Button type="submit" disabled={savePassword.isPending}>
                {savePassword.isPending ? "Modification..." : "Modifier le mot de passe"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AuthGuard>
  );
}

function getEmptySettings() {
  return {
    companyName: "",
    contactEmail: "",
    phone: "",
    address: "",
    septicPrice: "",
    greaseTrapPrice: "",
    emailNotifications: true,
    smsNotifications: false,
    clientReminders: true,
  };
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function SettingSwitch({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border bg-background/40 p-4">
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
