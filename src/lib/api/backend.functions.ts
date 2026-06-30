import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { AppointmentStatus, PaymentStatus, UserRole } from "@/lib/types";
import {
  assignAppointmentDriver,
  createTruck,
  createNotifications,
  createManagedUser,
  deleteManagedUser,
  getAdminNotifications,
  getAppSettings,
  getAppointment,
  getAppointments,
  getDb,
  getDriverTrackingRecords,
  getNotifications,
  getPublicUserById,
  getTrucks,
  getUsersByRole,
  resetUserPassword,
  rescheduleAppointment,
  setDriverActive,
  setTruckActive,
  updateTruck,
  updateDriverPosition,
  updateAppointmentPaymentStatus,
  updateCurrentUserProfile,
  updateAppSettings,
  updateInterventionReport,
  updateManagedUser,
} from "@/lib/server/db.server";
import { requireRole, requireUser } from "@/lib/server/auth.server";
import { verifyPassword } from "@/lib/server/password.server";
const roleSchema = z.enum(["admin", "client", "driver"]);
const managedRoleSchema = z.enum(["client", "driver"]);
const paymentStatusSchema = z.enum(["paid", "partial", "unpaid", "refunded"]);
const paymentMethodSchema = z.enum(["m_pesa", "afrimoney", "airtel_money", "orange_money", "visa"]);
const truckStatusSchema = z.enum(["available", "occupied", "maintenance"]);
const createId = () => globalThis.crypto.randomUUID();
const managedUserSchema = z.object({
  role: managedRoleSchema,
  name: z.string().trim().min(2, "Le nom est obligatoire."),
  email: z.string().trim().email("Email invalide."),
  phone: z.string().trim().min(1, "Le telephone est obligatoire."),
  address: z.string().trim().min(1, "L'adresse est obligatoire."),
  city: z.string().trim().min(1, "La ville est obligatoire."),
  password: z.string().min(1, "Le mot de passe est obligatoire.").optional(),
});
const truckSchema = z.object({
  name: z.string().trim().min(1, "Le nom du camion est obligatoire."),
  plateNumber: z.string().trim().min(1, "L'immatriculation est obligatoire."),
  model: z.string().trim().min(1, "Le modele est obligatoire."),
  capacity: z.string().trim().min(1, "La capacite est obligatoire."),
  status: truckStatusSchema,
  driverId: z
    .string()
    .optional()
    .transform((value) => (value?.trim() ? value : undefined)),
});
const profileSchema = z.object({
  name: z.string().trim().min(2, "Le nom est obligatoire."),
  email: z.string().trim().email("Email invalide."),
  phone: z.string().trim().min(1, "Le telephone est obligatoire."),
  address: z.string().trim().min(1, "L'adresse est obligatoire."),
  city: z.string().trim().min(1, "La ville est obligatoire."),
});
export const getUsersForRole = createServerFn({ method: "POST" })
  .inputValidator(z.object({ role: roleSchema }))
  .handler(async ({ data }) => {
    requireRole("admin");
    return getUsersByRole(data.role);
  });
export const createAdminUser = createServerFn({ method: "POST" })
  .inputValidator(managedUserSchema.required({ password: true }))
  .handler(async ({ data }) => {
    requireRole("admin");
    try {
      return createManagedUser(data);
    } catch (error) {
      throw normalizeSqliteError(error);
    }
  });
export const updateAdminUser = createServerFn({ method: "POST" })
  .inputValidator(
    managedUserSchema.extend({
      id: z.string().min(1),
      password: z
        .string()
        .optional()
        .transform((value) => (value?.trim() ? value : undefined)),
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    try {
      return updateManagedUser(data.id, data);
    } catch (error) {
      throw normalizeSqliteError(error);
    }
  });
export const setAdminDriverActive = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().min(1), active: z.boolean() }))
  .handler(async ({ data }) => {
    requireRole("admin");
    return setDriverActive(data.id, data.active);
  });
export const resetAdminUserPassword = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().min(1),
      password: z.string().min(1, "Le mot de passe est obligatoire."),
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    return resetUserPassword(data.id, data.password);
  });
export const deleteAdminUser = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().min(1), role: managedRoleSchema }))
  .handler(async ({ data }) => {
    requireRole("admin");
    return deleteManagedUser(data.id, data.role);
  });
