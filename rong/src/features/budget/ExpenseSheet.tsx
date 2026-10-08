// "Thêm khoản chi" in three steps (progressive disclosure): amount → who paid → split between.
// Solo trips need only the first step.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Avatar, Chip, OptionRow, StepBar, TextField } from '@/components/Controls';
import { InfoRow } from '@/components/Feedback';
import { Icon, type IconName } from '@/components/Icon';
import { Sheet, SheetBody, SheetFooter, SheetHeader } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { avatar } from '@/data/seed';
import type { ExpenseCat } from '@/data/types';
import { isSolo, nameOf } from '@/features/trip/derive';
import { money } from '@/lib/format';
import { success, tap } from '@/lib/feedback';
import { useStore, useTrip } from '@/store';
import { color as c, radius, space } from '@/theme';
import { portions } from './settle';

export const ECAT: Record<ExpenseCat, { label: string; icon: IconName }> = {
  food: { label: 'Ăn uống', icon: 'food' },
  move: { label: 'Di chuyển', icon: 'bus' },
  stay: { label: 'Lưu trú', icon: 'bed' },
  fun: { label: 'Vé & vui chơi', icon: 'ticket' },
  other: { label: 'Khác', icon: 'dots' },
};

export interface ExpenseDraft { name: string; cat: ExpenseCat }

