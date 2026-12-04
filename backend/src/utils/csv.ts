/**
 * Escape a CSV cell value to prevent injection and handle special characters
 */
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  // Prevent CSV injection by prefixing potentially dangerous values
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  // Quote if contains special characters
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Convert a 2D array into CSV string
 */
export function arrayToCsv(rows: unknown[][]): string {
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
