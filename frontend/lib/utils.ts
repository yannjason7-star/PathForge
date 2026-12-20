/**
 * Normalizes a user-provided file name before any Supabase Storage upload:
 * strips accents, spaces and every character that is not alphanumeric,
 * a dot or a dash.
 */
export function sanitizeFileName(fileName: string): string {
  const sanitized = fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9.-]/g, "_");

  return sanitized.replace(/^[._]+|[._]+$/g, "") || "fichier";
}

/**
 * Builds a unique, storage-safe object name while keeping the original
 * (sanitized) name and extension for readability.
 */
export function buildStorageFileName(originalName: string): string {
  return `${Date.now()}_${sanitizeFileName(originalName)}`;
}
