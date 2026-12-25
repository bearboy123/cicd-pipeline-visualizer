const CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'ETIMEDOUT',
  'EAI_AGAIN',
  '57P01',
  '57P03',
]);

// SQLSTATE class 08 covers all PostgreSQL connection exceptions.
export function isDatabaseUnavailable(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) return false;
  const code = String(error.code);
  return CONNECTION_ERROR_CODES.has(code) || code.startsWith('08');
}

export function databaseUnavailableResponse(): Response {
  return Response.json({ error: 'Booking database is unavailable.' }, { status: 503 });
}
