import { z } from "zod";

export const worksheetRowSchema = z.record(z.string(), z.unknown());
export const reconciliationInputSchema = z.object({
  accountsReceivable: z.array(worksheetRowSchema).default([]),
  accountsPayable: z.array(worksheetRowSchema).default([]),
  journalEntries: z.array(worksheetRowSchema).default([]),
  tolerance: z.number().nonnegative().default(0.01),
  currency: z.string().default("USD"),
});

export type ReconciliationInput = z.input<typeof reconciliationInputSchema>;

type RowKind = "AR" | "AP" | "JE";
type NormalizedRow = {
  kind: RowKind;
  key: string;
  amount: number;
  currency: string;
  date: string | null;
  party: string | null;
  sourceRow: number;
};

export type ReconciliationIssue = {
  severity: "critical" | "warning" | "info";
  type: "missing-journal-entry" | "amount-variance" | "duplicate" | "unbalanced-journal-entry";
  key: string;
  message: string;
  expected?: number;
  observed?: number;
  sourceRows: number[];
};

const aliases: Record<RowKind, Record<string, string[]>> = {
  AR: {
    key: ["paymentId", "invoiceId", "documentId", "reference", "id"],
    amount: ["amount", "paymentAmount", "invoiceAmount", "total"],
    party: ["customer", "customerName", "account", "name"],
    date: ["paymentDate", "invoiceDate", "date"],
  },
  AP: {
    key: ["paymentId", "invoiceId", "documentId", "reference", "id"],
    amount: ["amount", "paymentAmount", "invoiceAmount", "total"],
    party: ["vendor", "vendorName", "supplier", "account", "name"],
    date: ["paymentDate", "invoiceDate", "date"],
  },
  JE: {
    key: ["paymentId", "invoiceId", "documentId", "reference", "entryId", "id"],
    amount: ["amount", "paymentAmount", "total", "debit", "credit"],
    party: ["vendor", "customer", "account", "name"],
    date: ["postingDate", "date"],
  },
};

function firstValue(row: Record<string, unknown>, names: string[]): unknown {
  const entries = Object.entries(row);
  for (const name of names) {
    const exact = row[name] ?? row[name.toLowerCase()];
    if (exact !== undefined && exact !== null && exact !== "") return exact;
    const found = entries.find(([key]) => key.toLowerCase() === name.toLowerCase());
    if (found?.[1] !== undefined && found[1] !== null && found[1] !== "") return found[1];
  }
  return undefined;
}

function numberValue(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const parsed = Number(String(value ?? "").replace(/[$,]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalize(row: Record<string, unknown>, kind: RowKind, sourceRow: number, currency: string): NormalizedRow {
  const key = String(firstValue(row, aliases[kind].key) ?? `unkeyed-${kind}-${sourceRow}`).trim();
  const amount = numberValue(firstValue(row, aliases[kind].amount));
  return {
    kind,
    key,
    amount: Math.abs(amount),
    currency: String(firstValue(row, ["currency", "ccy"]) ?? currency),
    date: String(firstValue(row, aliases[kind].date) ?? "") || null,
    party: String(firstValue(row, aliases[kind].party) ?? "") || null,
    sourceRow,
  };
}

function grouped(rows: NormalizedRow[]): Map<string, NormalizedRow[]> {
  return rows.reduce((result, row) => {
    const existing = result.get(row.key) ?? [];
    existing.push(row);
    result.set(row.key, existing);
    return result;
  }, new Map<string, NormalizedRow[]>());
}

export function reconcileFinancialRecords(input: ReconciliationInput) {
  const parsed = reconciliationInputSchema.parse(input);
  const ar = parsed.accountsReceivable.map((row, index) => normalize(row, "AR", index + 2, parsed.currency));
  const ap = parsed.accountsPayable.map((row, index) => normalize(row, "AP", index + 2, parsed.currency));
  const je = parsed.journalEntries.map((row, index) => normalize(row, "JE", index + 2, parsed.currency));
  const issues: ReconciliationIssue[] = [];
  const sourceRows = [...ar, ...ap];
  const expected = grouped(sourceRows);
  const observed = grouped(je);

  for (const [key, rows] of expected) {
    const expectedAmount = rows.reduce((sum, row) => sum + row.amount, 0);
    const observedRows = observed.get(key) ?? [];
    const observedAmount = observedRows.reduce((sum, row) => sum + row.amount, 0);
    if (observedRows.length === 0) {
      issues.push({
        severity: "critical",
        type: "missing-journal-entry",
        key,
        message: `No journal entry/payment was found for ${key}.`,
        expected: expectedAmount,
        observed: 0,
        sourceRows: rows.map((row) => row.sourceRow),
      });
    } else if (Math.abs(expectedAmount - observedAmount) > parsed.tolerance) {
      issues.push({
        severity: "critical",
        type: "amount-variance",
        key,
        message: `Journal amount differs from AR/AP by more than the tolerance.`,
        expected: expectedAmount,
        observed: observedAmount,
        sourceRows: [...rows, ...observedRows].map((row) => row.sourceRow),
      });
    }
  }

  for (const [key, rows] of observed) {
    if (rows.length > 1) {
      issues.push({
        severity: "warning",
        type: "duplicate",
        key,
        message: `Multiple journal rows share the same reconciliation key; review for duplicate posting.`,
        observed: rows.reduce((sum, row) => sum + row.amount, 0),
        sourceRows: rows.map((row) => row.sourceRow),
      });
    }
  }

  const totalExpected = sourceRows.reduce((sum, row) => sum + row.amount, 0);
  const totalObserved = je.reduce((sum, row) => sum + row.amount, 0);
  return {
    status: issues.some((issue) => issue.severity === "critical") ? "attention-required" as const : "ready-for-approval" as const,
    currency: parsed.currency,
    tolerance: parsed.tolerance,
    counts: { accountsReceivable: ar.length, accountsPayable: ap.length, journalEntries: je.length },
    totals: { expected: totalExpected, observed: totalObserved, variance: totalObserved - totalExpected },
    issues,
    approval: {
      required: true,
      message: "No journal entry, correction, or export may be posted until a human approves this reconciliation.",
    },
  };
}
