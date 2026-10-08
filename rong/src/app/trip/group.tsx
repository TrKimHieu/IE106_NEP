// Tab 4 · Nhóm (solo: Chuẩn bị) — tasks, packing list, members, invite, roles.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/Button';
import { IconTile, ListRow } from '@/components/Cards';
import { Avatar, Chip, OptionRow, Tag, TextField } from '@/components/Controls';
import { Banner, InfoRow } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { AppHeader, Dock, Faces } from '@/components/Layout';
import { BellButton, SectionTitle } from '@/components/More';
import { Sheet, SheetBody, SheetFooter, SheetHeader } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { avatar } from '@/data/seed';
import type { Member } from '@/data/types';
import { InviteCard } from '@/features/trip/Invite';
import { isLarge, isSolo, me, nameOf, ROLE_LABEL, unread } from '@/features/trip/derive';
import { success } from '@/lib/feedback';
import { useStore, useTrip } from '@/store';
import { color as c, radius, space } from '@/theme';

type SheetState = { type: 'task' } | { type: 'pack' } | { type: 'invite' } | { type: 'member'; m: Member } | { type: 'delete' }
  | { type: 'subgroup'; old?: string } | null;

const Check = ({ on }: { on: boolean }) => (
  <View style={[s.check, on && s.checkOn]}>{on && <Icon name="check" size={16} color={c.white} strokeWidth={3} />}</View>
);