export const getAdminTrucks = createServerFn({ method: "GET" }).handler(async () => {
  requireRole("admin");
  return getTrucks();
});
export const createAdminTruck = createServerFn({ method: "POST" })
  .inputValidator(truckSchema)
  .handler(async ({ data }) => {
    requireRole("admin");
    return createTruck(data);
  });
export const updateAdminTruck = createServerFn({ method: "POST" })
  .inputValidator(truckSchema.extend({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    requireRole("admin");
    return updateTruck(data.id, data);
  });
export const setAdminTruckActive = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().min(1), active: z.boolean() }))
  .handler(async ({ data }) => {
    requireRole("admin");
    return setTruckActive(data.id, data.active);
  });
export const getAdminDriverTracking = createServerFn({ method: "GET" }).handler(async () => {
  requireRole("admin");
  return getDriverTrackingRecords();
});
export const updateMyDriverPosition = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    }),
  )
  .handler(async ({ data }) => {
    const user = requireRole("driver");
    return updateDriverPosition(user.id, data.lat, data.lng);
  });
export const getAllAppointments = createServerFn({ method: "GET" }).handler(async () => {
  const user = requireUser();
  const appointments = getAppointments();
  if (user.role === "admin") return appointments;
  if (user.role === "client")
    return appointments.filter((appointment) => appointment.clientId === user.id);
  return appointments.filter((appointment) => appointment.driverId === user.id);
});
export const updateMyProfile = createServerFn({ method: "POST" })
  .inputValidator(profileSchema)
  .handler(async ({ data }) => {
    const user = requireUser();
    if (user.role === "admin") throw new Error("Profil admin non modifiable ici.");
    try {
      return updateCurrentUserProfile(user.id, data);
    } catch (error) {
      throw normalizeSqliteError(error);
    }
  });
export const getAppointmentById = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    const user = requireUser();
    const appointment = getAppointment(data.id);
    if (!appointment) return null;
    if (
      user.role === "admin" ||
      appointment.clientId === user.id ||
      appointment.driverId === user.id
    ) {
      return appointment;
    }
    throw new Error("Accès non autorisé.");
  });
export const getMyNotifications = createServerFn({ method: "GET" }).handler(async () => {
  const user = requireUser();
  return getNotifications(user.id);
});
export const getAdminNotificationList = createServerFn({ method: "GET" }).handler(async () => {
  requireRole("admin");
  return getAdminNotifications();
});
export const sendAdminNotification = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      audience: z.enum(["all", "clients", "drivers", "custom"]),
      userIds: z.array(z.string()).default([]),
      title: z.string().trim().min(1, "Le titre est obligatoire."),
      message: z.string().trim().min(1, "Le message est obligatoire."),
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    const recipients =
      data.audience === "all"
        ? [...getUsersByRole("client"), ...getUsersByRole("driver")]
        : data.audience === "clients"
          ? getUsersByRole("client")
          : data.audience === "drivers"
            ? getUsersByRole("driver")
            : data.userIds.map((id) => getPublicUserById(id)).filter((user) => user !== null);
    return createNotifications(
      recipients.map((user) => user.id),
      data.title,
      data.message,
    );
  });
