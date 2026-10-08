// Tab 3 · Quỹ nhóm (solo: Chi tiêu) — budget, who owes whom, spending by category, expenses.
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/Button';
import { IconTile, ListRow } from '@/components/Cards';
import { Avatar } from '@/components/Controls';
import { Banner, EmptyState } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { AppHeader, Dock } from '@/components/Layout';
import { BellButton, SectionTitle } from '@/components/More';
import { Txt } from '@/components/Txt';
import { avatar } from '@/data/seed';
import type { ExpenseCat } from '@/data/types';
import { ECAT, ExpenseSheet } from '@/features/budget/ExpenseSheet';
import { debts, spentBy, totalSpent } from '@/features/budget/settle';
import { isSolo, nameOf, unread } from '@/features/trip/derive';
import { money, pct } from '@/lib/format';
import { useStore, useTrip } from '@/store';
import { color as c, elevation, radius, space } from '@/theme';

export default function BudgetScreen() {
  const trip = useTrip();
  const { flash, settle, clearFlash } = useStore(useShallow(st => ({ flash: st.flash, settle: st.settle, clearFlash: st.clearFlash })));
  const [adding, setAdding] = useState(false);
  const solo = isSolo(trip);
  const spent = totalSpent(trip.expenses);
  const owed = useMemo(() => debts(trip.expenses, trip.members.map(m => m.id)), [trip.expenses, trip.members]);
  const byCat = useMemo(() => {
    const m: Partial<Record<ExpenseCat, number>> = {};
    for (const x of trip.expenses) if (x.cat !== 'settle') m[x.cat] = (m[x.cat] ?? 0) + x.amt;
    return (Object.entries(m) as [ExpenseCat, number][]).sort((a, b) => b[1] - a[1]);
  }, [trip.expenses]);
  const max = Math.max(1, ...byCat.map(([, v]) => v));
  const mine = spentBy(trip.expenses, trip.me);
  const over = spent > trip.budget;

  useEffect(() => {
    if (!flash?.startsWith('e')) return;
    const t = setTimeout(clearFlash, 1800);
    return () => clearTimeout(t);
  }, [flash, clearFlash]);

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title={solo ? 'Chi tiêu' : 'Quỹ nhóm'} caption={`Ngân sách ${money(trip.budget)}`} back onBack={() => router.navigate('/')}
        right={<BellButton count={unread(trip)} onPress={() => router.navigate('/trip/activity')} />}>
        <View>
          <Txt v="caption" color={c.co50}>Đã chi{solo ? '' : ` · phần của bạn ${money(mine)}`}</Txt>
          <Txt v="display" color={c.white}>{money(spent)}</Txt>
          <View style={s.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round((spent / trip.budget) * 100) }}>
            <View style={[s.fill, { width: `${Math.min(100, (spent / trip.budget) * 100)}%` }]} />
          </View>
          <Txt v="caption" color={c.co50} style={{ marginTop: space.s1 }}>
            {over ? `Vượt ngân sách ${money(spent - trip.budget)}` : `${pct(spent / trip.budget)} ngân sách · còn ${money(trip.budget - spent)}`}
          </Txt>
        </View>
      </AppHeader>

      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s1 }}>
        {over && <Banner tone="err" title="Đã vượt ngân sách" body="Cân nhắc bớt chi hoặc tăng ngân sách cho chuyến đi." />}
        {!solo && (
          <>
            <SectionTitle title="Cần thanh toán" right={owed.length ? <Txt v="caption" color={c.ink600}>{owed.length} khoản</Txt> : undefined} />
            {owed.length ? owed.map(d => (
              <ListRow key={`${d.from}-${d.to}`} left={<Avatar uri={avatar(trip.members.find(m => m.id === d.from)!.avatar)} />}
                title={`${nameOf(trip, d.from)} → ${nameOf(trip, d.to)}`} subtitle={money(d.amt)}
                right={<Button variant="secondary" label="Đã trả" onPress={() => settle(d)} />} />
            )) : <Banner tone="ok" title="Đã tất toán" body="Cả nhóm đã hết nợ nhau." />}
          </>
        )}

        {byCat.length > 0 && (
          <>
            <SectionTitle title="Theo hạng mục" />
            <View style={[s.card, elevation.card]}>
              {byCat.map(([k, v]) => (
                <View key={k} style={{ gap: space.s1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s1 }}>
                    <Icon name={ECAT[k].icon} size={16} color={c.ink700} />
                    <Txt v="label" style={{ flex: 1 }}>{ECAT[k].label}</Txt>
                    <Txt v="label">{money(v)}</Txt>
                  </View>
                  <View style={s.bar}><View style={[s.barFill, { width: `${(v / max) * 100}%` }]} /></View>
                </View>
              ))}
            </View>
          </>
        )}

        <SectionTitle title="Khoản chi" right={<Txt v="caption" color={c.ink600}>{trip.expenses.length} mục</Txt>} />
        {!trip.expenses.length && <EmptyState icon="wallet" title="Chưa có khoản chi nào" body="Ghi lại mỗi lần trả tiền, app sẽ tự tính ai nợ ai." />}
        {[...trip.expenses].reverse().map(x => x.cat === 'settle'
          ? <ListRow key={x.id} left={<IconTile icon="check" />} title={`${nameOf(trip, x.payer)} đã trả ${nameOf(trip, x.split[0])}`} subtitle="Thanh toán"
              right={<Txt v="bodyStrong">{money(x.amt)}</Txt>} flash={flash === `e${x.id}`} />
          : <ListRow key={x.id} left={<IconTile icon={ECAT[x.cat].icon} />} title={x.name}
              subtitle={solo ? ECAT[x.cat].label : `${nameOf(trip, x.payer)} trả · ${x.shares ? 'chia theo phần' : `chia ${x.split.length}`}`}
              right={<Txt v="bodyStrong">{money(x.amt)}</Txt>} flash={flash === `e${x.id}`} />)}
      </ScrollView>

      <Dock><Button variant="cta" icon="plus" label="Thêm khoản chi" onPress={() => setAdding(true)} /></Dock>
      <ExpenseSheet visible={adding} onClose={() => setAdding(false)} onSaved={() => setAdding(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  track: { height: 8, borderRadius: 4, backgroundColor: c.co600, overflow: 'hidden', marginTop: space.s1 },
  fill: { height: 8, borderRadius: 4, backgroundColor: c.white },
  card: { backgroundColor: c.white, borderRadius: radius.card, padding: space.s2, gap: space.s2 },
  bar: { height: 8, borderRadius: 4, backgroundColor: c.ink100, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: c.co500 },
});
