/**
 * Formata altura digitada em metros com vírgula automática.
 * Ex.: "1" -> "1", "18" -> "1,8", "182" -> "1,82", "1.78m" -> "1,78"
 */
export function formatHeightInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 3);
  if (digits.length === 0) return "";
  if (digits.length === 1) return digits;
  return `${digits[0]},${digits.slice(1)}`;
}

/**
 * Formata altura para persistência no banco (ex.: "1,82 m").
 * Retorna null quando vazia (nunca converte vazio em zero).
 */
export function formatHeightForSave(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const formatted = formatHeightInput(raw);
  if (!formatted) return null;
  return `${formatted} m`;
}

/**
 * Formata peso digitado mantendo apenas dígitos (até 3 dígitos, em kg).
 * Ex.: "72kg" -> "72", "105" -> "105"
 */
export function formatWeightInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 3);
}

/**
 * Formata peso para persistência sempre em quilogramas (ex.: "72 kg").
 * Retorna null quando vazio.
 */
export function formatWeightForSave(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = formatWeightInput(raw);
  if (!digits) return null;
  return `${digits} kg`;
}
