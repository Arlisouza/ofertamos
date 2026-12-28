/** Dias da fila no horário de Brasília, que não tem mais horário de verão. */
const OFFSET_MS = 3 * 3600_000;

/** Dia "AAAA-MM-DD" em Brasília, `plus` dias depois de `date`. */
export function dayOf(date: Date | string, plus = 0): string {
  return new Date(new Date(date).getTime() - OFFSET_MS + plus * 86_400_000).toISOString().slice(0, 10);
}

/** Horário de um dia em Brasília. `time` = "HH:MM". */
export function at(day: string, time: string): Date {
  return new Date(`${day}T${time}:00-03:00`);
}

/** 0 = domingo. */
export function weekday(day: string): number {
  return new Date(`${day}T12:00:00Z`).getUTCDay();
}

/** Número da semana desde 1970, para alternar temas sem guardar nada. */
export function weekNumber(day: string): number {
  return Math.floor(Date.parse(`${day}T12:00:00Z`) / (7 * 86_400_000));
}

export function isDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`));
}
