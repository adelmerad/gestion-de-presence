"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AttendanceStore, canGetMonthBonus, Employee, MonthClosure, Rates } from "@/lib/types";
import { monthlyTotals } from "@/lib/payroll";
import { ROLE_STYLES } from "@/lib/roleStyles";
import { BonusModal } from "./BonusModal";
import { MonthClosureControls } from "./MonthClosureControls";

interface MonthSummaryPanelProps {
  employees: Employee[];
  attendance: AttendanceStore;
  monthKey: string;
  monthLabel: string;
  rates: Rates;
  /** Primes du mois affiché, par id d'employé. */
  bonuses: Record<string, number>;
  onSaveBonus: (employeeId: string, amount: number) => Promise<void>;
  /** Présent si le mois est clôturé: tout est alors en lecture seule. */
  closure: MonthClosure | undefined;
  canClose: boolean;
  onCloseMonth: (total: number) => Promise<void>;
  onReopenMonth: () => Promise<void>;
}

const formatDA = (n: number) => n.toLocaleString("fr-FR");

/** Récapitulatif présenté comme une fiche de paie: lignes à points de conduite, total souligné double. */
export function MonthSummaryPanel({
  employees,
  attendance,
  monthKey,
  monthLabel,
  rates,
  bonuses,
  onSaveBonus,
  closure,
  canClose,
  onCloseMonth,
  onReopenMonth,
}: MonthSummaryPanelProps) {
  const { perEmployee, grandTotal } = monthlyTotals(employees, attendance, monthKey, rates, bonuses);
  const [bonusEmployee, setBonusEmployee] = useState<Employee | null>(null);

  return (
    <section className="rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <header className="border-b border-dashed border-line px-5 pb-3 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">Fiche de paie</p>
        <h2 className="font-display text-2xl leading-tight text-ink first-letter:uppercase">{monthLabel}</h2>
      </header>

      <ul className="px-5 py-2">
        {perEmployee.map(({ employee, count, bonusScans, fixed, bonus, total }) => {
          const unit = employee.role === "manipulateur" ? "scanner" : "jour";
          return (
            <li key={employee.id} className="flex items-end gap-2 py-2">
              <div className="min-w-0">
                <p className={`truncate border-l-2 pl-2 text-sm font-semibold leading-tight text-ink ${ROLE_STYLES[employee.role].border}`}>
                  {employee.name}
                  {!employee.active && <span className="ml-1.5 text-xs font-normal text-ink-faint">inactif</span>}
                </p>
                <p className="pl-2.5 font-mono text-[11px] text-ink-soft">
                  {fixed && <span className="text-accent">Fixe · </span>}
                  {count} {unit}
                  {count > 1 ? "s" : ""}
                  {bonusScans > 0 && (
                    <span className="text-manip">
                      {" "}
                      · {bonusScans} scanner{bonusScans > 1 ? "s" : ""}
                    </span>
                  )}
                </p>
                {closure && bonus > 0 && (
                  <p className="pl-2.5 text-xs font-semibold text-accent">Prime +{formatDA(bonus)} DA</p>
                )}
                {!closure && canGetMonthBonus(employee.role) && (
                  <button
                    type="button"
                    onClick={() => setBonusEmployee(employee)}
                    className={`-ml-0.5 mt-0.5 flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors hover:bg-paper ${
                      bonus > 0 ? "text-accent" : "text-ink-soft hover:text-ink"
                    }`}
                  >
                    {bonus > 0 ? (
                      <>Prime +{formatDA(bonus)} DA</>
                    ) : (
                      <>
                        <Plus size={12} strokeWidth={2.4} />
                        Prime
                      </>
                    )}
                  </button>
                )}
              </div>
              <span className="mb-1.5 min-w-4 flex-1 border-b border-dotted border-ink-faint/50" />
              <span className={`font-mono text-sm tabular-nums ${total > 0 ? "text-ink" : "text-ink-faint"}`}>
                {formatDA(total)}
              </span>
            </li>
          );
        })}
        {perEmployee.length === 0 && <li className="py-4 text-sm text-ink-soft">Aucune donnée ce mois-ci.</li>}
      </ul>

      <footer className="mx-5 flex items-baseline justify-between border-t-[3px] border-double border-ink/80 pb-4 pt-3">
        <span className="font-display text-xl text-ink">Total à verser</span>
        <span className="font-mono text-lg font-bold tabular-nums text-accent">
          {formatDA(grandTotal)} <span className="text-xs font-semibold text-ink-soft">DA</span>
        </span>
      </footer>

      {(closure || canClose) && (
        <MonthClosureControls
          key={monthKey}
          monthLabel={monthLabel}
          closure={closure}
          total={grandTotal}
          onCloseMonth={onCloseMonth}
          onReopenMonth={onReopenMonth}
        />
      )}

      {bonusEmployee && (
        <BonusModal
          key={`${monthKey}:${bonusEmployee.id}`}
          employee={bonusEmployee}
          monthLabel={monthLabel}
          amount={bonuses[bonusEmployee.id] ?? 0}
          onClose={() => setBonusEmployee(null)}
          onSave={async (amount) => {
            await onSaveBonus(bonusEmployee.id, amount);
            setBonusEmployee(null);
          }}
        />
      )}
    </section>
  );
}
