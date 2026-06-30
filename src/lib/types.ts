export type UserRole = "admin" | "driver" | "client";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  address?: string;
  city?: string;
  active?: boolean;
}

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "en_route"
  | "arrived"
  | "in_progress"
  | "completed"
  | "cancelled";

export type PaymentStatus = "paid" | "partial" | "unpaid" | "refunded";
export type TruckStatus = "available" | "occupied" | "maintenance";

export interface Appointment {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  driverId?: string;
  driverName?: string;
  service: string;
  notes?: string;
  price: number;
  paymentStatus: PaymentStatus;
  interventionNotes?: string;
  lat: number;
  lng: number;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface TruckRecord {
  id: string;
  name: string;
  plateNumber: string;
  model: string;
  capacity: string;
  status: TruckStatus;
  driverId?: string;
  driverName?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DriverTrackingRecord {
  driverId: string;
  driverName: string;
  driverEmail: string;
  driverPhone: string;
  driverActive: boolean;
  truckId?: string;
  truckName?: string;
  truckPlateNumber?: string;
  truckStatus?: TruckStatus;
  lat?: number;
  lng?: number;
  recordedAt?: string;
  activeAppointmentId?: string;
  activeAppointmentService?: string;
  activeAppointmentDate?: string;
  activeAppointmentTime?: string;
  activeAppointmentStatus?: AppointmentStatus;
  clientName?: string;
  clientAddress?: string;
  destinationLat?: number;
  destinationLng?: number;
}
