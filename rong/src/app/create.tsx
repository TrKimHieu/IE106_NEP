// Tạo chuyến đi in four steps; the last one builds a suggested itinerary.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { CAT } from '@/components/Cards';
import { Chip, OptionRow, TextField } from '@/components/Controls';
import { InfoRow } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { AppHeader, Dock } from '@/components/Layout';
import { SectionTitle, Stepper } from '@/components/More';
import { Txt } from '@/components/Txt';
import { DESTINATIONS, img } from '@/data/seed';
import type { Pace, PlaceCat } from '@/data/types';
import { InviteCard } from '@/features/trip/Invite';
import { ddmm, lengthLabel, nextSaturdays, toISO, weekday } from '@/lib/dates';
import { success, tap } from '@/lib/feedback';
import { money } from '@/lib/format';
import { newCode, useStore } from '@/store';
import { color as c, elevation, radius, space } from '@/theme';

const PACES: [Pace, string, string][] = [
  ['relaxed', 'Thong thả', 'Tối đa 3 điểm mỗi ngày, nhiều thời gian nghỉ'],
  ['normal', 'Vừa phải', 'Khoảng 4 điểm mỗi ngày'],
  ['packed', 'Đi nhiều nơi', 'Tối đa 5 điểm mỗi ngày'],
];
const BUDGETS = [1_000_000, 2_000_000, 3_000_000, 5_000_000];
const TITLES = ['Đi đâu?', 'Khi nào, mấy người?', 'Nhóm thích gì?', 'Rủ bạn bè'];

