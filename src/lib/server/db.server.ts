import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import type {
  Appointment,
  DriverTrackingRecord,
  Notification,
  TruckRecord,
  TruckStatus,
  User,
  UserRole,
} from "@/lib/types";
import { hashPassword } from "./password.server";

const dbPath = join(process.cwd(), ".data", "rubens.sqlite");

let db: DatabaseSync | null = null;

export function getDb() {
  if (!db) {
    const dir = dirname(dbPath);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    db = new DatabaseSync(dbPath);
    db.exec("PRAGMA foreign_keys = ON;");
    migrate(db);
    seedInitialAdmin(db);
  }
  return db;
}

function migrate(database: DatabaseSync) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK(role IN ('admin', 'client', 'driver')),
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      avatar TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS chauffeurs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS rendez_vous (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      service TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      price REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      address TEXT NOT NULL DEFAULT '',
      lat REAL NOT NULL DEFAULT 49.6116,
      lng REAL NOT NULL DEFAULT 6.1319,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS interventions (
      id TEXT PRIMARY KEY,
      rendez_vous_id TEXT NOT NULL UNIQUE REFERENCES rendez_vous(id) ON DELETE CASCADE,
      chauffeur_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      started_at TEXT,
      completed_at TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS paiements (
      id TEXT PRIMARY KEY,
      rendez_vous_id TEXT NOT NULL REFERENCES rendez_vous(id) ON DELETE CASCADE,
      client_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'unpaid',
      method TEXT,
      paid_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS positions_chauffeurs (
      id TEXT PRIMARY KEY,
      chauffeur_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS camions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      plate_number TEXT NOT NULL UNIQUE,
      model TEXT NOT NULL DEFAULT '',
      capacity TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available', 'occupied', 'maintenance')),
      driver_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  ensurePaymentColumns(database);
  seedDefaultSettings(database);
}

function ensurePaymentColumns(database: DatabaseSync) {
  const columns = database.prepare("PRAGMA table_info(paiements)").all() as Array<{ name: string }>;
  const names = new Set(columns.map((column) => column.name));
  const additions: Record<string, string> = {
    payment_method: "ALTER TABLE paiements ADD COLUMN payment_method TEXT",
    payment_reference: "ALTER TABLE paiements ADD COLUMN payment_reference TEXT",
    payer_number: "ALTER TABLE paiements ADD COLUMN payer_number TEXT",
    card_last4: "ALTER TABLE paiements ADD COLUMN card_last4 TEXT",
  };

  for (const [column, statement] of Object.entries(additions)) {
    if (!names.has(column)) database.exec(statement);
  }
}

function seedInitialAdmin(database: DatabaseSync) {
  const existing = database
    .prepare("SELECT id FROM users WHERE email = ?")
    .get("admin@rubens.com") as { id: string } | undefined;

  if (existing) return;

  const password = hashPassword("Admin@12345");
  database
    .prepare(
      `
    INSERT INTO users (id, name, email, phone, role, password_hash, password_salt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `,
    )
    .run(
      randomUUID(),
      "Administrateur Ruben",
      "admin@rubens.com",
      "",
      "admin",
      password.hash,
      password.salt,
    );
}

function seedDefaultSettings(database: DatabaseSync) {
  const defaults: Record<string, string> = {
    companyName: "Ruben's SARL",
    contactEmail: "contact@rubens-sarl.lu",
    phone: "+352 123 456 789",
    address: "1 Rue du Commerce, Luxembourg",
    septicPrice: "250",
    greaseTrapPrice: "180",
    emailNotifications: "true",
    smsNotifications: "false",
    clientReminders: "true",
  };

  const statement = database.prepare(
    "INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)",
  );
  for (const [key, value] of Object.entries(defaults)) statement.run(key, value);
}

export function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    phone: String(row.phone ?? ""),
    role: String(row.role) as UserRole,
    avatar: row.avatar ? String(row.avatar) : undefined,
    address: row.address ? String(row.address) : undefined,
    city: row.city ? String(row.city) : undefined,
    active: row.active === undefined ? undefined : Boolean(row.active),
  };
}

export function getPublicUserById(id: string): User | null {
  const row = getDb()
    .prepare(
      `
    SELECT u.id, u.name, u.email, u.phone, u.role, u.avatar,
      COALESCE(c.address, ch.address, '') AS address,
      COALESCE(c.city, ch.city, '') AS city,
      ch.active AS active
    FROM users u
    LEFT JOIN clients c ON c.user_id = u.id
    LEFT JOIN chauffeurs ch ON ch.user_id = u.id
    WHERE u.id = ?
  `,
    )
    .get(id) as Record<string, unknown> | undefined;

  return row ? mapUser(row) : null;
}

export function getUsersByRole(role: UserRole): User[] {
  const rows = getDb()
    .prepare(
      `
    SELECT u.id, u.name, u.email, u.phone, u.role, u.avatar,
      COALESCE(c.address, ch.address, '') AS address,
      COALESCE(c.city, ch.city, '') AS city,
      ch.active AS active
    FROM users u
    LEFT JOIN clients c ON c.user_id = u.id
    LEFT JOIN chauffeurs ch ON ch.user_id = u.id
    WHERE u.role = ?
    ORDER BY u.created_at DESC
  `,
    )
    .all(role) as Array<Record<string, unknown>>;

  return rows.map(mapUser);
}

type ManagedUserRole = Extract<UserRole, "client" | "driver">;

type ManagedUserInput = {
  role: ManagedUserRole;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  password?: string;
};

export function createManagedUser(input: ManagedUserInput): User {
  const database = getDb();
  const id = randomUUID();
  const profileId = randomUUID();
  const password = hashPassword(input.password ?? "");
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const address = input.address.trim();
  const city = input.city.trim();

  database.exec("BEGIN IMMEDIATE");
  try {
    database
      .prepare(
        `
      INSERT INTO users (id, name, email, phone, role, password_hash, password_salt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
      )
      .run(id, name, email, phone, input.role, password.hash, password.salt);

    if (input.role === "client") {
      database
        .prepare("INSERT INTO clients (id, user_id, address, city) VALUES (?, ?, ?, ?)")
        .run(profileId, id, address, city);
    } else {
      database
        .prepare(
          "INSERT INTO chauffeurs (id, user_id, address, city, active) VALUES (?, ?, ?, ?, 1)",
        )
        .run(profileId, id, address, city);
    }

    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  const user = getPublicUserById(id);
  if (!user) throw new Error("Utilisateur cree mais introuvable.");
  return user;
}

export function updateManagedUser(
  id: string,
  input: Omit<ManagedUserInput, "password"> & { password?: string },
) {
  const database = getDb();
  const existing = database.prepare("SELECT id, role FROM users WHERE id = ?").get(id) as
    | { id: string; role: UserRole }
    | undefined;

  if (!existing) throw new Error("Utilisateur introuvable.");
  if (existing.role !== input.role) throw new Error("Role utilisateur incoherent.");

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const address = input.address.trim();
  const city = input.city.trim();

  database.exec("BEGIN IMMEDIATE");
  try {
    if (input.password) {
      const password = hashPassword(input.password);
      database
        .prepare(
          `
        UPDATE users
        SET name = ?, email = ?, phone = ?, password_hash = ?, password_salt = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
        )
        .run(name, email, phone, password.hash, password.salt, id);
    } else {
      database
        .prepare(
          `
        UPDATE users
        SET name = ?, email = ?, phone = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
        )
        .run(name, email, phone, id);
    }

    if (input.role === "client") {
      database
        .prepare("UPDATE clients SET address = ?, city = ? WHERE user_id = ?")
        .run(address, city, id);
    } else {
      database
        .prepare("UPDATE chauffeurs SET address = ?, city = ? WHERE user_id = ?")
        .run(address, city, id);
    }

    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  const user = getPublicUserById(id);
  if (!user) throw new Error("Utilisateur modifie mais introuvable.");
  return user;
}

export function updateCurrentUserProfile(
  id: string,
  input: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
  },
) {
  const database = getDb();
  const existing = database.prepare("SELECT id, role FROM users WHERE id = ?").get(id) as
    | { id: string; role: UserRole }
    | undefined;

  if (!existing) throw new Error("Utilisateur introuvable.");
  if (existing.role === "admin") throw new Error("Profil admin non modifiable ici.");

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const address = input.address.trim();
  const city = input.city.trim();

  database.exec("BEGIN IMMEDIATE");
  try {
    database
      .prepare(
        `
        UPDATE users
        SET name = ?, email = ?, phone = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      )
      .run(name, email, phone, id);

    if (existing.role === "client") {
      database
        .prepare("UPDATE clients SET address = ?, city = ? WHERE user_id = ?")
        .run(address, city, id);
    } else if (existing.role === "driver") {
      database
        .prepare("UPDATE chauffeurs SET address = ?, city = ? WHERE user_id = ?")
        .run(address, city, id);
    }

    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  const user = getPublicUserById(id);
  if (!user) throw new Error("Utilisateur modifie mais introuvable.");
  return user;
}

export function deleteManagedUser(id: string, role: ManagedUserRole) {
  const user = getPublicUserById(id);
  if (!user) throw new Error("Utilisateur introuvable.");
  if (user.role !== role) throw new Error("Role utilisateur incoherent.");

  const result = getDb().prepare("DELETE FROM users WHERE id = ?").run(id);
  if (result.changes === 0) throw new Error("Suppression impossible.");

  return { id, deleted: true };
}

export function setDriverActive(driverId: string, active: boolean) {
  const result = getDb()
    .prepare(
      `
    UPDATE chauffeurs
    SET active = ?
    WHERE user_id = ?
  `,
    )
    .run(active ? 1 : 0, driverId);

  if (result.changes === 0) throw new Error("Chauffeur introuvable.");
  return getPublicUserById(driverId);
}

export function resetUserPassword(userId: string, passwordValue: string) {
  const password = hashPassword(passwordValue);
  const result = getDb()
    .prepare(
      `
    UPDATE users
    SET password_hash = ?, password_salt = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    )
    .run(password.hash, password.salt, userId);

  if (result.changes === 0) throw new Error("Utilisateur introuvable.");
  return getPublicUserById(userId);
}

export type TruckInput = {
  name: string;
  plateNumber: string;
  model: string;
  capacity: string;
  status: TruckStatus;
  driverId?: string;
};

export function mapTruck(row: Record<string, unknown>): TruckRecord {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    plateNumber: String(row.plateNumber ?? row.plate_number ?? ""),
    model: String(row.model ?? ""),
    capacity: String(row.capacity ?? ""),
    status: String(row.status ?? "available") as TruckStatus,
    driverId: row.driverId || row.driver_id ? String(row.driverId ?? row.driver_id) : undefined,
    driverName: row.driverName ? String(row.driverName) : undefined,
    active: Boolean(row.active),
    createdAt: String(row.createdAt ?? row.created_at ?? ""),
    updatedAt: String(row.updatedAt ?? row.updated_at ?? ""),
  };
}

export function getTrucks(): TruckRecord[] {
  const rows = getDb()
    .prepare(
      `
    SELECT
      c.id,
      c.name,
      c.plate_number AS plateNumber,
      c.model,
      c.capacity,
      c.status,
      c.driver_id AS driverId,
      u.name AS driverName,
      c.active,
      c.created_at AS createdAt,
      c.updated_at AS updatedAt
    FROM camions c
    LEFT JOIN users u ON u.id = c.driver_id
    ORDER BY c.created_at DESC
  `,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map(mapTruck);
}

export function createTruck(input: TruckInput): TruckRecord {
  const id = randomUUID();
  const normalized = normalizeTruckInput(input);
  validateTruckDriver(normalized.driverId);

  try {
    getDb()
      .prepare(
        `
      INSERT INTO camions (id, name, plate_number, model, capacity, status, driver_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
      )
      .run(
        id,
        normalized.name,
        normalized.plateNumber,
        normalized.model,
        normalized.capacity,
        normalized.status,
        normalized.driverId ?? null,
      );
  } catch (error) {
    throw normalizeTruckSqliteError(error);
  }

  const truck = getTruckById(id);
  if (!truck) throw new Error("Camion cree mais introuvable.");
  return truck;
}

export function updateTruck(id: string, input: TruckInput): TruckRecord {
  const normalized = normalizeTruckInput(input);
  validateTruckDriver(normalized.driverId);

  try {
    const result = getDb()
      .prepare(
        `
      UPDATE camions
      SET name = ?,
        plate_number = ?,
        model = ?,
        capacity = ?,
        status = ?,
        driver_id = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      )
      .run(
        normalized.name,
        normalized.plateNumber,
        normalized.model,
        normalized.capacity,
        normalized.status,
        normalized.driverId ?? null,
        id,
      );

    if (result.changes === 0) throw new Error("Camion introuvable.");
  } catch (error) {
    throw normalizeTruckSqliteError(error);
  }

  const truck = getTruckById(id);
  if (!truck) throw new Error("Camion modifie mais introuvable.");
  return truck;
}

export function setTruckActive(id: string, active: boolean): TruckRecord {
  const result = getDb()
    .prepare(
      `
    UPDATE camions
    SET active = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    )
    .run(active ? 1 : 0, id);

  if (result.changes === 0) throw new Error("Camion introuvable.");
  const truck = getTruckById(id);
  if (!truck) throw new Error("Camion introuvable.");
  return truck;
}

export function updateDriverPosition(driverId: string, lat: number, lng: number) {
  const driver = getPublicUserById(driverId);
  if (!driver || driver.role !== "driver") throw new Error("Chauffeur introuvable.");

  const id = randomUUID();
  getDb()
    .prepare(
      `
    INSERT INTO positions_chauffeurs (id, chauffeur_id, lat, lng)
    VALUES (?, ?, ?, ?)
  `,
    )
    .run(id, driverId, lat, lng);

  return { id, driverId, lat, lng, recordedAt: new Date().toISOString() };
}

export function getDriverTrackingRecords(): DriverTrackingRecord[] {
  const rows = getDb()
    .prepare(
      `
    SELECT
      u.id AS driverId,
      u.name AS driverName,
      u.email AS driverEmail,
      u.phone AS driverPhone,
      ch.active AS driverActive,
      c.id AS truckId,
      c.name AS truckName,
      c.plate_number AS truckPlateNumber,
      c.status AS truckStatus,
      p.lat,
      p.lng,
      p.recorded_at AS recordedAt,
      rv.id AS activeAppointmentId,
      rv.service AS activeAppointmentService,
      rv.date AS activeAppointmentDate,
      rv.time AS activeAppointmentTime,
      COALESCE(i.status, rv.status) AS activeAppointmentStatus,
      client.name AS clientName,
      rv.address AS clientAddress,
      rv.lat AS destinationLat,
      rv.lng AS destinationLng
    FROM users u
    JOIN chauffeurs ch ON ch.user_id = u.id
    LEFT JOIN camions c ON c.driver_id = u.id AND c.active = 1
    LEFT JOIN positions_chauffeurs p
      ON p.id = (
        SELECT p2.id
        FROM positions_chauffeurs p2
        WHERE p2.chauffeur_id = u.id
        ORDER BY p2.recorded_at DESC
        LIMIT 1
      )
    LEFT JOIN rendez_vous rv
      ON rv.id = (
        SELECT rv2.id
        FROM rendez_vous rv2
        JOIN interventions i2 ON i2.rendez_vous_id = rv2.id
        WHERE i2.chauffeur_id = u.id
          AND COALESCE(i2.status, rv2.status) NOT IN ('completed', 'cancelled')
        ORDER BY rv2.date ASC, rv2.time ASC
        LIMIT 1
      )
    LEFT JOIN interventions i ON i.rendez_vous_id = rv.id
    LEFT JOIN users client ON client.id = rv.client_id
    WHERE u.role = 'driver'
    ORDER BY u.name ASC
  `,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    driverId: String(row.driverId),
    driverName: String(row.driverName ?? ""),
    driverEmail: String(row.driverEmail ?? ""),
    driverPhone: String(row.driverPhone ?? ""),
    driverActive: Boolean(row.driverActive),
    truckId: row.truckId ? String(row.truckId) : undefined,
    truckName: row.truckName ? String(row.truckName) : undefined,
    truckPlateNumber: row.truckPlateNumber ? String(row.truckPlateNumber) : undefined,
    truckStatus: row.truckStatus ? (String(row.truckStatus) as TruckStatus) : undefined,
    lat: row.lat === null || row.lat === undefined ? undefined : Number(row.lat),
    lng: row.lng === null || row.lng === undefined ? undefined : Number(row.lng),
    recordedAt: row.recordedAt ? String(row.recordedAt) : undefined,
    activeAppointmentId: row.activeAppointmentId ? String(row.activeAppointmentId) : undefined,
    activeAppointmentService: row.activeAppointmentService
      ? String(row.activeAppointmentService)
      : undefined,
    activeAppointmentDate: row.activeAppointmentDate ? String(row.activeAppointmentDate) : undefined,
    activeAppointmentTime: row.activeAppointmentTime ? String(row.activeAppointmentTime) : undefined,
    activeAppointmentStatus: row.activeAppointmentStatus
      ? (String(row.activeAppointmentStatus) as Appointment["status"])
      : undefined,
    clientName: row.clientName ? String(row.clientName) : undefined,
    clientAddress: row.clientAddress ? String(row.clientAddress) : undefined,
    destinationLat:
      row.destinationLat === null || row.destinationLat === undefined
        ? undefined
        : Number(row.destinationLat),
    destinationLng:
      row.destinationLng === null || row.destinationLng === undefined
        ? undefined
        : Number(row.destinationLng),
  }));
}

function getTruckById(id: string): TruckRecord | null {
  const row = getDb()
    .prepare(
      `
    SELECT
      c.id,
      c.name,
      c.plate_number AS plateNumber,
      c.model,
      c.capacity,
      c.status,
      c.driver_id AS driverId,
      u.name AS driverName,
      c.active,
      c.created_at AS createdAt,
      c.updated_at AS updatedAt
    FROM camions c
    LEFT JOIN users u ON u.id = c.driver_id
    WHERE c.id = ?
  `,
    )
    .get(id) as Record<string, unknown> | undefined;

  return row ? mapTruck(row) : null;
}

function normalizeTruckInput(input: TruckInput): TruckInput {
  return {
    name: input.name.trim(),
    plateNumber: input.plateNumber.trim().toUpperCase(),
    model: input.model.trim(),
    capacity: input.capacity.trim(),
    status: input.status,
    driverId: input.driverId?.trim() || undefined,
  };
}

function validateTruckDriver(driverId?: string) {
  if (!driverId) return;
  const driver = getPublicUserById(driverId);
  if (!driver || driver.role !== "driver") throw new Error("Chauffeur introuvable.");
  if (driver.active === false) throw new Error("Ce chauffeur est desactive.");
}

function normalizeTruckSqliteError(error: unknown): Error {
  if (error instanceof Error && error.message.includes("UNIQUE")) {
    return new Error("Cette immatriculation existe deja.");
  }
  return error instanceof Error ? error : new Error("Action camion impossible.");
}

export function assignAppointmentDriver(appointmentId: string, driverId: string) {
  const appointment = getAppointment(appointmentId);
  if (!appointment) throw new Error("Rendez-vous introuvable.");

  const driver = getPublicUserById(driverId);
  if (!driver || driver.role !== "driver") throw new Error("Chauffeur introuvable.");
  if (driver.active === false) throw new Error("Ce chauffeur est desactive.");

  const conflict = getAppointments().find(
    (item) =>
      item.id !== appointmentId &&
      item.driverId === driverId &&
      item.date === appointment.date &&
      item.time === appointment.time &&
      item.status !== "cancelled" &&
      item.status !== "completed",
  );
  if (conflict) throw new Error("Ce chauffeur est deja occupe sur ce creneau.");

  const existing = getDb()
    .prepare("SELECT id FROM interventions WHERE rendez_vous_id = ?")
    .get(appointmentId) as { id: string } | undefined;

  if (existing) {
    getDb()
      .prepare("UPDATE interventions SET chauffeur_id = ? WHERE id = ?")
      .run(driverId, existing.id);
  } else {
    getDb()
      .prepare(
        `
      INSERT INTO interventions (id, rendez_vous_id, chauffeur_id, status)
      VALUES (?, ?, ?, ?)
    `,
      )
      .run(randomUUID(), appointmentId, driverId, appointment.status);
  }

  createNotifications(
    [driverId],
    "Nouvelle intervention assignee",
    `${appointment.service} pour ${appointment.clientName} le ${appointment.date} a ${appointment.time}.`,
  );

  return getAppointment(appointmentId);
}

export function rescheduleAppointment(appointmentId: string, date: string, time: string) {
  const result = getDb()
    .prepare(
      `
    UPDATE rendez_vous
    SET date = ?, time = ?
    WHERE id = ?
  `,
    )
    .run(date, time, appointmentId);

  if (result.changes === 0) throw new Error("Rendez-vous introuvable.");
  return getAppointment(appointmentId);
}

export function updateAppointmentPaymentStatus(
  appointmentId: string,
  status: "paid" | "partial" | "unpaid" | "refunded",
  details?: {
    method?: string;
    reference?: string;
    payerNumber?: string;
    cardLast4?: string;
  },
) {
  const database = getDb();
  const appointment = getAppointment(appointmentId);
  if (!appointment) throw new Error("Rendez-vous introuvable.");

  database.exec("BEGIN IMMEDIATE");
  try {
    database
      .prepare("UPDATE rendez_vous SET payment_status = ? WHERE id = ?")
      .run(status, appointmentId);
    database
      .prepare(
        `
      UPDATE paiements
      SET status = ?,
        method = COALESCE(?, method),
        payment_method = COALESCE(?, payment_method),
        payment_reference = COALESCE(?, payment_reference),
        payer_number = COALESCE(?, payer_number),
        card_last4 = COALESCE(?, card_last4),
        paid_at = CASE WHEN ? = 'paid' THEN CURRENT_TIMESTAMP ELSE NULL END
      WHERE rendez_vous_id = ?
    `,
      )
      .run(
        status,
        details?.method,
        details?.method,
        details?.reference,
        details?.payerNumber,
        details?.cardLast4,
        status,
        appointmentId,
      );
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  return getAppointment(appointmentId);
}

export function updateInterventionReport(appointmentId: string, notes: string) {
  const existing = getDb()
    .prepare("SELECT id FROM interventions WHERE rendez_vous_id = ?")
    .get(appointmentId) as { id: string } | undefined;

  if (!existing) throw new Error("Intervention introuvable.");
  getDb().prepare("UPDATE interventions SET notes = ? WHERE id = ?").run(notes.trim(), existing.id);

  return getAppointment(appointmentId);
}

export function mapAppointment(row: Record<string, unknown>): Appointment {
  return {
    id: String(row.id),
    clientId: String(row.clientId),
    clientName: String(row.clientName ?? ""),
    clientPhone: String(row.clientPhone ?? ""),
    clientAddress: String(row.clientAddress ?? ""),
    date: String(row.date),
    time: String(row.time),
    status: String(row.status) as Appointment["status"],
    driverId: row.driverId ? String(row.driverId) : undefined,
    driverName: row.driverName ? String(row.driverName) : undefined,
    service: String(row.service ?? ""),
    notes: row.notes ? String(row.notes) : undefined,
    price: Number(row.price ?? 0),
    paymentStatus: String(row.paymentStatus) as Appointment["paymentStatus"],
    interventionNotes: row.interventionNotes ? String(row.interventionNotes) : undefined,
    lat: Number(row.lat ?? 49.6116),
    lng: Number(row.lng ?? 6.1319),
    createdAt: String(row.createdAt ?? ""),
  };
}

export function getAppointments() {
  const rows = getDb()
    .prepare(
      `
    SELECT
      rv.id,
      rv.client_id AS clientId,
      client.name AS clientName,
      client.phone AS clientPhone,
      rv.address AS clientAddress,
      rv.date,
      rv.time,
      COALESCE(i.status, rv.status) AS status,
      i.chauffeur_id AS driverId,
      driver.name AS driverName,
      rv.service,
      rv.notes,
      i.notes AS interventionNotes,
      rv.price,
      rv.payment_status AS paymentStatus,
      rv.lat,
      rv.lng,
      rv.created_at AS createdAt
    FROM rendez_vous rv
    JOIN users client ON client.id = rv.client_id
    LEFT JOIN interventions i ON i.rendez_vous_id = rv.id
    LEFT JOIN users driver ON driver.id = i.chauffeur_id
    ORDER BY rv.date DESC, rv.time DESC
  `,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map(mapAppointment);
}

export function getAppointment(id: string) {
  return getAppointments().find((appointment) => appointment.id === id) ?? null;
}

export function getNotifications(userId: string): Notification[] {
  const rows = getDb()
    .prepare(
      `
    SELECT id, user_id AS userId, title, message, read, created_at AS createdAt
    FROM notifications
    WHERE user_id = ?
    ORDER BY created_at DESC
  `,
    )
    .all(userId) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    userId: String(row.userId),
    title: String(row.title ?? ""),
    message: String(row.message ?? ""),
    read: Boolean(row.read),
    createdAt: String(row.createdAt ?? ""),
  }));
}

