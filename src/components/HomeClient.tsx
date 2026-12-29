"use client";

import { useMemo, useState } from "react";
import { AttendanceDay, AttendanceStore, BonusStore, ClosureStore, Employee, MonthClosure, Rates } from "@/lib/types";
import { currentMonthKey, formatMonthYear, monthKey as getMonthKey } from "@/lib/dates";
import { employeeForMonth } from "@/lib/payroll";
import { PageHeader } from "./ui/PageHeader";
import { CalendarMonth } from "./CalendarMonth";
import { MonthNav } from "./MonthNav";
import { MonthSummaryPanel } from "./MonthSummaryPanel";
import { DayEditorModal } from "./DayEditorModal";

interface HomeClientProps {
  employees: Employee[];
  initialAttendance: AttendanceStore;
  rates: Rates;
  initialBonuses: BonusStore;
  initialClosures: ClosureStore;
}

/** Message d'erreur envoyé par l'API, ou un message général. */
async function apiError(res: Response): Promise<Error> {
  const data: { error?: string } | null = await res.json().catch(() => null);
  return new Error(data?.error ?? "Échec de l'enregistrement. Réessayez.");
}

export function HomeClient({ employees, initialAttendance, rates, initialBonuses, initialClosures }: HomeClientProps) {
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [attendance, setAttendance] = useState<AttendanceStore>(initialAttendance);
  const [bonuses, setBonuses] = useState<BonusStore>(initialBonuses);
  const [closures, setClosures] = useState<ClosureStore>(initialClosures);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const monthKey = useMemo(() => getMonthKey(monthDate), [monthDate]);
  const monthLabel = formatMonthYear(monthDate);

  // Un mois clôturé garde les employés et tarifs du jour de sa clôture.
  const settingsFor = (month: string) => {
    const settings = closures[month] ?? { employees, rates };
    return { rates: settings.rates, employees: settings.employees.map((e) => employeeForMonth(e, month)) };
  };
  const closure = closures[monthKey];
  const shown = settingsFor(monthKey);

  async function handleCloseMonth(total: number) {
    const res = await fetch(`/api/closures/${monthKey}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ total }),
    });
    if (!res.ok) throw await apiError(res);
    const saved: MonthClosure = await res.json();
    setClosures((prev) => ({ ...prev, [monthKey]: saved }));
  }

  async function handleReopenMonth() {
    const res = await fetch(`/api/closures/${monthKey}`, { method: "DELETE" });
    if (!res.ok) throw await apiError(res);
    setClosures((prev) => {
      const next = { ...prev };
      delete next[monthKey];
      return next;
    });
  }

  async function handleSaveDay(dateISO: string, entries: AttendanceDay) {
    const res = await fetch(`/api/attendance/${dateISO}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries }),
    });
    if (!res.ok) {
      throw await apiError(res);
    }
    const data: { date: string; entries: AttendanceDay } = await res.json();
    setAttendance((prev) => {
      const next = { ...prev };
      if (Object.keys(data.entries).length === 0) {
        delete next[data.date];
      } else {
        next[data.date] = data.entries;
      }
      return next;
    });
    setSelectedDate(null);
  }

  async function handleSaveBonus(employeeId: string, amount: number) {
    const res = await fetch("/api/bonuses", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month: monthKey, employeeId, amount }),
    });
    if (!res.ok) {
      throw new Error("save failed");
    }
    setBonuses((prev) => {
      const month = { ...prev[monthKey] };
      if (amount > 0) {
        month[employeeId] = amount;
      } else {
        delete month[employeeId];
      }
      return { ...prev, [monthKey]: month };
    });
  }

  return (
    <>
      <PageHeader eyebrow="Calendrier des présences" title={monthLabel} actions={<MonthNav monthDate={monthDate} onChange={setMonthDate} />} />

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        <div className="min-w-0 flex-1">
          <CalendarMonth
            monthDate={monthDate}
            attendance={attendance}
            employees={shown.employees}
            settingsFor={settingsFor}
            onDayClick={setSelectedDate}
          />
        </div>
        <div className="w-full shrink-0 lg:sticky lg:top-9 lg:w-[19rem]">
          <MonthSummaryPanel
            employees={shown.employees}
            attendance={attendance}
            monthKey={monthKey}
            monthLabel={monthLabel}
            rates={shown.rates}
            bonuses={closure?.bonuses ?? bonuses[monthKey] ?? {}}
            onSaveBonus={handleSaveBonus}
            closure={closure}
            canClose={monthKey <= currentMonthKey()}
            onCloseMonth={handleCloseMonth}
            onReopenMonth={handleReopenMonth}
          />
        </div>
      </div>

      {selectedDate && (
        <DayEditorModal
          key={selectedDate}
          dateISO={selectedDate}
          employees={settingsFor(selectedDate.slice(0, 7)).employees}
          entries={attendance[selectedDate] ?? {}}
          rates={settingsFor(selectedDate.slice(0, 7)).rates}
          readOnly={Boolean(closures[selectedDate.slice(0, 7)])}
          onClose={() => setSelectedDate(null)}
          onSave={handleSaveDay}
        />
      )}
    </>
  );
}