export default function GroupScreen() {
  const trip = useTrip();
  const st = useStore(useShallow(x => ({
    flash: x.flash, toggleTask: x.toggleTask, addTask: x.addTask, addPack: x.addPack, togglePack: x.togglePack,
    setRole: x.setRole, deleteTrip: x.deleteTrip, showToast: x.showToast, clearFlash: x.clearFlash,
    saveGroup: x.saveGroup, removeGroup: x.removeGroup,
  })));
  const solo = isSolo(trip), leader = me(trip).role === 'leader', editor = me(trip).role !== 'member';
  const groups = trip.groups ?? [];
  const [picked, setPicked] = useState<string[]>([]);
  const openGroup = (old?: string) => {
    setName(old ?? ''); setError('');
    setPicked(old ? trip.members.filter(m => m.groups?.includes(old)).map(m => m.id) : []);
    setSheet({ type: 'subgroup', old });
  };
  const saveGroup = (old?: string) => {
    const n = name.trim();
    if (!n) { setError('Hãy đặt tên, VD: Phòng 1, Xe 2'); return; }
    if (n !== old && groups.includes(n)) { setError('Đã có nhóm con tên này'); return; }
    st.saveGroup(n, picked, old);
    setSheet(null);
    success();
  };
  const [sheet, setSheet] = useState<SheetState>(null);
  const [name, setName] = useState('');
  const [who, setWho] = useState<string | null>(trip.me);
  const [error, setError] = useState('');
  const done = trip.tasks.filter(t => t.done).length;

  useEffect(() => {
    if (!st.flash?.startsWith('t')) return;
    const t = setTimeout(st.clearFlash, 1800);
    return () => clearTimeout(t);
  }, [st.flash, st.clearFlash]);

  const open = (type: 'task' | 'pack') => {
    setName(''); setError('');
    setWho(type === 'pack' ? null : trip.members.find(m => m.id !== trip.me)?.id ?? trip.me);
    setSheet({ type });
  };
  const save = () => {
    if (!name.trim()) { setError(sheet?.type === 'pack' ? 'Hãy nhập tên đồ cần mang' : 'Hãy nhập tên việc cần làm'); return; }
    if (sheet?.type === 'task') { st.addTask(name.trim(), who ?? trip.me); st.showToast(solo ? 'Đã thêm việc' : `Đã giao cho ${nameOf(trip, who ?? trip.me)}`); }
    else st.addPack(name.trim(), who);
    setSheet(null);
    success();
  };

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title={solo ? 'Chuẩn bị' : 'Nhóm'} caption={solo ? 'Chuyến đi một mình' : `${trip.members.length}/${trip.size} người đã tham gia · bạn là ${ROLE_LABEL[me(trip).role].toLowerCase()}`}
        back onBack={() => router.navigate('/')} right={<BellButton count={unread(trip)} onPress={() => router.navigate('/trip/activity')} />} />
      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s1, paddingBottom: space.s3 }}>
        <SectionTitle title={solo ? 'Việc cần làm' : 'Phân công chuẩn bị'} right={<Txt v="caption" color={c.ink600}>{done}/{trip.tasks.length} xong</Txt>} />
        {!trip.tasks.length && <InfoRow icon="check" text="Chưa có việc nào. Thêm việc như đặt phòng, thuê xe…" />}
        {trip.tasks.map(t => (
          <ListRow key={t.id} onPress={() => st.toggleTask(t.id)} flash={st.flash === `t${t.id}`} strike={t.done}
            label={`${t.name}, ${t.done ? 'đã xong' : 'chưa xong'}${solo ? '' : `, giao cho ${nameOf(trip, t.who)}`}`}
            left={<Check on={t.done} />} title={t.name} subtitle={solo ? (t.due === '—' ? undefined : `Hạn ${t.due}`) : `${nameOf(trip, t.who)}${t.due === '—' ? '' : ` · hạn ${t.due}`}`}
            right={solo ? undefined : <Avatar uri={avatar(trip.members.find(m => m.id === t.who)?.avatar ?? 47)} />} />
        ))}

        <SectionTitle title="Đồ cần mang" right={<Button variant="secondary" icon="plus" label="Thêm" onPress={() => open('pack')} />} />
        {!trip.packing.length && <InfoRow icon="bag" text="Chưa có đồ nào. Thêm áo khoác, sạc dự phòng, giấy tờ…" />}
        {trip.packing.map(p => (
          <ListRow key={p.id} onPress={() => st.togglePack(p.id)} strike={p.done} label={`${p.name}, ${p.done ? 'đã chuẩn bị' : 'chưa chuẩn bị'}`}
            left={<Check on={p.done} />} title={p.name} subtitle={solo ? undefined : p.who ? `${nameOf(trip, p.who)} mang cho cả nhóm` : 'Mỗi người tự mang'} />
        ))}

        {!solo && (groups.length > 0 || isLarge(trip)) && (
          <>
            <SectionTitle title="Nhóm con" right={editor ? <Button variant="secondary" icon="plus" label="Tạo" onPress={() => openGroup()} /> : undefined} />
            {!groups.length && <InfoRow icon="users" tone="co" text="Nhóm đông nên chia theo phòng, theo xe để chia tiền và điểm danh nhanh hơn." />}
            {groups.map(g => {
              const people = trip.members.filter(m => m.groups?.includes(g));
              return (
                <ListRow key={g} left={<IconTile icon={g.toLowerCase().startsWith('xe') ? 'bus' : g.toLowerCase().startsWith('phòng') ? 'bed' : 'users'} />}
                  title={g} subtitle={`${people.length} người · ${people.slice(0, 3).map(m => (m.id === trip.me ? 'Bạn' : m.name)).join(', ')}${people.length > 3 ? '…' : ''}`}
                  right={<Faces members={people} ring={c.white} size={24} />}
                  onPress={editor ? () => openGroup(g) : undefined} label={`${g}, ${people.length} người${editor ? ', bấm để sửa' : ''}`} />
              );
            })}
          </>
        )}

        {!solo && (
          <>
            <SectionTitle title="Thành viên" right={<Button variant="secondary" icon="plus" label="Mời bạn" onPress={() => setSheet({ type: 'invite' })} />} />
            {trip.members.length < trip.size && <InfoRow icon="link" tone="co" text={`Còn ${trip.size - trip.members.length} người chưa tham gia. Gửi lại link mời cho họ.`} />}
            {trip.members.map(m => (
              <ListRow key={m.id} left={<Avatar uri={avatar(m.avatar)} />}
                title={m.id === trip.me ? `${m.name} (bạn)` : m.name} subtitle={m.groups?.length ? m.groups.join(' · ') : m.note}
                right={<Tag label={ROLE_LABEL[m.role]} tone="co" />}
                onPress={leader && m.role !== 'leader' ? () => setSheet({ type: 'member', m }) : undefined}
                label={`${m.name}, ${ROLE_LABEL[m.role]}${leader && m.role !== 'leader' ? ', bấm để đổi vai trò' : ''}`} />
            ))}
          </>
        )}

        {leader && (
          <View style={{ marginTop: space.s3 }}>
            <Button variant="danger" icon="trash" label="Xoá chuyến đi" onPress={() => setSheet({ type: 'delete' })} />
          </View>
        )}
      </ScrollView>

      <Dock><Button variant="cta" icon="plus" label={solo ? 'Thêm việc' : 'Giao việc mới'} onPress={() => open('task')} /></Dock>

      <Sheet visible={!!sheet} onClose={() => setSheet(null)}>
        {(sheet?.type === 'task' || sheet?.type === 'pack') && (
          <>
            <SheetHeader title={sheet.type === 'pack' ? 'Thêm đồ cần mang' : solo ? 'Thêm việc' : 'Giao việc mới'} onClose={() => setSheet(null)} />
            <SheetBody>
              <TextField label={sheet.type === 'pack' ? 'Đồ cần mang' : 'Việc cần làm'} value={name} error={error}
                placeholder={sheet.type === 'pack' ? 'VD: Kem chống nắng' : 'VD: Mua sim 4G'}
                onChangeText={t => { setName(t); if (error && t.trim()) setError(''); }} />
              {!solo && (
                <>
                  <Txt v="label" style={{ marginTop: space.s3, marginBottom: space.s1 }}>{sheet.type === 'pack' ? 'Ai mang?' : 'Giao cho'}</Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s1 }}>
                    {sheet.type === 'pack' && <Chip label="Mỗi người tự mang" selected={who === null} onPress={() => setWho(null)} />}
                    {trip.members.map(m => (
                      <Chip key={m.id} label={m.id === trip.me ? 'Bạn' : m.name} selected={who === m.id} onPress={() => setWho(m.id)}
                        left={<Avatar uri={avatar(m.avatar)} size={24} />} />
                    ))}
                  </View>
                </>
              )}
            </SheetBody>
            <SheetFooter><Button variant="cta" label={sheet.type === 'pack' ? 'Thêm' : solo ? 'Thêm việc' : 'Giao việc'} onPress={save} style={{ flex: 1 }} /></SheetFooter>
          </>
        )}
        {sheet?.type === 'invite' && (
          <>
            <SheetHeader title="Mời bạn vào chuyến" subtitle={trip.name} onClose={() => setSheet(null)} />
            <SheetBody>
              <InviteCard code={trip.code} tripName={trip.name} onTryLink={() => { setSheet(null); router.push(`/join/${trip.code}`); }} />
            </SheetBody>
          </>
        )}
        {sheet?.type === 'member' && (
          <>
            <SheetHeader title={sheet.m.name} subtitle={ROLE_LABEL[sheet.m.role]} onClose={() => setSheet(null)} />
            <SheetBody>
              <InfoRow icon="users" text="Phó đoàn được sửa lịch trình và chốt bình chọn như trưởng đoàn." />
              <View style={{ gap: space.s1, marginTop: space.s2 }}>
                {(['member', 'deputy'] as const).map(r => (
                  <OptionRow key={r} title={ROLE_LABEL[r]} selected={sheet.m.role === r} onPress={() => { st.setRole(sheet.m.id, r); setSheet(null); }} />
                ))}
              </View>
              {isLarge(trip) && <View style={{ marginTop: space.s2 }}><InfoRow icon="users" tone="co" text="Nhóm đông nên có 1–2 phó đoàn để chia việc." /></View>}
            </SheetBody>
          </>
        )}
        {sheet?.type === 'subgroup' && (
          <>
            <SheetHeader title={sheet.old ? `Sửa ${sheet.old}` : 'Tạo nhóm con'} subtitle={`${picked.length} người được chọn`} onClose={() => setSheet(null)} />
            <SheetBody>
              <TextField label="Tên nhóm con" value={name} error={error} placeholder="VD: Phòng 1, Xe 2"
                onChangeText={t => { setName(t); if (error && t.trim()) setError(''); }} />
              <View style={{ flexDirection: 'row', gap: space.s1, marginTop: space.s2 }}>
                <Chip label="Chọn tất cả" onPress={() => setPicked(trip.members.map(m => m.id))} />
                <Chip label="Bỏ chọn" onPress={() => setPicked([])} />
              </View>
              <View style={{ gap: space.s1, marginTop: space.s2 }}>
                {trip.members.map(m => {
                  const on = picked.includes(m.id);
                  return <OptionRow key={m.id} kind="check" selected={on} title={m.id === trip.me ? `${m.name} (bạn)` : m.name}
                    subtitle={(m.groups ?? []).filter(g => g !== sheet.old).join(' · ') || undefined} left={<Avatar uri={avatar(m.avatar)} />}
                    onPress={() => setPicked(p => (on ? p.filter(x => x !== m.id) : [...p, m.id]))} />;
                })}
              </View>
            </SheetBody>
            <SheetFooter>
              {sheet.old && <Button variant="danger" icon="trash" label="Xoá" style={{ flex: 1 }} onPress={() => { st.removeGroup(sheet.old!); setSheet(null); }} />}
              <Button variant="cta" label="Lưu" disabled={!picked.length} style={{ flex: 2 }} onPress={() => saveGroup(sheet.old)} />
            </SheetFooter>
          </>
        )}
        {sheet?.type === 'delete' && (
          <>
            <SheetHeader title="Xoá chuyến đi?" onClose={() => setSheet(null)} />
            <SheetBody>
              <Banner tone="err" title="Không thể hoàn tác" body={`Lịch trình, khoản chi và phân công của "${trip.name}" sẽ bị xoá khỏi máy.`} />
            </SheetBody>
            <SheetFooter>
              <Button variant="ghost" label="Giữ lại" onPress={() => setSheet(null)} style={{ flex: 1 }} />
              <Button variant="danger" icon="trash" label="Xoá" style={{ flex: 1 }}
                onPress={() => { const name = trip.name; setSheet(null); router.replace('/'); setTimeout(() => { st.deleteTrip(trip.id); st.showToast(`Đã xoá "${name}"`); }, 50); }} />
            </SheetFooter>
          </>
        )}
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  check: { width: 24, height: 24, borderRadius: radius.sm, borderWidth: 2, borderColor: c.ink600, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: c.co500, borderColor: c.co500 },
});
