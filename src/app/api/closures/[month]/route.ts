import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addClosure, readAttendance, readBonuses, readEmployees, readRates, removeClosure } from "@/lib/db";
import { currentMonthKey } from "@/lib/dates";
import { monthlyTotals } from "@/lib/payroll";
import { MonthClosure } from "@/lib/types";

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mois invalide");
// Total affiché à l'écran au moment de clôturer.
const putSchema = z.object({ total: z.number().int().min(0) });

type Context = { params: Promise<{ month: string }> };

/** Clôture le mois avec les réglages actuels. */
export async function PUT(request: NextRequest, { params }: Context) {
  const month = monthSchema.safeParse((await params).month);
  const body = putSchema.safeParse(await request.json().catch(() => null));
  if (!month.success || !body.success) {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  if (month.data > currentMonthKey()) {
    return NextResponse.json({ error: "Un mois futur ne peut pas être clôturé." }, { status: 400 });
  }

  const [employees, rates, bonusStore, attendance] = await Promise.all([
    readEmployees(),
    readRates(),
    readBonuses(),
    readAttendance(),
  ]);
  const bonuses = bonusStore[month.data] ?? {};

  // Un autre téléphone a pu modifier les données: on ne fige que le total vérifié à l'écran.
  if (monthlyTotals(employees, attendance, month.data, rates, bonuses).grandTotal !== body.data.total) {
    return NextResponse.json({ error: "Les données ont changé. Rechargez la page et vérifiez le total." }, { status: 409 });
  }

  const closure: MonthClosure = { closedAt: new Date().toISOString(), employees, rates, bonuses };
  if (!(await addClosure(month.data, closure))) {
    return NextResponse.json({ error: "Ce mois est déjà clôturé. Rechargez la page." }, { status: 409 });
  }
  return NextResponse.json(closure, { status: 201 });
}

/** Rouvre le mois: la paie est de nouveau calculée avec les réglages actuels. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const month = monthSchema.safeParse((await params).month);
  if (!month.success) {
    return NextResponse.json({ error: "Mois invalide" }, { status: 400 });
  }
  await removeClosure(month.data);
  return NextResponse.json({ month: month.data });
}
