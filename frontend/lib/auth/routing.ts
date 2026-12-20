import { PROFILE_STATUS, USER_ROLE } from "@/lib/constants";

/**
 * Post-authentication routing table.
 * Shared by /login, /pending, the auth callback and (later) the proxy guard.
 */

export type ProfileSnapshot = {
  role: string | null;
  status: string | null;
};

export type PostAuthDecision =
  | { kind: "redirect"; href: string }
  | { kind: "error"; code: AuthErrorCode };

export type AuthErrorCode =
  | "profile_missing"
  | "unsupported_role"
  | "account_rejected"
  | "account_inactive"
  | "account_pending"
  | "invalid_link";

export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  profile_missing:
    "Aucun profil n’est rattaché à ce compte. Contactez l’équipe PathForge.",
  unsupported_role:
    "Le rôle associé à ce compte n’est pas pris en charge par la plateforme.",
  account_rejected:
    "Votre dossier d’incubation a été refusé. Contactez l’équipe PathForge pour en connaître les motifs.",
  account_inactive:
    "Votre compte est désactivé. Contactez un administrateur pour rétablir votre accès.",
  account_pending:
    "Votre compte n’est pas encore activé. Votre dossier est en cours d’analyse.",
  invalid_link:
    "Ce lien de réinitialisation est invalide ou a expiré. Demandez un nouveau lien.",
};

const DASHBOARD_BY_ROLE: Record<string, string> = {
  [USER_ROLE.ADMIN]: "/admin",
  [USER_ROLE.MENTOR]: "/mentor",
  [USER_ROLE.ENTREPRISE]: "/entreprise",
  [USER_ROLE.INCUBE]: "/incube",
};

/**
 * Resolves where an authenticated user must land.
 *
 * - admins always reach the back-office;
 * - active members reach their role dashboard;
 * - pending members land on the waiting screen;
 * - rejected / inactive members get an explicit error instead of a dashboard.
 */
export function resolvePostAuthDestination(
  profile: ProfileSnapshot | null,
): PostAuthDecision {
  if (!profile?.role) {
    return { kind: "error", code: "profile_missing" };
  }

  const dashboard = DASHBOARD_BY_ROLE[profile.role];
  if (!dashboard) {
    return { kind: "error", code: "unsupported_role" };
  }

  if (profile.role === USER_ROLE.ADMIN) {
    return { kind: "redirect", href: dashboard };
  }

  switch (profile.status) {
    case PROFILE_STATUS.ACTIVE:
      return { kind: "redirect", href: dashboard };
    case PROFILE_STATUS.PENDING:
      return { kind: "redirect", href: "/pending" };
    case PROFILE_STATUS.REJECTED:
      return { kind: "error", code: "account_rejected" };
    case PROFILE_STATUS.INACTIVE:
      return { kind: "error", code: "account_inactive" };
    default:
      return { kind: "error", code: "account_pending" };
  }
}

export function getAuthErrorMessage(
  code: string | null | undefined,
  fallback: string,
): string {
  if (code && code in AUTH_ERROR_MESSAGES) {
    return AUTH_ERROR_MESSAGES[code as AuthErrorCode];
  }
  return fallback;
}
