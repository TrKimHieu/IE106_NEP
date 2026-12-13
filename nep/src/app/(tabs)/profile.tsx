import { Input } from '@/components/Input';
import { useTour, useTourTarget } from '@/components/tour/session';
import { STEPS, type TourTargetId } from '@/components/tour/steps';
import * as ImagePicker from 'expo-image-picker';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Platform, ScrollView, Switch, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { useFeedback } from '@/components/Feedback';
import { Icon, type IconName } from '@/components/Icon';
import { TimeWheel } from '@/components/TimeWheel';
import { Button, Press, Selection, Sheet, Txt } from '@/components/ui';
import { FALLBACK_TAG, tagCounts } from '@/lib/tags';
import { badgeProgress, type Badge, type BadgeProgress } from '@/lib/badges';
import { BadgeGrid } from '@/components/BadgeGrid';
import { ShareSheet } from '@/components/ShareSheet';
import { confirm as confirmBase } from '@/lib/confirm';
import { askReminderPermission } from '@/lib/reminders';
import { completions } from '@/lib/streak';
import { streak, useStore } from '@/store';
import type { ThemeMode } from '@/store/types';
import { CONTENT_MAX_WIDTH, useViewport } from '@/lib/responsive';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { fmtTime, todayKey } from '@/lib/time';

const NAME_EDIT_SIZE = 32;
const NAME_EDIT_GAP = 8;

const MODES: { key: ThemeMode; label: string }[] = [
  { key: 'light', label: 'Sáng' },
  { key: 'dark', label: 'Tối' },
  { key: 'system', label: 'Tự động' },
];


function Row({ icon, label, value, onPress, right, last, tourTarget }: { tourTarget?: TourTargetId; icon: IconName; label: string; value?: string; onPress?: () => void; right?: ReactNode; last?: boolean }) {
  const t = useTheme();
  const st = useSt();
  return (
    <>
      {/* Rows with their own control (a switch) are plain views, not a disabled button around it. */}
      {onPress ? (
        <Press tourTarget={tourTarget} onPress={onPress} style={[st.row, !last && st.rowLine]} accessibilityRole="button">
          <Icon name={icon} size={20} color={t.text} />
          <Txt style={{ flex: 1 }}>{label}</Txt>
          {value != null && <Txt v="mono">{value}</Txt>}
          {right ?? <Icon name="chevronRight" size={18} color={t.sub} />}
        </Press>
      ) : (
        <View style={[st.row, !last && st.rowLine]}>
          <Icon name={icon} size={20} color={t.text} />
          <Txt style={{ flex: 1 }}>{label}</Txt>
          {value != null && <Txt v="mono">{value}</Txt>}
          {right}
        </View>
      )}
    </>
  );
}

