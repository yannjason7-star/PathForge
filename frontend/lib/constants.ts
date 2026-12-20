/**
 * Single source of truth for every status value constrained by the database
 * CHECK constraints. Never hard-code these strings elsewhere.
 *
 * projects.status      : 'idee' | 'en_dev' | 'lance'
 * deliverables.status  : 'en_attente' | 'valide' | 'a_refaire'
 * appointments.status  : 'pending' | 'accepted' | 'rejected' | 'cancelled'
 * invoices.status      : 'devis_envoye' | 'a_payer' | 'paye'
 */

export const PROJECT_STATUS = {
  IDEE: "idee",
  EN_DEV: "en_dev",
  LANCE: "lance",
} as const;
export type ProjectStatus = (typeof PROJECT_STATUS)[keyof typeof PROJECT_STATUS];

export const DELIVERABLE_STATUS = {
  EN_ATTENTE: "en_attente",
  VALIDE: "valide",
  A_REFAIRE: "a_refaire",
} as const;
export type DeliverableStatus =
  (typeof DELIVERABLE_STATUS)[keyof typeof DELIVERABLE_STATUS];

export const APPOINTMENT_STATUS = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
} as const;
export type AppointmentStatus =
  (typeof APPOINTMENT_STATUS)[keyof typeof APPOINTMENT_STATUS];

export const INVOICE_STATUS = {
  DEVIS_ENVOYE: "devis_envoye",
  A_PAYER: "a_payer",
  PAYE: "paye",
} as const;
export type InvoiceStatus = (typeof INVOICE_STATUS)[keyof typeof INVOICE_STATUS];

/**
 * profiles.status is enforced by the admin_update_profile() RPC.
 * `rejected` is the terminal state of a refused KYC dossier.
 */
export const PROFILE_STATUS = {
  ACTIVE: "active",
  PENDING: "pending",
  INACTIVE: "inactive",
  REJECTED: "rejected",
} as const;
export type ProfileStatus = (typeof PROFILE_STATUS)[keyof typeof PROFILE_STATUS];

export const USER_ROLE = {
  INCUBE: "incube",
  MENTOR: "mentor",
  ENTREPRISE: "entreprise",
  ADMIN: "admin",
} as const;
export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];
