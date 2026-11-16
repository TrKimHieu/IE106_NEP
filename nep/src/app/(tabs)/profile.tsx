import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Platform, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Icon, type IconName } from '@/components/Icon';
import { TimeWheel } from '@/components/TimeWheel';
import { Button, Press, Selection, Sheet, Txt } from '@/components/ui';
import { askReminderPermission } from '@/lib/reminders';
import { streak, useStore } from '@/store';
import type { ThemeMode } from '@/store/types';
import { CONTENT_MAX_WIDTH, useViewport } from '@/lib/responsive';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { fmtTime } from '@/lib/time';

const MODES: { key: ThemeMode; label: string }[] = [
  { key: 'light', label: 'Sáng' },
  { key: 'dark', label: 'Tối' },
  { key: 'system', label: 'Tự động' },
];

/** Alert.alert is a no-op on web; fall back to window.confirm there. */
function confirm(title: string, msg: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${msg}`)) onOk();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Hủy', style: 'cancel' },
    { text: 'Đặt lại', style: 'destructive', onPress: onOk },
  ]);
}

function Row({ icon, label, value, onPress, right, last }: { icon: IconName; label: string; value?: string; onPress?: () => void; right?: ReactNode; last?: boolean }) {
  const t = useTheme();
  const st = useSt();
  return (
    <Press onPress={onPress} disabled={!onPress} style={[st.row, !last && st.rowLine]} accessibilityRole={onPress ? 'button' : undefined}>
      <Icon name={icon} size={20} color={t.text} />
      <Txt style={{ flex: 1 }}>{label}</Txt>
      {value != null && <Txt v="mono">{value}</Txt>}
      {right ?? (onPress && <Icon name="chevronRight" size={18} color={t.sub} />)}
    </Press>
  );
}

export default function ProfileScreen() {
  const { tasks, settings, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const vp = useViewport(true);
  const [sheet, setSheet] = useState<null | 'photo' | 'name' | 'wake' | 'sleep'>(null);
  const [draftTime, setDraftTime] = useState(0);
  const [draftName, setDraftName] = useState(settings.name);

  const completed = tasks.reduce((n, x) => n + x.doneDates.length, 0);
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

  const openTime = (k: 'wake' | 'sleep') => {
    setDraftTime(settings[k]);
    setSheet(k);
  };

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      <ScrollView contentContainerStyle={[st.scroll, { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' }]} showsVerticalScrollIndicator={false}>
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
            <Txt v="h1" numberOfLines={1} style={{ flexShrink: 1 }}>
              {settings.name}
            </Txt>
            <Icon name="pencil" size={16} color={t.sub} />
          </Press>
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
        <View style={st.group}>
          <Row
            icon="bell"
            label="Nhắc nhở"
            right={
              <Switch
                value={settings.notifications}
                onValueChange={async (v) => dispatch({ type: 'settings', patch: { notifications: v && (await askReminderPermission()) } })}
                trackColor={{ true: t.text, false: t.faint }}
                thumbColor={settings.notifications ? t.accent : '#FFFFFF'}
                accessibilityLabel="Nhắc nhở"
              />
            }
          />
          <Row icon="alarm" label="Giờ thức dậy" value={fmtTime(settings.wake)} onPress={() => openTime('wake')} />
          <Row icon="moon" label="Giờ đi ngủ" value={fmtTime(settings.sleep)} onPress={() => openTime('sleep')} />
          <Row icon="palette" label="Màu nhấn và bố cục" onPress={() => router.push('/customization')} />
          <Row icon="bolt" label="Tác vụ nhanh" onPress={() => router.push('/quick-tasks')} last />
        </View>

        <Txt v="label" color={t.sub} style={st.groupTitle}>
          Dữ liệu
        </Txt>
        <View style={st.group}>
          <Row
            icon="reset"
            label="Đặt lại dữ liệu mẫu"
            onPress={() =>
              confirm('Đặt lại dữ liệu mẫu?', 'Mọi tác vụ bạn đã thêm sẽ bị xóa và thay bằng dữ liệu mẫu ban đầu.', () => dispatch({ type: 'reset' }))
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
            onPress={() => {
              setSheet(null);
              dispatch({ type: 'settings', patch: { avatar: null } });
            }}>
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
        <TextInput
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

      <Sheet visible={sheet === 'wake' || sheet === 'sleep'} onClose={() => setSheet(null)} scroll>
        <Txt v="h1" style={st.sheetTitle}>
          {sheet === 'wake' ? 'Giờ thức dậy' : 'Giờ đi ngủ'}
        </Txt>
        <TimeWheel value={draftTime} onChange={setDraftTime} color={t.accent} rows={vp.short ? 3 : 5} />
        <Button
          label="Lưu giờ"
          style={{ marginTop: 16 }}
          onPress={() => {
            if (sheet === 'wake' || sheet === 'sleep') dispatch({ type: 'settings', patch: { [sheet]: draftTime } });
            setSheet(null);
          }}
        />
      </Sheet>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  scroll: { padding: 20, paddingBottom: 40 },
  top: { alignItems: 'center', paddingTop: 12 },
  avatarWrap: { width: 108, height: 108 },
  avatarRing: { width: 108, height: 108, borderRadius: R.full, borderWidth: 3, borderColor: t.accent, alignItems: 'center', justifyContent: 'center' },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: R.full,
    backgroundColor: t.text,
    borderWidth: 3,
    borderColor: t.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, maxWidth: '90%' },
  stats: { flexDirection: 'row', marginTop: 22, paddingVertical: 4 },
  statBox: { flex: 1, alignItems: 'center', gap: 2 },
  statLine: { borderLeftWidth: 1, borderLeftColor: t.line },
  groupTitle: { marginTop: 28, marginBottom: 10, marginLeft: 4 },
  segment: { flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.control, padding: 4, gap: 4 },
  segItem: { flex: 1, height: 42, borderRadius: R.control - 4, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: F.semibold, fontSize: 15, color: t.text },
  group: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: t.line },
  sheetTitle: { marginBottom: 16 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: t.surface, borderRadius: R.control, padding: 18, marginBottom: 10 },
  nameInput: { backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, borderRadius: R.control, paddingHorizontal: 16, height: 54, fontFamily: F.medium, fontSize: 18, color: t.text },
}));
