import { AttendanceStore, Employee, Rates, Role, ROLE_LABELS, ROLES } from "@/lib/types";
import { buildMonthGrid, isFriday, toISODate, WEEKDAY_LABELS_SAT_START } from "@/lib/dates";
import { ROLE_STYLES } from "@/lib/roleStyles";
import { DayCell } from "./DayCell";

interface CalendarMonthProps {
  monthDate: Date;
  attendance: AttendanceStore;
  /** Équipe du mois affiché (pour la légende). */
  employees: Employee[];
  /** Employés et tarifs d'un mois: la grille montre aussi des jours des mois voisins. */
  settingsFor: (monthKey: string) => { employees: Employee[]; rates: Rates };
  onDayClick: (dateISO: string) => void;
}

// Une seule entrée pour les deux rôles de médecin (même couleur).
const LEGEND_LABELS: Partial<Record<Role, string>> = { medecin: "Médecin" };

export function CalendarMonth({ monthDate, attendance, employees, settingsFor, onDayClick }: CalendarMonthProps) {
  const { weeks } = buildMonthGrid(monthDate);
  // Rôles présents dans l'équipe; "chef" est regroupé sous "medecin".
  const legendRoles = ROLES.filter(
    (r) => r !== "chef" && employees.some((e) => e.active && (e.role === r || (r === "medecin" && e.role === "chef"))),
  );

  return (
    <div>
      <div className="overflow-hidden rounded-[10px] border border-line bg-line shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="grid grid-cols-7 gap-px">
          {WEEKDAY_LABELS_SAT_START.map((label) => (
            <div
              key={label}
              className={`bg-surface px-1 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.12em] sm:px-2.5 sm:text-left ${
                label === "Ven" ? "text-ink-faint" : "text-ink-soft"
              }`}
            >
              {label}
            </div>
          ))}
          {weeks.flat().map((date) => {
            const dateISO = toISODate(date);
            const settings = settingsFor(dateISO.slice(0, 7));
            return (
              <DayCell
                key={dateISO}
                date={date}
                monthDate={monthDate}
                isFridayCell={isFriday(date)}
                entries={attendance[dateISO]}
                employees={settings.employees}
                rates={settings.rates}
                onClick={() => onDayClick(dateISO)}
              />
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-ink-soft">
        {legendRoles.map((role) => (
          <span key={role} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${ROLE_STYLES[role].dot}`} />
            {LEGEND_LABELS[role] ?? ROLE_LABELS[role]}
            {role === "manipulateur" && <span className="text-ink-faint">(nb de scanners)</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
