"use client";

import { useState } from "react";
import { Employee } from "@/lib/types";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";

interface BonusModalProps {
  employee: Employee;
  monthLabel: string;
  amount: number; // prime actuelle, 0 = aucune
  onClose: () => void;
  onSave: (amount: number) => Promise<void>;
}

/** Saisie de la prime du mois d'un(e) technicien(ne) ou réceptionniste. */
export function BonusModal({ employee, monthLabel, amount, onClose, onSave }: BonusModalProps) {
  const [value, setValue] = useState(amount > 0 ? String(amount) : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: number) {
    setSaving(true);
    setError(null);
    try {
      await onSave(next);
    } catch {
      setError("Échec de l'enregistrement. Réessayez.");
      setSaving(false);
    }
  }

  function handleSubmit() {
    const next = Number(value);
    if (!(next > 0)) {
      setError("Indiquez le montant de la prime.");
      return;
    }
    save(next);
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Prime de ${employee.name}`}
      description={`Ajoutée au total de ${monthLabel}.`}
      footer={
        <>
          {amount > 0 && (
            <Button variant="danger" className="mr-auto" onClick={() => save(0)} disabled={saving}>
              Retirer
            </Button>
          )}
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={saving}>
            {saving ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <label className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-ink">Montant de la prime</span>
          <span className="flex h-10 items-center gap-2 rounded-md border border-line bg-surface px-3 focus-within:border-accent">
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              placeholder="0"
              value={value}
              onChange={(e) => {
                setValue(e.target.value.replace(/\D/g, "").slice(0, 7));
                setError(null);
              }}
              className="w-28 bg-transparent text-right font-mono text-base font-semibold tabular-nums text-ink outline-none placeholder:text-ink-faint"
              aria-label={`Prime de ${employee.name} en DA`}
            />
            <span className="font-mono text-xs font-semibold text-ink-soft">DA</span>
          </span>
        </label>
        {error && <p className="rounded-md bg-danger-wash px-3 py-2 text-sm font-medium text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
