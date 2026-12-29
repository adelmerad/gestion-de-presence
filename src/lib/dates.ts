import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
} from "date-fns";
import { fr } from "date-fns/locale";

// Le centre travaille du samedi au jeudi et se repose le vendredi:
// on démarre donc la grille le samedi pour que "Repos" tombe toujours
// en fin de ligne, comme un week-end classique.
const WEEK_STARTS_ON = 6 as const;

export function isFriday(date: Date): boolean {
  return date.getDay() === 5;
}

export function isFridayISO(dateISO: string): boolean {
  return isFriday(parseISO(dateISO));
}

export function toISODate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function parseISO(dateISO: string): Date {
  const [y, m, d] = dateISO.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Vrai seulement pour un jour qui existe, au format "YYYY-MM-DD" (pas "2026-13-45"). */
export function isValidISODate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && toISODate(parseISO(value)) === value;
}

export function monthKey(date: Date): string {
  return format(date, "yyyy-MM");
}

/** Mois en cours en Algérie (UTC+1 toute l'année), même si le serveur est en UTC. */
export function currentMonthKey(): string {
  return new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 7);
}

/** Tous les mois de `from` à `to` compris, au format "YYYY-MM". */
export function monthRange(from: string, to: string): string[] {
  const months: string[] = [];
  for (let date = parseISO(`${from}-01`); monthKey(date) <= to; date = addMonths(date, 1)) months.push(monthKey(date));
  return months;
}

export interface MonthGrid {
  weeks: Date[][];
  monthDate: Date;
}

export function buildMonthGrid(monthDate: Date): MonthGrid {
  const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: WEEK_STARTS_ON });
  const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: WEEK_STARTS_ON });
  const days = eachDayOfInterval({ start, end });

  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return { weeks, monthDate };
}

export const WEEKDAY_LABELS_SAT_START = ["Sam", "Dim", "Lun", "Mar", "Mer", "Jeu", "Ven"];

export function formatMonthYear(date: Date): string {
  const label = format(date, "LLLL yyyy", { locale: fr });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatDayLong(date: Date): string {
  const label = format(date, "EEEE d MMMM yyyy", { locale: fr });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export { isSameMonth, isToday, addMonths, subMonths };