export default function CreateTrip() {
  const createTrip = useStore(s => s.createTrip);
  const showToast = useStore(s => s.showToast);
  const saturdays = useMemo(() => nextSaturdays(new Date(), 8), []);
  const [code] = useState(newCode);
  const [step, setStep] = useState(1);
  const [dest, setDest] = useState('');
  const [start, setStart] = useState(toISO(saturdays[1]));
  const [days, setDays] = useState(3);
  const [size, setSize] = useState(4);
  const [name, setName] = useState('');
  const [interests, setInterests] = useState<PlaceCat[]>(['food', 'nature']);
  const [pace, setPace] = useState<Pace>('normal');
  const [budget, setBudget] = useState(2_000_000);
  const [busy, setBusy] = useState(false);

  const d = DESTINATIONS.find(x => x.id === dest);
  const tripName = name.trim() || (d ? `${d.name} tháng ${Number(start.slice(5, 7))}` : '');
  const back = () => (step > 1 ? setStep(step - 1) : router.back());

  const finish = () => {
    if (!d) return;
    setBusy(true);
    setTimeout(() => {
      createTrip({ dest, name: tripName, start, days, size, interests, pace, budgetPerPerson: budget, cover: d.cover, code });
      success();
      showToast(`Đã tạo lịch gợi ý cho ${days} ngày`);
      router.replace('/trip');
    }, 900);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.ink50 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AppHeader title={TITLES[step - 1]} caption={`Tạo chuyến · bước ${step} / 4`} back onBack={back}>
        <StepBarOnBlue step={step} />
      </AppHeader>

      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s2 }} keyboardShouldPersistTaps="handled">
        {step === 1 && DESTINATIONS.map(x => {
          const on = dest === x.id;
          return (
            <Pressable key={x.id} accessibilityRole="radio" accessibilityLabel={`${x.name}, ${x.region}`} accessibilityState={{ selected: on }}
              onPress={() => { tap(); setDest(x.id); }}
              style={({ pressed }) => [s.dest, elevation.card, on && s.destOn, pressed && { transform: [{ scale: 0.98 }] }]}>
              <Image source={img(x.cover, 700)} style={s.destImg} contentFit="cover" />
              <View style={{ flexDirection: 'row', alignItems: 'center', padding: space.s2, gap: space.s2 }}>
                <View style={{ flex: 1 }}>
                  <Txt v="head">{x.name}</Txt>
                  <Txt v="caption" color={c.ink600}>{x.region} · {x.tagline}</Txt>
                </View>
                {on && <View style={s.check}><Icon name="check" size={16} color={c.white} strokeWidth={3} /></View>}
              </View>
            </Pressable>
          );
        })}

        {step === 2 && (
          <>
            <SectionTitle title="Ngày khởi hành" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s1 }} style={{ marginTop: -space.s1 }}>
              {saturdays.map(x => <Chip key={toISO(x)} label={`${weekday(x)} ${ddmm(x)}`} selected={start === toISO(x)} onPress={() => setStart(toISO(x))} />)}
            </ScrollView>
            <Stepper label="Số ngày" value={days} onChange={setDays} min={1} max={5} format={lengthLabel} />
            <Stepper label="Số người" value={size} onChange={setSize} min={1} max={30} format={v => `${v} người`} />
            <InfoRow icon="spark" tone="co" text={size === 1
              ? 'Đi một mình: app gọn hơn, tab "Quỹ nhóm" thành "Chi tiêu", không cần chia tiền hay bình chọn.'
              : size > 10 ? 'Nhóm đông: có thêm phó đoàn, bình chọn hiện tỉ lệ đã bỏ phiếu.' : 'Nhóm nhỏ: đủ cả bình chọn, chia tiền và phân công.'} />
            <TextField label="Tên chuyến đi" value={name} onChangeText={setName} placeholder={tripName} />
          </>
        )}

        {step === 3 && (
          <>
            <SectionTitle title="Sở thích" right={<Txt v="caption" color={c.ink600}>Chọn nhiều</Txt>} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s1, marginTop: -space.s1 }}>
              {(Object.keys(CAT) as PlaceCat[]).map(k => (
                <Chip key={k} label={CAT[k].label} icon={CAT[k].icon} selected={interests.includes(k)}
                  onPress={() => setInterests(v => (v.includes(k) ? v.filter(x => x !== k) : [...v, k]))} />
              ))}
            </View>
            <SectionTitle title="Nhịp độ" />
            <View style={{ gap: space.s1, marginTop: -space.s1 }}>
              {PACES.map(([k, t, sub]) => <OptionRow key={k} title={t} subtitle={sub} selected={pace === k} onPress={() => setPace(k)} />)}
            </View>
            <SectionTitle title="Ngân sách mỗi người" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s1, marginTop: -space.s1 }}>
              {BUDGETS.map(b => <Chip key={b} label={money(b)} selected={budget === b} onPress={() => setBudget(b)} />)}
            </View>
          </>
        )}

        {step === 4 && (size > 1
          ? <InviteCard code={code} tripName={tripName} />
          : <InfoRow icon="user" text="Chuyến đi một mình, không cần mời ai. Sau này vẫn có thể mời thêm trong tab Chuẩn bị." />)}
        {step === 4 && (
          <View style={s.summary}>
            <Txt v="bodyStrong">{tripName}</Txt>
            <Txt v="labelRegular" color={c.ink600}>{d?.name} · {lengthLabel(days)} · {size} người · nhịp {PACES.find(p => p[0] === pace)![1].toLowerCase()}</Txt>
          </View>
        )}
      </ScrollView>

      <Dock bottomInset>
        <View style={{ flexDirection: 'row', gap: space.s1 }}>
          {step === 3 && <Button variant="ghost" label="Bỏ qua" onPress={() => setStep(4)} style={{ flex: 1 }} />}
          {step < 4
            ? <Button variant="cta" label="Tiếp" disabled={(step === 1 && !dest) || (step === 3 && !interests.length)} onPress={() => setStep(step + 1)} style={{ flex: 2 }} />
            : <Button variant="cta" icon="spark" label="Tạo lịch gợi ý" loading={busy} onPress={finish} style={{ flex: 1 }} />}
        </View>
      </Dock>
    </KeyboardAvoidingView>
  );
}

function StepBarOnBlue({ step }: { step: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.s1 }} accessibilityLabel={`Bước ${step} trên 4`}>
      {[1, 2, 3, 4].map(i => <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i <= step ? c.white : c.co600 }} />)}
    </View>
  );
}


const s = StyleSheet.create({
  dest: { backgroundColor: c.white, borderRadius: radius.card, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  destOn: { borderColor: c.co500 },
  destImg: { height: 128, backgroundColor: c.ink200 },
  check: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.co500, alignItems: 'center', justifyContent: 'center' },
  summary: { backgroundColor: c.white, borderRadius: radius.card, padding: space.s2 },
});
