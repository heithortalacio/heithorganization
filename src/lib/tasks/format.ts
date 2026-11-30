import { format, isSameYear, isToday, isTomorrow, isYesterday } from "date-fns";
import { ptBR } from "date-fns/locale";

/** Short, human label for a due date: "Hoje, 18:00", "Amanhã, 09:00", "quinta, 3 dez". */
export function formatDueLabel(dueAt: string, now: Date): string {
  const due = new Date(dueAt);
  const time = format(due, "HH:mm");
  if (isToday(due)) return `Hoje, ${time}`;
  if (isTomorrow(due)) return `Amanhã, ${time}`;
  if (isYesterday(due)) return `Ontem, ${time}`;
  const pattern = isSameYear(due, now) ? "EEE, d MMM" : "d MMM yyyy";
  return format(due, pattern, { locale: ptBR });
}

/** Splits an ISO timestamp into the values of `<input type="date|time">`. */
export function toDateTimeInputs(dueAt: string | null): { date: string; time: string } {
  if (!dueAt) return { date: "", time: "" };
  const due = new Date(dueAt);
  return { date: format(due, "yyyy-MM-dd"), time: format(due, "HH:mm") };
}

/** Joins date/time inputs (local time) into an ISO timestamp. Time defaults to 09:00. */
export function fromDateTimeInputs(date: string, time: string): string | null {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = (time || "09:00").split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm).toISOString();
}
