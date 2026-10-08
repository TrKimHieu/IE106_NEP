// Who owes whom, with as few transfers as possible (greedy: largest debtor pays largest creditor).
import type { Expense } from '@/data/types';

export interface Debt { from: string; to: string; amt: number }

/** What each person must cover of one expense: equal split, or proportional to `shares` ("chia theo phần"). */
export function portions(x: Expense): Record<string, number> {
  const w = x.split.map(id => Math.max(0, x.shares?.[id] ?? 1));
  const total = w.reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(x.split.map((id, i) => [id, (x.amt * w[i]) / total]));
}

export function balances(expenses: Expense[], memberIds: string[]): Record<string, number> {
  const b: Record<string, number> = Object.fromEntries(memberIds.map(id => [id, 0]));
  for (const x of expenses) {
    b[x.payer] = (b[x.payer] ?? 0) + x.amt;
    for (const [id, v] of Object.entries(portions(x))) b[id] = (b[id] ?? 0) - v;
  }
  return b;
}

export function debts(expenses: Expense[], memberIds: string[]): Debt[] {
  const b = balances(expenses, memberIds);
  const creditors: { id: string; v: number }[] = [];
  const debtors: { id: string; v: number }[] = [];
  for (const id of Object.keys(b)) {
    const v = Math.round(b[id]);
    if (v > 500) creditors.push({ id, v });
    else if (v < -500) debtors.push({ id, v: -v });
  }
  creditors.sort((a, b) => b.v - a.v);
  debtors.sort((a, b) => b.v - a.v);
  const out: Debt[] = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amt = Math.min(debtors[i].v, creditors[j].v);
    out.push({ from: debtors[i].id, to: creditors[j].id, amt });
    debtors[i].v -= amt;
    creditors[j].v -= amt;
    if (debtors[i].v <= 500) i++;
    if (creditors[j].v <= 500) j++;
  }
  return out.filter(d => d.amt >= 1000);
}

export const totalSpent = (expenses: Expense[]) =>
  expenses.filter(x => x.cat !== 'settle').reduce((s, x) => s + x.amt, 0);

/** Spending of one member (their share of every real expense). */
export const spentBy = (expenses: Expense[], id: string) =>
  expenses.filter(x => x.cat !== 'settle').reduce((s, x) => s + (portions(x)[id] ?? 0), 0);
