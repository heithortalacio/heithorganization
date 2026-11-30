"use client";

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PERIOD_LABELS, periodRange, type Period } from "@/lib/tasks/period";

const KINDS: Period["kind"][] = ["today", "week", "month", "all", "custom"];

interface Props {
  value: Period;
  now: Date;
  onChange(period: Period): void;
}

function parseLocalDate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function PeriodPicker({ value, now, onChange }: Props) {
  const range = periodRange(value, now);

  function select(kind: Period["kind"]) {
    if (kind === "custom") {
      const current = range ?? periodRange({ kind: "week" }, now)!;
      onChange({ kind: "custom", from: current.start, to: current.end });
    } else {
      onChange({ kind });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="tablist" aria-label="Período" className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-surface-muted p-1">
        {KINDS.map((kind) => (
          <button
            key={kind}
            role="tab"
            type="button"
            aria-selected={value.kind === kind}
            onClick={() => select(kind)}
            className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm text-muted aria-selected:bg-surface aria-selected:font-medium aria-selected:text-text aria-selected:shadow-sm"
          >
            {PERIOD_LABELS[kind]}
          </button>
        ))}
      </div>

      {value.kind === "custom" ? (
        <div className="flex items-center gap-2 text-sm">
          <input
            type="date"
            aria-label="De"
            value={format(value.from, "yyyy-MM-dd")}
            onChange={(e) => e.target.value && onChange({ ...value, from: parseLocalDate(e.target.value) })}
            className="input h-9 w-auto py-1"
          />
          <span className="text-muted">até</span>
          <input
            type="date"
            aria-label="Até"
            value={format(value.to, "yyyy-MM-dd")}
            onChange={(e) => e.target.value && onChange({ ...value, to: parseLocalDate(e.target.value) })}
            className="input h-9 w-auto py-1"
          />
        </div>
      ) : (
        range && (
          <span className="text-sm text-muted">
            {format(range.start, "d MMM", { locale: ptBR })}
            {value.kind !== "today" && ` – ${format(range.end, "d MMM", { locale: ptBR })}`}
          </span>
        )
      )}
    </div>
  );
}
