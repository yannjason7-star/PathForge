/**
 * Extracts a readable message from an unknown thrown value.
 *
 * Supabase errors are plain objects ({ message, code, details }) rather than
 * `Error` instances, so `instanceof Error` alone is not enough.
 */
export function getErrorMessage(
  error: unknown,
  fallback = "Action impossible",
): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (typeof error === "string" && error.trim()) {
    return error;
  }
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }
  return fallback;
}
