"use client";

import { useState } from "react";
import { Lock, LockOpen } from "lucide-react";
import { MonthClosure } from "@/lib/types";
import { Button } from "./ui/Button";
import { Modal } from "./ui/Modal";

interface MonthClosureControlsProps {
  monthLabel: string;
  closure: MonthClosure | undefined;
  total: number;
  onCloseMonth: (total: number) => Promise<void>;
  onReopenMonth: () => Promise<void>;
}

/** Clôturer ou rouvrir le mois affiché, toujours après confirmation. */
export function MonthClosureControls({ monthLabel, closure, total, onCloseMonth, onReopenMonth }: MonthClosureControlsProps) {
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setSaving(true);
    setError(null);
    try {
      await (closure ? onReopenMonth() : onCloseMonth(total));
      setConfirming(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Échec de l'enregistrement. Réessayez.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border-t border-line px-5 py-3">
      {closure && (
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-accent">
          <Lock size={13} strokeWidth={2.4} />
          Mois clôturé le {new Date(closure.closedAt).toLocaleDateString("fr-FR")}
        </p>
      )}
      <Button
        variant="secondary"
        className="w-full"
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
      >
        {closure ? <LockOpen size={15} /> : <Lock size={15} />}
        {closure ? "Rouvrir le mois" : "Clôturer le mois"}
      </Button>

      {confirming && (
        <Modal
          open
          onOpenChange={(open) => !open && setConfirming(false)}
          title={`${closure ? "Rouvrir" : "Clôturer"} ${monthLabel} ?`}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirming(false)} disabled={saving}>
                Annuler
              </Button>
              <Button variant={closure ? "danger" : "primary"} onClick={handleConfirm} disabled={saving}>
                {saving ? "Enregistrement…" : closure ? "Rouvrir" : "Clôturer"}
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-ink-soft">
            {closure ? (
              <>
                Les présences et les primes seront de nouveau modifiables, et la paie sera recalculée avec les tarifs, les
                rôles et les salaires <strong className="text-ink">actuels</strong>. Le total peut donc changer.
              </>
            ) : (
              <>
                Le total de <strong className="text-ink">{total.toLocaleString("fr-FR")} DA</strong> sera figé. Les présences
                et les primes ne seront plus modifiables, et un changement de tarif, de rôle ou de salaire n&apos;aura plus
                d&apos;effet sur ce mois.
              </>
            )}
          </p>
          {error && <p className="mt-3 rounded-md bg-danger-wash px-3 py-2 text-sm font-medium text-danger">{error}</p>}
        </Modal>
      )}
    </div>
  );
}
