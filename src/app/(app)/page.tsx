import { readAttendance, readBonuses, readClosures, readEmployees, readRates } from "@/lib/db";
import { HomeClient } from "@/components/HomeClient";

// Les données viennent d'un fichier local qui change en permanence:
// cette page ne doit jamais être mise en cache/pré-générée statiquement.
export const dynamic = "force-dynamic";

export default async function Home() {
  const [employees, attendance, rates, bonuses, closures] = await Promise.all([
    readEmployees(),
    readAttendance(),
    readRates(),
    readBonuses(),
    readClosures(),
  ]);

  return (
    <HomeClient
      employees={employees}
      initialAttendance={attendance}
      rates={rates}
      initialBonuses={bonuses}
      initialClosures={closures}
    />
  );
}