/** 'dd/mm' -> 'MM-DD', or null when it is not a real day (29/02 allowed). */
function parseBirthday(text: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})$/.exec(text.trim());
  if (!m) return null;
  const d = +m[1], mo = +m[2];
  if (mo < 1 || mo > 12 || d < 1 || d > new Date(2024, mo, 0).getDate()) return null;
  return `${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function ProfileScreen() {
  const { tasks, settings, dispatch } = useStore();
  const { toast } = useFeedback();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const vp = useViewport(true);
  const [sheet, setSheet] = useState<null | 'photo' | 'name' | 'tags' | 'birthday'>(null);
  const [badgeShare, setBadgeShare] = useState<Badge | null>(null);
  const [badgeInfo, setBadgeInfo] = useState<BadgeProgress | null>(null);
  const [draftBirthday, setDraftBirthday] = useState('');
  const [newTag, setNewTag] = useState('');
  const [editingTime, setEditingTime] = useState<null | 'wake' | 'sleep'>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const tour = useTour();
  const focused = useIsFocused();
  const badgesTarget = useTourTarget('profile.badges');
  const badgesY = useRef(0);
  const getTourTarget = tour?.getTarget;
  const target = tour?.run && STEPS[tour.run.index].target[0];
  useEffect(() => {
    if (!focused || (target !== 'profile.badges' && target !== 'profile.guide')) return;
    const reveal = () => {
      const node = Platform.OS === 'web' ? getTourTarget?.(target) as unknown as HTMLElement | undefined : undefined;
      if (node?.scrollIntoView) node.scrollIntoView({ block: 'center', inline: 'nearest' });
      else if (target === 'profile.badges') scrollRef.current?.scrollTo({ y: Math.max(0, badgesY.current - 40), animated: false });
      else scrollRef.current?.scrollToEnd({ animated: false });
    };
    const frame = requestAnimationFrame(reveal);
    const settle = setTimeout(reveal, 200);
    return () => { cancelAnimationFrame(frame); clearTimeout(settle); };
  }, [focused, getTourTarget, target]);
  const dayGroupY = useRef(0);
  const timeRowsY = useRef(0);
  const [draftName, setDraftName] = useState(settings.name);

  const completed = completions(tasks).length;
  const badges = badgeProgress(tasks, todayKey());
  const days = streak(tasks);

  const pick = async (source: 'library' | 'camera') => {
    setSheet(null);
    // iOS cannot present the picker while our sheet's Modal is still dismissing.
    await new Promise((r) => setTimeout(r, 350));
    const perm =
      source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Cần cấp quyền', source === 'camera' ? 'Hãy cho phép Nếp dùng camera.' : 'Hãy cho phép Nếp truy cập thư viện ảnh.');
      return;
    }
    // Small square JPEG kept as a data: URI, so it persists in storage and works on web too.
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.4, base64: true };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const a = res.canceled ? null : res.assets?.[0];
    if (!a) return;
    const uri = a.base64 ? `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` : a.uri;
    dispatch({ type: 'settings', patch: { avatar: uri } });
  };

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      <ScrollView ref={scrollRef} nestedScrollEnabled contentContainerStyle={[st.scroll, { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' }]} showsVerticalScrollIndicator={false}>
        <View style={st.top}>
          <Press onPress={() => setSheet('photo')} accessibilityRole="button" accessibilityLabel="Đổi ảnh đại diện" style={st.avatarWrap}>
            <View style={st.avatarRing}>
              <Avatar size={96} />
            </View>
            <View style={st.camera}>
              <Icon name="camera" size={16} color={t.bg} />
            </View>
          </Press>
          <Press
            style={st.nameRow}
            onPress={() => {
              setDraftName(settings.name);
              setSheet('name');
            }}
            accessibilityRole="button"
            accessibilityLabel={`Tên: ${settings.name}. Bấm để đổi`}>
            <Txt v="h1" numberOfLines={1} style={st.name}>
              {settings.name}
            </Txt>
            {/* A real button-sized target, not a 16px glyph next to the name. */}
            <View style={st.pencil}>
              <Icon name="pencil" size={16} color={t.text} />
            </View>
          </Press>
          <Txt v="caption">{settings.session?.email || 'Đang dùng thử (khách)'}</Txt>
        </View>

        <View style={st.stats}>
          {[
            { n: completed, l: 'lần hoàn thành' },
            { n: days, l: 'ngày liên tục' },
            { n: tasks.length, l: 'tác vụ đang có' },
          ].map((s, i) => (
            <View key={s.l} style={[st.statBox, i > 0 && st.statLine]}>
              <Txt v="number" style={{ fontSize: 26, lineHeight: 30 }}>
                {s.n}
              </Txt>
              <Txt v="caption">{s.l}</Txt>
            </View>
          ))}
        </View>

        <View ref={badgesTarget} collapsable={false} onLayout={(event) => {
          badgesY.current = event.nativeEvent.layout.y;
          if (target === 'profile.badges') scrollRef.current?.scrollTo({ y: Math.max(0, badgesY.current - 40), animated: false });
        }}>
          <Txt v="label" color={t.sub} style={st.groupTitle}>
            Thành tựu · {badges.filter(({ current }) => current.state.done).length}/{badges.length}
          </Txt>
        </View>
        <BadgeGrid groups={badges} onOpen={setBadgeInfo} />

        <Txt v="label" color={t.sub} style={st.groupTitle}>
          Giao diện
        </Txt>
        <View style={st.segment}>
          {MODES.map((m) => {
            const sel = settings.theme === m.key;
            return (
              <Press key={m.key} style={st.segItem} onPress={() => dispatch({ type: 'settings', patch: { theme: m.key } })} accessibilityRole="button" accessibilityState={{ selected: sel }}>
                {sel && <Selection color={t.accent} radius={R.control - 4} />}
                <Text style={[st.segText, sel && { color: t.onAccent }]}>{m.label}</Text>
              </Press>
            );
          })}
        </View>

        <Txt v="label" color={t.sub} style={st.groupTitle}>
          Ngày của bạn
        </Txt>
        <View style={st.group} onLayout={(e) => { dayGroupY.current = e.nativeEvent.layout.y; }}>
          <Row
            icon="bell"
            label="Nhắc nhở"
            right={
              <Switch
                value={settings.notifications}
                onValueChange={async (v) => dispatch({ type: 'settings', patch: { notifications: v && (await askReminderPermission()) } })}
                // Both track states must stand out from the row in light and dark, or the thumb looks cut off.
                trackColor={{ true: t.accent, false: t.sub }}
                thumbColor="#FFFFFF"
                // Android adds vertical margin to Switch, which pushed it above the row's centre line.
                style={{ alignSelf: 'center', marginVertical: Platform.OS === 'android' ? -6 : 0 }}
                accessibilityLabel="Nhắc nhở"
              />
            }
          />
          <Row
            icon="sparkles"
            label="Nút Nếp AI"
            right={
              <Switch
                value={settings.aiAssistant !== false}
                onValueChange={(v) => dispatch({ type: 'settings', patch: { aiAssistant: v } })}
                trackColor={{ true: t.accent, false: t.sub }}
                thumbColor="#FFFFFF"
                style={{ alignSelf: 'center', marginVertical: Platform.OS === 'android' ? -6 : 0 }}
                accessibilityLabel="Nút Nếp AI"
              />
            }
          />
          {/* Each wheel opens right under its own row: one shared editor below both read as editing bedtime. */}
          {(['wake', 'sleep'] as const).map((k) => (
            <View key={k} onLayout={(e) => { if (k === 'wake') timeRowsY.current = e.nativeEvent.layout.y; }}>
              <Row
                icon={k === 'wake' ? 'alarm' : 'moon'}
                label={k === 'wake' ? 'Giờ thức dậy' : 'Giờ đi ngủ'}
                value={fmtTime(settings[k])}
                onPress={() => setEditingTime(editingTime === k ? null : k)}
              />
              {editingTime === k && (
                <View
                  style={st.timeEditor}
                  onLayout={() => scrollRef.current?.scrollTo({ y: dayGroupY.current + timeRowsY.current, animated: true })}>
                  <TimeEditor
                    value={settings[k]}
                    rows={vp.short ? 3 : 5}
                    onCancel={() => setEditingTime(null)}
                    onSave={(value) => {
                      dispatch({ type: 'settings', patch: { [k]: value } });
                      setEditingTime(null);
                    }}
                  />
                </View>
              )}
            </View>
          ))}
          <Row
            icon="cake"
            label="Sinh nhật"
            value={settings.birthday ? settings.birthday.split('-').reverse().join('/') : 'Chưa đặt'}
            onPress={() => { setDraftBirthday(settings.birthday ? settings.birthday.split('-').reverse().join('/') : ''); setSheet('birthday'); }}
          />
          <Row icon="palette" label="Màu nhấn và bố cục" onPress={() => router.push('/customization')} />
          <Row icon="bolt" label="Tác vụ nhanh" onPress={() => router.push('/quick-tasks')} />
          <Row icon="grid" label="Quản lý nhãn" value={String(settings.tags.length)} onPress={() => setSheet('tags')} last />
        </View>

        <Txt v="label" color={t.sub} style={st.groupTitle}>
          Dữ liệu
        </Txt>
        <View style={st.group}>
          <Row tourTarget="profile.guide" icon="info" label="Hướng dẫn sử dụng" onPress={() => router.push('/guide')} />
          <Row
            icon="lock"
            label="Đăng xuất"
            onPress={() =>
              confirmBase('Đăng xuất?', 'Dữ liệu vẫn được giữ trên máy này.', () => { dispatch({ type: 'logout' }); router.replace('/welcome'); }, 'Đăng xuất')
            }
            last
          />
        </View>
      </ScrollView>

      <Sheet visible={sheet === 'photo'} onClose={() => setSheet(null)}>
        <Txt v="h1" style={st.sheetTitle}>
          Ảnh đại diện
        </Txt>
        <Press style={st.menuItem} onPress={() => pick('library')} accessibilityRole="button">
          <Icon name="photo" size={22} color={t.text} />
          <Txt v="title">Chọn từ thư viện</Txt>
        </Press>
        {Platform.OS !== 'web' && (
          <Press style={st.menuItem} onPress={() => pick('camera')} accessibilityRole="button">
            <Icon name="camera" size={22} color={t.text} />
            <Txt v="title">Chụp ảnh mới</Txt>
          </Press>
        )}
        {settings.avatar && (
          <Press
            style={st.menuItem}
            accessibilityRole="button"
            onPress={() => confirmBase('Xóa ảnh đại diện?', 'Hồ sơ sẽ hiển thị chữ cái đầu của tên.', () => {
              setSheet(null);
              dispatch({ type: 'settings', patch: { avatar: null } });
              toast({ message: 'Đã xóa ảnh đại diện', icon: 'trash' });
            }, 'Xóa ảnh')}>
            <Icon name="trash" size={22} color={t.danger} />
            <Txt v="title" color={t.danger}>
              Xóa ảnh
            </Txt>
          </Press>
        )}
      </Sheet>

      <Sheet visible={sheet === 'name'} onClose={() => setSheet(null)} scroll>
        <Txt v="h1" style={st.sheetTitle}>
          Đổi tên
        </Txt>
        <Txt v="label" color={t.sub} style={{ marginBottom: 8 }}>
          Tên hiển thị
        </Txt>
        <Input
          value={draftName}
          onChangeText={setDraftName}
          placeholder="Tên"
          placeholderTextColor={t.sub}
          style={st.nameInput}
          autoFocus
          maxLength={40}
          returnKeyType="done"
          accessibilityLabel="Tên hiển thị"
        />
        <Button
          label="Lưu tên"
          disabled={!draftName.trim()}
          style={{ marginTop: 16 }}
          onPress={() => {
            dispatch({ type: 'settings', patch: { name: draftName.trim() } });
            setSheet(null);
          }}
        />
      </Sheet>

      <Sheet visible={badgeInfo !== null} onClose={() => setBadgeInfo(null)} scroll>
        {badgeInfo && (
          <>
            <Txt v="h1" style={st.sheetTitle} accessibilityRole="header">
              {badgeInfo.current.badge.track === 'streak' ? 'Chuỗi ngày' :
                badgeInfo.current.badge.track === 'tasks' ? 'Việc đã hoàn thành' : badgeInfo.current.badge.title}
            </Txt>
            {badgeInfo.levels.map(({ badge, state }) => (
              <View key={badge.id} style={st.badgeLevel}>
                <View style={st.badgeLevelHead}>
                  <Icon name={badge.icon} size={24} color={state.done ? t.accentText : t.sub} />
                  <View style={st.badgeLevelCopy}>
                    {badgeInfo.levels.length > 1 && <Txt v="title">{badge.title}</Txt>}
                    <Txt v="sub">{badge.note}</Txt>
                    <Txt v="label">{state.done ? 'Đã mở' : state.goal > 1 ? `Tiến độ ${state.have}/${state.goal}` : 'Chưa mở'}</Txt>
                  </View>
                </View>
                {state.done && (
                  <Press style={st.badgeShareAction} onPress={() => {
                    setBadgeInfo(null);
                    // Wait for the first sheet to dismiss before presenting another on iOS.
                    setTimeout(() => setBadgeShare(badge), 280);
                  }} accessibilityRole="button" accessibilityLabel={`Chia sẻ huy hiệu ${badge.title}`}>
                    <Icon name="share" size={18} color={t.accentText} />
                    <Txt v="label" color={t.accentText}>Chia sẻ</Txt>
                  </Press>
                )}
              </View>
            ))}
            <Button label="Đã hiểu" variant="surface" style={{ marginTop: 20 }} onPress={() => setBadgeInfo(null)} />
          </>
        )}
      </Sheet>
      <Sheet visible={sheet === 'birthday'} onClose={() => setSheet(null)}>
        <Txt v="h1" style={st.sheetTitle}>Sinh nhật</Txt>
        <Txt v="caption" style={{ marginBottom: 8 }}>Ngày này sẽ có dấu bánh kem trên lịch tháng. Không cần năm sinh.</Txt>
        <Input
          value={draftBirthday}
          onChangeText={setDraftBirthday}
          placeholder="dd/mm"
          placeholderTextColor={t.sub}
          style={st.nameInput}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          accessibilityLabel="Ngày sinh, dạng ngày trên tháng"
        />
        <Button
          label="Lưu"
          disabled={!parseBirthday(draftBirthday)}
          style={{ marginTop: 16 }}
          onPress={() => { dispatch({ type: 'settings', patch: { birthday: parseBirthday(draftBirthday)! } }); setSheet(null); }}
        />
        {settings.birthday && (
          <Button label="Xoá sinh nhật" variant="danger" style={{ marginTop: 10 }} onPress={() => confirmBase(
            'Xóa ngày sinh?', 'Lịch tháng sẽ bỏ dấu sinh nhật.', () => {
              dispatch({ type: 'settings', patch: { birthday: undefined } });
              setSheet(null);
              toast({ message: 'Đã xóa ngày sinh', icon: 'trash' });
            }, 'Xóa ngày sinh',
          )} />
        )}
      </Sheet>

      <ShareSheet
        card={badgeShare && { title: `Huy hiệu: ${badgeShare.title}`, lines: [badgeShare.note, 'Mở khoá trên Nếp'] }}
        text={badgeShare ? `Mình vừa mở huy hiệu "${badgeShare.title}" trên Nếp.` : ''}
        onClose={() => setBadgeShare(null)}
      />
      <Sheet visible={sheet === 'tags'} onClose={() => setSheet(null)} scroll>
        <Txt v="h1" style={st.sheetTitle}>Nhãn</Txt>
        <Txt v="caption" style={{ marginBottom: 8 }}>Xoá nhãn sẽ chuyển các việc sang {`"${FALLBACK_TAG}"`}.</Txt>
        {tagCounts(tasks, settings.tags).map(({ tag, count }) => (
          <View key={tag} style={st.tagRow}>
            {/* The fallback tag cannot be renamed: plain text, not a field that ignores typing. */}
            {tag === FALLBACK_TAG ? (
              <View style={[st.tagFixed, { flex: 1 }]}>
                <Txt v="title">{tag}</Txt>
                <Txt v="caption">Nhãn mặc định</Txt>
              </View>
            ) : (
              <Input
                defaultValue={tag}
                onEndEditing={(e) => { const to = e.nativeEvent.text.trim(); if (to && to !== tag) dispatch({ type: 'renameTag', from: tag, to }); }}
                style={[st.nameInput, { flex: 1 }]}
                accessibilityLabel={`Tên nhãn ${tag}`}
              />
            )}
            <Txt v="mono">{count}</Txt>
            {tag !== FALLBACK_TAG && (
              <Press hitSlop={10} onPress={() => confirmBase(`Xoá nhãn "${tag}"?`, count ? `${count} việc của nhãn này sẽ chuyển sang "${FALLBACK_TAG}".` : 'Nhãn này chưa có việc nào.', () => {
                dispatch({ type: 'deleteTag', name: tag });
                toast({ message: `Đã xóa nhãn ${tag}`, icon: 'trash' });
              }, 'Xoá nhãn')} accessibilityRole="button" accessibilityLabel={`Xoá nhãn ${tag}`}>
                <Icon name="trash" size={20} color={t.danger} />
              </Press>
            )}
          </View>
        ))}
        <View style={st.tagRow}>
          <Input
            value={newTag}
            onChangeText={setNewTag}
            placeholder="Tên nhãn mới"
            placeholderTextColor={t.sub}
            style={[st.nameInput, { flex: 1 }]}
            maxLength={24}
            returnKeyType="done"
            accessibilityLabel="Tên nhãn mới"
          />
          <Button
            label="Thêm"
            icon="plus"
            disabled={!newTag.trim() || settings.tags.includes(newTag.trim())}
            onPress={() => { dispatch({ type: 'addTag', name: newTag.trim() }); setNewTag(''); }}
          />
        </View>
      </Sheet>
    </View>
  );
}

function TimeEditor({ value, rows, onCancel, onSave }: {
  value: number;
  rows: number;
  onCancel: () => void;
  onSave: (value: number) => void;
}) {
  const [draftTime, setDraftTime] = useState(value);
  const st = useSt();
  const t = useTheme();

  return (
    <>
      <TimeWheel value={draftTime} onChange={setDraftTime} color={t.accent} rows={rows} />
      <View style={st.timeActions}>
        <Button label="Hủy" variant="ghost" style={st.timeAction} onPress={onCancel} />
        <Button label="Lưu giờ" style={st.timeAction} onPress={() => onSave(draftTime)} />
      </View>
    </>
  );
}

const useSt = makeStyles((t) => ({
  badgeLevel: { backgroundColor: t.surface, borderRadius: R.card, padding: 12, marginTop: 8, gap: 4 },
  badgeLevelHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  badgeLevelCopy: { flex: 1, minWidth: 0, gap: 4 },
  badgeShareAction: { minHeight: 48, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 },
  root: { flex: 1, backgroundColor: t.bg },
  scroll: { padding: 20, paddingBottom: 40 },
  top: { alignItems: 'center', paddingTop: 12 },
  avatarWrap: { width: 108, height: 108 },
  avatarRing: { width: 108, height: 108, borderRadius: R.full, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: R.full,
    backgroundColor: t.text,


    alignItems: 'center',
    justifyContent: 'center',
  },
  pencil: { width: NAME_EDIT_SIZE, height: NAME_EDIT_SIZE, borderRadius: R.full, backgroundColor: t.chip, alignItems: 'center', justifyContent: 'center' },
  nameRow: {
    flexDirection: 'row', alignItems: 'center', gap: NAME_EDIT_GAP, marginTop: 14, maxWidth: '90%', minHeight: 48,
    paddingLeft: NAME_EDIT_SIZE + NAME_EDIT_GAP,
  },
  name: { flexShrink: 1, minWidth: 0, textAlign: 'center' },
  stats: { flexDirection: 'row', marginTop: 22, paddingVertical: 4 },
  statBox: { flex: 1, alignItems: 'center', gap: 2 },
  statLine: { borderLeftWidth: 1, borderLeftColor: t.line },
  groupTitle: { marginTop: 28, marginBottom: 10, marginLeft: 4 },
  segment: { flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.control, padding: 4, gap: 4 },
  segItem: { flex: 1, height: 42, borderRadius: R.control - 4, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: F.semibold, fontSize: 15, color: t.text },
  group: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  tagFixed: { height: 54, justifyContent: 'center', paddingHorizontal: 16, borderRadius: R.control, backgroundColor: t.bg },
  rowLine: { borderBottomWidth: 1, borderBottomColor: t.line },
  timeEditor: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.line },
  timeActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  timeAction: { flex: 1 },
  sheetTitle: { marginBottom: 16 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: t.surface, borderRadius: R.control, padding: 18, marginBottom: 10 },
  nameInput: { backgroundColor: t.chip, borderRadius: R.control, paddingHorizontal: 16, height: 54, fontFamily: F.medium, fontSize: 18, color: t.text },
}));
