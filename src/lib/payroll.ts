import { APP_START_MONTH, AttendanceStore, AttendanceValue, canDoBonusScans, Employee, Rates } from "./types";

/** L'employé tel qu'il est payé ce mois-là: avant le début de son salaire fixe, il est payé à la journée. */
export function employeeForMonth(employee: Employee, monthKey: string): Employee {
  if (!employee.monthlySalary || monthKey >= (employee.fixedSalaryFrom ?? APP_START_MONTH)) return employee;
  return { ...employee, monthlySalary: null };
}

export function dailyPay(employee: Employee, value: AttendanceValue | undefined, rates: Rates): number {
  if (value === undefined) return 0;
  const role = employee.role;
  // Salaire fixe: la présence ne rapporte rien de plus, seuls les scanners en plus s'ajoutent.
  if (employee.monthlySalary) {
    return typeof value === "number" && canDoBonusScans(role) ? value * rates.scanBonus : 0;
  }
  switch (role) {
    case "chef":
      return 0; // le responsable du centre n'est pas payé via l'application
    case "medecin":
      return typeof value === "number" ? value : 0; // montant saisi à la main
    case "manipulateur":
      return typeof value === "number" ? value * rates.manipulateur : 0;
    default: {
      // Tarif propre à l'employé s'il en a un, sinon celui de son rôle.
      const dayRate = employee.dailyRate ?? rates[role];
      // Présent (true), ou présent avec des scanners en plus (nombre).
      if (typeof value === "number") {
        return canDoBonusScans(role) ? dayRate + value * rates.scanBonus : dayRate;
      }
      return dayRate;
    }
  }
}

/** Nombre de jours travaillés, ou de scanners pour le manipulateur. */
export function dailyCount(role: Employee["role"], value: AttendanceValue | undefined): number {
  if (value === undefined) return 0;
  if (role === "manipulateur") {
    return typeof value === "number" ? value : 0;
  }
  return 1;
}

/** Scanners faits ce jour-là: ceux du manipulateur, ou faits en plus par un autre employé. */
export function dailyScans(role: Employee["role"], value: AttendanceValue | undefined): number {
  if (typeof value !== "number") return 0;
  return role === "manipulateur" || canDoBonusScans(role) ? value : 0;
}

export interface EmployeeMonthTotal {
  employee: Employee;
  count: number;
  /** Scanners faits en plus (hors manipulateur, dont count est déjà le nombre de scanners). */
  bonusScans: number;
  /** Payé au salaire mensuel fixe (inclus dans total). */
  fixed: boolean;
  /** Prime du mois en DA (incluse dans total). */
  bonus: number;
  total: number;
}

export interface MonthTotals {
  perEmployee: EmployeeMonthTotal[];
  grandTotal: number;
}

/**
 * Calcule les totaux du mois (monthKey au format "YYYY-MM").
 * Inclut tous les employés actifs (même à 0), et les employés inactifs
 * uniquement s'ils ont des entrées ce mois-là, pour ne pas faire
 * disparaître l'historique de paie d'un employé qui a quitté.
 * Le médecin chef n'apparaît pas: il n'est pas payé via l'application.
 * `bonuses`: primes du mois, par id d'employé.
 */
export function monthlyTotals(
  employees: Employee[],
  store: AttendanceStore,
  monthKey: string,
  rates: Rates,
  bonuses: Record<string, number> = {},
): MonthTotals {
  const datesInMonth = Object.keys(store).filter((d) => d.startsWith(monthKey));

  const relevantEmployees = employees.map((emp) => employeeForMonth(emp, monthKey)).filter((emp) => {
    if (emp.role === "chef") return false;
    if (emp.active || bonuses[emp.id]) return true;
    return datesInMonth.some((date) => store[date][emp.id] !== undefined);
  });

  const perEmployee: EmployeeMonthTotal[] = relevantEmployees.map((employee) => {
    let count = 0;
    let bonusScans = 0;
    const bonus = bonuses[employee.id] ?? 0;
    let total = (employee.monthlySalary ?? 0) + bonus;
    for (const date of datesInMonth) {
      const value = store[date][employee.id];
      count += dailyCount(employee.role, value);
      if (employee.role !== "manipulateur") bonusScans += dailyScans(employee.role, value);
      total += dailyPay(employee, value, rates);
    }
    return { employee, count, bonusScans, fixed: Boolean(employee.monthlySalary), bonus, total };
  });

  const grandTotal = perEmployee.reduce((sum, e) => sum + e.total, 0);

  return { perEmployee, grandTotal };
}

/** Total d'un jour. `employees`: déjà passés par employeeForMonth. */
export function dayTotal(employees: Employee[], dayEntries: Record<string, AttendanceValue>, rates: Rates): number {
  return employees.reduce((sum, emp) => sum + dailyPay(emp, dayEntries[emp.id], rates), 0);
}