export const getAdminDashboard = createServerFn({ method: "GET" }).handler(async () => {
  requireRole("admin");
  const users = {
    clients: getUsersByRole("client"),
    drivers: getUsersByRole("driver"),
  };
  const appointments = getAppointments();
  const paidRevenue = appointments
    .filter((appointment) => appointment.paymentStatus === "paid")
    .reduce((sum, appointment) => sum + appointment.price, 0);
  const today = new Date().toISOString().slice(0, 10);
  return {
    totalClients: users.clients.length,
    totalDrivers: users.drivers.length,
    totalAppointments: appointments.length,
    totalRevenue: paidRevenue,
    pending: appointments.filter((appointment) => appointment.status === "pending").length,
    todayAppointments: appointments.filter((appointment) => appointment.date === today),
    pendingAppointments: appointments.filter((appointment) => appointment.status === "pending"),
    monthlyInterventions: buildMonthlyInterventions(appointments),
  };
});
export const getClientDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const user = requireRole("client");
  const appointments = getAppointments().filter((appointment) => appointment.clientId === user.id);
  const upcoming = appointments.filter(
    (appointment) => appointment.status !== "completed" && appointment.status !== "cancelled",
  );
  const completed = appointments.filter((appointment) => appointment.status === "completed");
  const totalPaid = appointments
    .filter((appointment) => appointment.paymentStatus === "paid")
    .reduce((sum, appointment) => sum + appointment.price, 0);
  return { appointments, upcoming, completed, totalPaid };
});
export const getDriverDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const user = requireRole("driver");
  const appointments = getAppointments().filter((appointment) => appointment.driverId === user.id);
  const today = new Date().toISOString().slice(0, 10);
  return {
    appointments,
    todayAppointments: appointments.filter((appointment) => appointment.date === today),
    completedCount: appointments.filter((appointment) => appointment.status === "completed").length,
    inProgressCount: appointments.filter((appointment) =>
      ["en_route", "arrived", "in_progress"].includes(appointment.status),
    ).length,
  };
});
export const getPayments = createServerFn({ method: "GET" }).handler(async () => {
  const user = requireUser();
  const payments = getDb()
    .prepare(
      `
      SELECT
        rv.id,
        rv.client_id AS clientId,
        u.name AS clientName,
        u.email AS clientEmail,
        u.phone AS clientPhone,
        rv.service,
        rv.date,
        rv.time,
        rv.price,
        rv.payment_status AS paymentStatus,
        p.payment_method AS paymentMethod,
        p.payment_reference AS paymentReference,
        p.payer_number AS payerNumber,
        p.card_last4 AS cardLast4,
        p.paid_at AS paidAt,
        p.created_at AS invoiceCreatedAt
      FROM rendez_vous rv
      JOIN users u ON u.id = rv.client_id
      LEFT JOIN paiements p ON p.rendez_vous_id = rv.id
      WHERE ? = 'admin' OR rv.client_id = ?
      ORDER BY rv.date DESC, rv.time DESC
    `,
    )
    .all(user.role, user.id) as Array<Record<string, unknown>>;
  return payments.map((payment) => ({
    id: String(payment.id),
    clientId: String(payment.clientId),
    clientName: String(payment.clientName),
    clientEmail: String(payment.clientEmail ?? ""),
    clientPhone: String(payment.clientPhone ?? ""),
    service: String(payment.service),
    date: String(payment.date),
    time: String(payment.time),
    price: Number(payment.price),
    paymentStatus: String(payment.paymentStatus) as PaymentStatus,
    paymentMethod: payment.paymentMethod ? String(payment.paymentMethod) : "",
    paymentReference: payment.paymentReference ? String(payment.paymentReference) : "",
    payerNumber: payment.payerNumber ? String(payment.payerNumber) : "",
    cardLast4: payment.cardLast4 ? String(payment.cardLast4) : "",
    paidAt: payment.paidAt ? String(payment.paidAt) : "",
    invoiceCreatedAt: payment.invoiceCreatedAt ? String(payment.invoiceCreatedAt) : "",
  }));
});
export const getAdminClientHistory = createServerFn({ method: "POST" })
  .inputValidator(z.object({ clientId: z.string().min(1) }))
  .handler(async ({ data }) => {
    requireRole("admin");
    const client = getPublicUserById(data.clientId);
    if (!client || client.role !== "client") throw new Error("Client introuvable.");
    const appointments = getAppointments().filter(
      (appointment) => appointment.clientId === data.clientId,
    );
    return {
      client,
      appointments,
      totalAppointments: appointments.length,
      completed: appointments.filter((appointment) => appointment.status === "completed").length,
      totalPaid: appointments
        .filter((appointment) => appointment.paymentStatus === "paid")
        .reduce((sum, appointment) => sum + appointment.price, 0),
      unpaid: appointments.filter((appointment) => appointment.paymentStatus !== "paid").length,
    };
  });
export const getAdminSettings = createServerFn({ method: "GET" }).handler(async () => {
  requireRole("admin");
  return getAppSettings();
});
export const updateAdminSettings = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      companyName: z.string().trim().min(1),
      contactEmail: z.string().trim().email(),
      phone: z.string().trim(),
      address: z.string().trim(),
      septicPrice: z.string().trim(),
      greaseTrapPrice: z.string().trim(),
      emailNotifications: z.boolean(),
      smsNotifications: z.boolean(),
      clientReminders: z.boolean(),
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    return updateAppSettings({
      companyName: data.companyName,
      contactEmail: data.contactEmail,
      phone: data.phone,
      address: data.address,
      septicPrice: data.septicPrice,
      greaseTrapPrice: data.greaseTrapPrice,
      emailNotifications: String(data.emailNotifications),
      smsNotifications: String(data.smsNotifications),
      clientReminders: String(data.clientReminders),
    });
  });
