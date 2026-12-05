import { timingSafeEqual } from "node:crypto";

/** Confere o cabeçalho de Basic Auth contra ADMIN_PASSWORD (usuário pode ser qualquer um). */
export function isAdminAuthorization(header: string | null): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || !header?.startsWith("Basic ")) return false;
  let decoded = "";
  try {
    decoded = atob(header.slice(6));
  } catch {
    return false;
  }
  const given = Buffer.from(decoded.slice(decoded.indexOf(":") + 1));
  const expected = Buffer.from(password);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