export function getAdminNotifications() {
  const rows = getDb()
    .prepare(
      `
    SELECT n.id, n.user_id AS userId, n.title, n.message, n.read, n.created_at AS createdAt,
      u.name AS userName, u.role AS userRole
    FROM notifications n
    JOIN users u ON u.id = n.user_id
    ORDER BY n.created_at DESC
  `,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    userId: String(row.userId),
    userName: String(row.userName ?? ""),
    userRole: String(row.userRole ?? ""),
    title: String(row.title ?? ""),
    message: String(row.message ?? ""),
    read: Boolean(row.read),
    createdAt: String(row.createdAt ?? ""),
  }));
}

export function createNotifications(userIds: string[], title: string, message: string) {
  const database = getDb();
  const uniqueUserIds = [...new Set(userIds)];
  if (uniqueUserIds.length === 0) throw new Error("Aucun destinataire selectionne.");

  database.exec("BEGIN IMMEDIATE");
  try {
    const statement = database.prepare(
      "INSERT INTO notifications (id, user_id, title, message) VALUES (?, ?, ?, ?)",
    );
    for (const userId of uniqueUserIds) {
      statement.run(randomUUID(), userId, title.trim(), message.trim());
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  return { sent: uniqueUserIds.length };
}

export function getAppSettings() {
  const rows = getDb().prepare("SELECT key, value FROM app_settings").all() as Array<{
    key: string;
    value: string;
  }>;
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export function updateAppSettings(values: Record<string, string>) {
  const database = getDb();
  database.exec("BEGIN IMMEDIATE");
  try {
    const statement = database.prepare(
      `
      INSERT INTO app_settings (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
    `,
    );
    for (const [key, value] of Object.entries(values)) statement.run(key, value);
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  return getAppSettings();
}