export const changeAdminPassword = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      currentPassword: z.string().min(1, "Le mot de passe actuel est obligatoire."),
      newPassword: z.string().min(1, "Le nouveau mot de passe est obligatoire."),
    }),
  )
  .handler(async ({ data }) => {
    const user = requireRole("admin");
    const row = getDb()
      .prepare("SELECT password_hash, password_salt FROM users WHERE id = ?")
      .get(user.id) as
      | {
          password_hash: string;
          password_salt: string;
        }
      | undefined;
    if (
      !row ||
      !verifyPassword(data.currentPassword, String(row.password_salt), String(row.password_hash))
    ) {
      throw new Error("Mot de passe actuel incorrect.");
    }
    return resetUserPassword(user.id, data.newPassword);
  });
export const updateAdminPaymentStatus = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      appointmentId: z.string().min(1),
      status: paymentStatusSchema,
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    return updateAppointmentPaymentStatus(data.appointmentId, data.status);
  });
export const simulateClientPayment = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      appointmentId: z.string().min(1),
      method: paymentMethodSchema,
      phoneNumber: z.string().optional(),
      cardNumber: z.string().optional(),
      cardName: z.string().optional(),
      cardExpiry: z.string().optional(),
      cardCvv: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = requireRole("client");
    const appointment = getAppointment(data.appointmentId);
    if (!appointment || appointment.clientId !== user.id) throw new Error("Facture introuvable.");
    if (appointment.paymentStatus === "paid") throw new Error("Cette facture est deja payee.");
    if (data.method === "visa") {
      if (!data.cardNumber || !data.cardName || !data.cardExpiry || !data.cardCvv) {
        throw new Error("Veuillez completer les informations de carte.");
      }
    } else if (!data.phoneNumber) {
      throw new Error("Veuillez indiquer le numero de telephone.");
    }
    const reference = `PAY-${createId().slice(0, 8).toUpperCase()}`;
    const cardLast4 = data.method === "visa" ? data.cardNumber?.replace(/\s/g, "").slice(-4) : "";
    const updated = updateAppointmentPaymentStatus(data.appointmentId, "paid", {
      method: data.method,
      reference,
      payerNumber: data.method === "visa" ? undefined : data.phoneNumber,
      cardLast4,
    });
    createNotifications(
      [user.id],
      "Paiement confirme",
      `Votre paiement de $${appointment.price} pour ${appointment.service} a ete confirme. Reference ${reference}.`,
    );
    return { appointment: updated, reference };
  });
export const createAppointment = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      service: z.string().min(1),
      date: z.string().min(1),
      time: z.string().min(1),
      address: z.string().min(1),
      notes: z.string().optional(),
      price: z.number().min(0),
      lat: z.number().optional(),
      lng: z.number().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = requireRole("client");
    const id = createId();
    const database = getDb();

    database.exec("BEGIN IMMEDIATE");
    try {
      database
        .prepare(
          `
        INSERT INTO rendez_vous (id, client_id, service, date, time, status, notes, price, payment_status, address, lat, lng)
        VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, 'unpaid', ?, ?, ?)
      `,
        )
        .run(
          id,
          user.id,
          data.service,
          data.date,
          data.time,
          data.notes ?? "",
          data.price,
          data.address,
          data.lat ?? 49.6116,
          data.lng ?? 6.1319,
        );

      database
        .prepare(
          `
        INSERT INTO paiements (id, rendez_vous_id, client_id, amount, status)
        VALUES (?, ?, ?, ?, 'unpaid')
      `,
        )
        .run(createId(), id, user.id, data.price);

      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error instanceof Error ? error : new Error("Demande de rendez-vous impossible.");
    }

    return { id, success: true };
  });
