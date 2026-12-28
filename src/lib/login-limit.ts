/**
 * Freio para quem tenta adivinhar a senha do painel. A conta fica na memória de cada servidor do Cloud Run:
 * não é um bloqueio perfeito, mas derruba a tentativa em massa de milhares por minuto para dezenas por hora.
 */
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60_000;
const MAX_KEYS = 5000;

const failures = new Map<string, { count: number; until: number }>();

/** O último endereço da lista é o que o Google viu. Os anteriores vêm do visitante e podem ser inventados. */
export function clientKey(forwardedFor: string | null): string {
  return forwardedFor?.split(",").at(-1)?.trim() || "desconhecido";
}

export function isBlocked(key: string): boolean {
  const f = failures.get(key);
  return Boolean(f && f.until > Date.now() && f.count >= MAX_FAILURES);
}

export function countFailure(key: string): void {
  const now = Date.now();
  const f = failures.get(key);
  if (f && f.until > now) {
    f.count++;
    return;
  }
  if (failures.size >= MAX_KEYS) {
    for (const [k, v] of failures) if (v.until <= now) failures.delete(k);
    if (failures.size >= MAX_KEYS) failures.clear();
  }
  failures.set(key, { count: 1, until: now + WINDOW_MS });
}
