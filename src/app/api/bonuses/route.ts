import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readClosures, readEmployees, setBonus } from "@/lib/db";
import { canGetMonthBonus } from "@/lib/types";

const putSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mois invalide"),
  employeeId: z.string().min(1),
  // 0 = retirer la prime.
  amount: z.number().int().min(0),
});

export async function PUT(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Requête invalide" }, { status: 400 });
  }

  const { month, employeeId, amount } = parsed.data;
  if ((await readClosures())[month]) {
    return NextResponse.json({ error: "Ce mois est clôturé. Rouvrez-le pour le modifier." }, { status: 409 });
  }
  const employee = (await readEmployees()).find((e) => e.id === employeeId);
  if (!employee) {
    return NextResponse.json({ error: "Employé introuvable" }, { status: 404 });
  }
  if (!canGetMonthBonus(employee.role)) {
    return NextResponse.json({ error: "La prime est réservée aux techniciens et réceptionnistes." }, { status: 400 });
  }

  await setBonus(month, employeeId, amount);

  return NextResponse.json({ month, employeeId, amount });
}
