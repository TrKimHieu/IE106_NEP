import { DALAT_EXPENSES, seedTrips } from '@/data/seed';
import type { Expense } from '@/data/types';
import { balances, debts, portions, spentBy, totalSpent } from '../settle';

const CREW = ['ma', 'kh', 'li', 'tu'];

describe('settle', () => {
  it('needs exactly two transfers for the Đà Lạt seed data', () => {
    expect(debts(DALAT_EXPENSES, CREW)).toEqual([
      { from: 'li', to: 'ma', amt: 900_000 },
      { from: 'tu', to: 'kh', amt: 300_000 },
    ]);
  });
  it('balances always sum to zero', () => {
    const sum = Object.values(balances(DALAT_EXPENSES, CREW)).reduce((a, b) => a + b, 0);
    expect(Math.abs(sum)).toBeLessThan(1);
  });
  it('is fully settled after recording every transfer', () => {
    const paid: Expense[] = debts(DALAT_EXPENSES, CREW).map((d, i) => ({ id: 100 + i, name: 'Thanh toán', cat: 'settle', amt: d.amt, payer: d.from, split: [d.to] }));
    expect(debts([...DALAT_EXPENSES, ...paid], CREW)).toEqual([]);
  });
  it('does not count settlements as spending', () => {
    const paid: Expense = { id: 9, name: 'Thanh toán', cat: 'settle', amt: 900_000, payer: 'li', split: ['ma'] };
    expect(totalSpent([...DALAT_EXPENSES, paid])).toBe(3_600_000);
  });
  it('splits by shares ("chia theo phần")', () => {
    const x: Expense = { id: 1, name: 'Phòng', cat: 'stay', amt: 900_000, payer: 'ma', split: ['ma', 'kh'], shares: { ma: 2, kh: 1 } };
    expect(portions(x)).toEqual({ ma: 600_000, kh: 300_000 });
    expect(debts([x], ['ma', 'kh'])).toEqual([{ from: 'kh', to: 'ma', amt: 300_000 }]);
    expect(spentBy([x], 'ma')).toBe(600_000);
  });
  it('ships the finished Sa Pa trip fully settled', () => {
    const sapa = seedTrips()['sapa-0209'];
    expect(debts(sapa.expenses, sapa.members.map(m => m.id))).toEqual([]);
  });
});
