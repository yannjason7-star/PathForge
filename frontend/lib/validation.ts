/**
 * Shared form validation for every authentication and onboarding surface.
 * Single source of truth: never duplicate these rules in a component.
 */

/** Product email rule (identical on login, register, recovery and admin). */
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export type PasswordChecks = {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
  digit: boolean;
  special: boolean;
};

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  checks: PasswordChecks;
  valid: boolean;
};

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && EMAIL_REGEX.test(email);
}

export function getPasswordChecks(value: string): PasswordChecks {
  return {
    length: value.length >= PASSWORD_MIN_LENGTH,
    uppercase: /[A-Z]/.test(value),
    lowercase: /[a-z]/.test(value),
    digit: /[0-9]/.test(value),
    special: /[^A-Za-z0-9]/.test(value),
  };
}

export function isStrongPassword(value: string): boolean {
  const checks = getPasswordChecks(value);
  return (
    Object.values(checks).every(Boolean) &&
    value.length <= PASSWORD_MAX_LENGTH &&
    !/\s/.test(value)
  );
}

/** Returns the policy violations, in display order, for inline hints. */
export function getPasswordErrors(value: string): string[] {
  const checks = getPasswordChecks(value);
  const errors: string[] = [];
  if (!checks.length) errors.push("Au moins 8 caractères.");
  if (!checks.uppercase) errors.push("Au moins une majuscule.");
  if (!checks.lowercase) errors.push("Au moins une minuscule.");
  if (!checks.digit) errors.push("Au moins un chiffre.");
  if (!checks.special) errors.push("Au moins un caractère spécial.");
  if (/\s/.test(value)) errors.push("Aucun espace autorisé.");
  return errors;
}

export function getPasswordStrength(value: string): PasswordStrength {
  const checks = getPasswordChecks(value);
  const satisfied = Object.values(checks).filter(Boolean).length;
  const bonus = value.length >= 12 && !/\s/.test(value) ? 1 : 0;
  const score = Math.min(4, Math.max(0, satisfied - 1 + bonus)) as 0 | 1 | 2 | 3 | 4;

  const labels: Record<number, string> = {
    0: "Très faible",
    1: "Faible",
    2: "Moyenne",
    3: "Solide",
    4: "Excellente",
  };

  return {
    score,
    label: labels[score],
    checks,
    valid: isStrongPassword(value),
  };
}

/**
 * Neutralises control characters and HTML tag delimiters before a value is
 * persisted or forwarded. React already escapes rendered strings; this guard
 * protects raw SQL/email payloads from malformed input.
 */
export function sanitizeText(value: string, maxLength = 500): string {
  return value
    .normalize("NFC")
    // Unicode control characters (Cc) are neutralised without a control-char regex literal.
    .replace(/\p{Cc}/gu, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/** Same sanitisation but preserves line breaks (pitch / description fields). */
export function sanitizeMultilineText(value: string, maxLength = 1200): string {
  return value
    .normalize("NFC")
    .replace(/\p{Cc}/gu, (character) =>
      character === "\n" || character === "\t" ? character : " ",
    )
    .replace(/[<>]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLength);
}

/** Length guard used by names, startup titles and sectors. */
export function isFilledText(value: string, min = 2, max = 80): boolean {
  const length = sanitizeText(value, max).length;
  return length >= min && length <= max;
}