export function ExpenseSheet({ visible, initial, onClose, onSaved }: {
  visible: boolean; initial?: ExpenseDraft; onClose: () => void; onSaved: () => void;
}) {
  const trip = useTrip();
  const addExpense = useStore(st => st.addExpense);
  const solo = isSolo(trip);
  const everyone = trip.members.map(m => m.id);
  const [step, setStep] = useState(1);
  const [amt, setAmt] = useState(0);
  const [name, setName] = useState('');
  const [cat, setCat] = useState<ExpenseCat>('food');
  const [payer, setPayer] = useState(trip.me);
  const [split, setSplit] = useState<string[]>(everyone);
  const [byShare, setByShare] = useState(false);
  const [shares, setShares] = useState<Record<string, number>>({});

  // start from a clean form every time the sheet opens
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setStep(1); setAmt(0); setName(initial?.name ?? ''); setCat(initial?.cat ?? 'food'); setPayer(trip.me);
      setSplit(everyone); setByShare(false); setShares({});
    }
  }

  const press = (k: string) => {
    tap();
    setAmt(a => (k === 'del' ? Math.floor(a / 10) : Math.min(99_999_999, k === '000' ? a * 1000 : a * 10 + Number(k))));
  };
  const draft = { id: 0, name, cat, amt, payer, split, shares: byShare ? shares : undefined };
  const part = portions(draft);
  const label = (id: string) => (id === trip.me ? `Bạn (${trip.members.find(m => m.id === id)!.name})` : nameOf(trip, id));
  const last = solo ? 1 : 3;

  const save = () => {
    addExpense({ name: name.trim() || ECAT[cat].label, cat, amt, payer: solo ? trip.me : payer, split: solo ? [trip.me] : split, shares: byShare ? shares : undefined });
    success();
    onSaved();
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetHeader eyebrow={solo ? undefined : `Bước ${step} / 3`} title={['Bao nhiêu tiền?', 'Ai đã trả?', 'Chia cho ai?'][step - 1]}
        onBack={step > 1 ? () => setStep(step - 1) : undefined} onClose={onClose} />
      {!solo && <View style={{ paddingHorizontal: space.s2, paddingTop: space.s2 }}><StepBar step={step} total={3} /></View>}
      <SheetBody>
        {step === 1 && (
          <>
            <View style={{ alignItems: 'center', paddingBottom: space.s2 }}>
              <Txt v="display" accessibilityLiveRegion="polite">{money(amt)}</Txt>
              <Txt v="caption" color={c.ink600}>{amt ? 'Sửa bằng bàn phím bên dưới' : 'Nhập số tiền bằng bàn phím bên dưới'}</Txt>
            </View>
            <TextField label="Tên khoản chi" value={name} onChangeText={setName} placeholder="VD: Ăn sáng chợ Đà Lạt" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s1, paddingVertical: space.s2 }}>
              {(Object.keys(ECAT) as ExpenseCat[]).map(k => <Chip key={k} label={ECAT[k].label} icon={ECAT[k].icon} selected={cat === k} onPress={() => setCat(k)} />)}
            </ScrollView>
            <View style={s.keys}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del'].map(k => (
                <Pressable key={k} accessibilityRole="button" accessibilityLabel={k === 'del' ? 'Xoá một số' : k} onPress={() => press(k)}
                  style={({ pressed }) => [s.key, pressed && { backgroundColor: c.ink200 }]}>
                  {k === 'del' ? <Icon name="del" color={c.ink900} /> : <Txt v="title">{k}</Txt>}
                </Pressable>
              ))}
            </View>
          </>
        )}
        {step === 2 && (
          <View style={{ gap: space.s1 }}>
            {trip.members.map(m => <OptionRow key={m.id} selected={payer === m.id} onPress={() => setPayer(m.id)} title={label(m.id)} left={<Avatar uri={avatar(m.avatar)} />} />)}
          </View>
        )}
        {step === 3 && (
          <View style={{ gap: space.s1 }}>
            <View style={{ flexDirection: 'row', gap: space.s1 }}>
              <OptionRow kind="none" center title="Chia đều" selected={!byShare} onPress={() => setByShare(false)} style={{ flex: 1 }} />
              <OptionRow kind="none" center title="Theo phần" selected={byShare} onPress={() => setByShare(true)} style={{ flex: 1 }} />
            </View>
            {(trip.groups ?? []).length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s1 }} accessibilityLabel="Chọn nhanh theo nhóm con">
                <Chip label={`Cả nhóm · ${everyone.length}`} selected={split.length === everyone.length} onPress={() => setSplit(everyone)} />
                {(trip.groups ?? []).map(g => {
                  const ids = trip.members.filter(m => m.groups?.includes(g)).map(m => m.id);
                  const same = ids.length === split.length && ids.every(id => split.includes(id));
                  return <Chip key={g} label={`${g} · ${ids.length}`} selected={same} onPress={() => setSplit(ids)} />;
                })}
              </ScrollView>
            )}
            <InfoRow icon="users" tone="co" text={!split.length ? 'Chọn ít nhất 1 người'
              : byShare ? 'Mỗi người góp theo số phần, VD phòng đôi 2 phần, phòng đơn 1 phần' : `Chia đều: ${money(amt / split.length)} / người`} />
            {trip.members.map(m => {
              const on = split.includes(m.id);
              const n = shares[m.id] ?? 1;
              return (
                <View key={m.id} style={{ flexDirection: 'row', gap: space.s1, alignItems: 'center' }}>
                  <OptionRow kind="check" selected={on} title={label(m.id)} subtitle={on ? money(part[m.id] ?? 0) : 'Không chia'} left={<Avatar uri={avatar(m.avatar)} />}
                    onPress={() => setSplit(sp => (on ? sp.filter(x => x !== m.id) : [...sp, m.id]))} style={{ flex: 1 }} />
                  {byShare && on && (
                    <Pressable accessibilityRole="button" accessibilityLabel={`${label(m.id)}: ${n} phần, bấm để đổi`}
                      onPress={() => { tap(); setShares(sh => ({ ...sh, [m.id]: n >= 4 ? 1 : n + 1 })); }}
                      style={({ pressed }) => [s.share, pressed && { backgroundColor: c.co100 }]}>
                      <Txt v="bodyStrong" color={c.co700}>×{n}</Txt>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </SheetBody>
      <SheetFooter>
        {step < last
          ? <Button variant="cta" label="Tiếp" disabled={step === 1 && !amt} onPress={() => setStep(step + 1)} style={{ flex: 1 }} />
          : <Button variant="cta" label="Lưu khoản chi" disabled={!amt || !split.length} onPress={save} style={{ flex: 1 }} />}
      </SheetFooter>
    </Sheet>
  );
}

const s = StyleSheet.create({
  keys: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s1 },
  key: { width: '31.5%', flexGrow: 1, height: 56, borderRadius: radius.control, backgroundColor: c.ink100, alignItems: 'center', justifyContent: 'center' },
  share: { width: 56, minHeight: 56, borderRadius: radius.control, backgroundColor: c.co50, alignItems: 'center', justifyContent: 'center' },
});