export const createAdminAppointment = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      clientId: z.string().min(1),
      service: z.string().min(1),
      date: z.string().min(1),
      time: z.string().min(1),
      address: z.string().min(1),
      notes: z.string().optional(),
      price: z.number().min(0),
      lat: z.number().optional(),
      lng: z.number().optional(),
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    const client = getPublicUserById(data.clientId);
    if (!client || client.role !== "client") throw new Error("Client introuvable.");
    const id = createId();
    getDb()
      .prepare(
        `
      INSERT INTO rendez_vous (id, client_id, service, date, time, status, notes, price, payment_status, address, lat, lng)
      VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, 'unpaid', ?, ?, ?)
    `,
      )
      .run(
        id,
        data.clientId,
        data.service,
        data.date,
        data.time,
        data.notes ?? "",
        data.price,
        data.address,
        data.lat ?? 49.6116,
        data.lng ?? 6.1319,
      );
    getDb()
      .prepare(
        `
      INSERT INTO paiements (id, rendez_vous_id, client_id, amount, status)
      VALUES (?, ?, ?, ?, 'unpaid')
    `,
      )
      .run(createId(), id, data.clientId, data.price);
    return getAppointment(id);
  });
export const updateAppointmentStatus = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().min(1),
      status: z.enum([
        "pending",
        "confirmed",
        "en_route",
        "arrived",
        "in_progress",
        "completed",
        "cancelled",
      ]),
    }),
  )
  .handler(async ({ data }) => {
    const user = requireUser();
    const appointment = getAppointment(data.id);
    if (!appointment) throw new Error("Rendez-vous introuvable.");
    if (user.role !== "admin" && appointment.driverId !== user.id)
      throw new Error("Accès non autorisé.");
    const intervention = getDb()
      .prepare("SELECT id FROM interventions WHERE rendez_vous_id = ?")
      .get(data.id) as
      | {
          id: string;
        }
      | undefined;
    if (intervention) {
      getDb()
        .prepare(
          "UPDATE interventions SET status = ?, completed_at = CASE WHEN ? = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END WHERE id = ?",
        )
        .run(data.status, data.status, intervention.id);
    }
    getDb().prepare("UPDATE rendez_vous SET status = ? WHERE id = ?").run(data.status, data.id);
    return getAppointment(data.id);
  });
export const assignAdminAppointmentDriver = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      appointmentId: z.string().min(1),
      driverId: z.string().min(1),
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    return assignAppointmentDriver(data.appointmentId, data.driverId);
  });
export const rescheduleAdminAppointment = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      appointmentId: z.string().min(1),
      date: z.string().min(1),
      time: z.string().min(1),
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    return rescheduleAppointment(data.appointmentId, data.date, data.time);
  });
export const updateAdminInterventionReport = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      appointmentId: z.string().min(1),
      notes: z.string().trim(),
    }),
  )
  .handler(async ({ data }) => {
    requireRole("admin");
    return updateInterventionReport(data.appointmentId, data.notes);
  });
export const updateDriverInterventionReport = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      appointmentId: z.string().min(1),
      notes: z.string().trim(),
    }),
  )
  .handler(async ({ data }) => {
    const user = requireRole("driver");
    const appointment = getAppointment(data.appointmentId);
    if (!appointment || appointment.driverId !== user.id)
      throw new Error("Intervention introuvable.");
    return updateInterventionReport(data.appointmentId, data.notes);
  });
function buildMonthlyInterventions(
  appointments: Array<{
    date: string;
  }>,
) {
  const formatter = new Intl.DateTimeFormat("fr-FR", { month: "short" });
  const buckets = new Map<string, number>();
  for (const appointment of appointments) {
    const date = new Date(`${appointment.date}T00:00:00`);
    if (Number.isNaN(date.getTime())) continue;
    const label = formatter.format(date);
    buckets.set(label, (buckets.get(label) ?? 0) + 1);
  }
  return Array.from(buckets.entries()).map(([name, interventions]) => ({ name, interventions }));
}
function normalizeSqliteError(error: unknown) {
  if (error instanceof Error && error.message.includes("UNIQUE constraint failed: users.email")) {
    return new Error("Cet email est deja utilise.");
  }
  return error instanceof Error ? error : new Error("Operation impossible.");
}
export type BackendUserRole = UserRole;
export type BackendAppointmentStatus = AppointmentStatus;
export type BackendPaymentStatus = PaymentStatus;
