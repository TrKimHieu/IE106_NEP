import type { ReactNode } from 'react';
import { Image, Switch, Text, TextInput, View } from 'react-native';

import { ACCENTS, F, PALETTE, R, mix, onAccent, taskInk, useTheme } from '@/lib/theme';
import { addDays, fmtRange, fmtTime, todayKey } from '@/lib/time';
import type { Task } from '@/store/types';

import { AgendaRow } from './Agenda';
import { Avatar } from './Avatar';
import { Icon, type IconName } from './Icon';
import { MonthCalendar } from './MonthCalendar';
import { TimeWheel } from './TimeWheel';
import { CheckCircle, IconBubble, Pill, SectionTitle, Selection, Txt } from './ui';
import { WeekStrip } from './WeekStrip';

/*
 * Static specimens for the Figma handoff (see app/component-gallery.tsx).
 * Blocks the app writes inline in its screens are copied here style for style.
 */

const noop = () => {};
const blue = PALETTE[4];

const sample = (date: string, over: Partial<Task> = {}): Task => ({
  id: 'demo',
  title: 'Học IE106',
  icon: 'school',
  color: blue,
  date,
  start: 540,
  duration: 90,
  repeat: 'none',
  doneDates: [],
  notes: '',
  subtasks: [],
  ...over,
});

function Segmented({ shape, labels }: { shape: 'pill' | 'control' | 'card'; labels: string[] }) {
  const t = useTheme();
  const outer = { pill: R.full, control: R.control, card: R.card }[shape];
  const inner = { pill: R.full, control: R.control - 4, card: 10 }[shape];
  const height = { pill: 40, control: 42, card: 44 }[shape];
  const gap = { pill: 0, control: 4, card: 6 }[shape];
  return (
    <View style={{ flexDirection: 'row', backgroundColor: t.surface, borderRadius: outer, padding: shape === 'card' ? 8 : 4, gap }}>
      {labels.map((l, i) => (
        <View key={l} style={{ flex: 1, height, borderRadius: inner, alignItems: 'center', justifyContent: 'center' }}>
          {i === 0 && <Selection color={t.accent} radius={inner} />}
          <Text style={{ fontFamily: shape === 'card' ? F.bold : F.semibold, fontSize: shape === 'card' ? 16 : 15, color: i === 0 ? t.onAccent : t.text }}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

function SettingRow({ icon, label, value, right, chevron }: { icon: IconName; label: string; value?: string; right?: ReactNode; chevron?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 }}>
        <Icon name={icon} size={20} color={t.text} />
        <Txt style={{ flex: 1 }}>{label}</Txt>
        {value != null && <Txt v="mono">{value}</Txt>}
        {right ?? (chevron && <Icon name="chevronRight" size={18} color={t.sub} />)}
      </View>
    </View>
  );
}

const hug = { alignSelf: 'flex-start' } as const;
const circle = { width: 48, height: 48, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' } as const;

export function GalleryPiece({ c, v }: { c: string; v: string }): ReactNode {
  const t = useTheme();
  const date = todayKey();

  switch (c) {
    case 'iconbutton':
      if (v === 'kebab') {
        return (
          <View style={[circle, hug]}>
            <Icon name="more" size={22} color={t.text} />
          </View>
        );
      }
      if (v === 'kebab-open') {
        return (
          <View style={[circle, hug]}>
            <Selection color={t.chip} radius={R.full} />
            <Icon name="more" size={22} color={t.text} />
          </View>
        );
      }
      return (
        <View style={[circle, hug, { backgroundColor: t.surface }]}>
          <Icon name={v === 'chevron' ? 'chevronRight' : 'calendar'} size={22} color={t.text} />
        </View>
      );

    case 'chip': {
      const sel = v === 'selected';
      return (
        <View style={[hug, { paddingHorizontal: 16, height: 38, borderRadius: R.full, backgroundColor: t.surface, justifyContent: 'center' }]}>
          {sel && <Selection color={t.accent} radius={R.full} />}
          <Text style={{ fontFamily: F.semibold, fontSize: 14, color: sel ? t.onAccent : t.text }}>Hôm nay</Text>
        </View>
      );
    }

    case 'segmented':
      if (v === 'pill') return <Segmented shape="pill" labels={['Ngày', 'Tuần', 'Tháng']} />;
      if (v === 'control') return <Segmented shape="control" labels={['Tự động', 'Sáng', 'Tối']} />;
      return <Segmented shape="card" labels={['Không lặp', 'Hằng ngày']} />;

    case 'searchfield':
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.surface, borderRadius: R.control, borderWidth: 1.5, borderColor: v === 'focused' ? t.text : t.line, paddingHorizontal: 14, height: 54 }}>
          <Icon name="search" size={20} color={t.sub} />
          <TextInput
            defaultValue={v === 'filled' ? 'IE106' : ''}
            placeholder="Tên việc, ghi chú, việc con"
            placeholderTextColor={t.sub}
            style={{ flex: 1, fontFamily: F.regular, fontSize: 17, color: t.text }}
          />
          {v === 'filled' && <Icon name="close" size={18} color={t.sub} />}
        </View>
      );

    case 'swatch': {
      if (v.startsWith('accent')) {
        const sel = v === 'accent-selected';
        return (
          <View style={[hug, { alignItems: 'center', gap: 6, width: 52 }]}>
            <View style={{ width: 46, height: 46, borderRadius: R.full, borderWidth: 2.5, borderColor: sel ? t.text : 'transparent', backgroundColor: ACCENTS[0], alignItems: 'center', justifyContent: 'center' }}>
              {sel && <Icon name="check" size={18} color={onAccent(ACCENTS[0])} />}
            </View>
            <Txt v="caption" color={sel ? t.text : t.sub}>
              Chanh
            </Txt>
          </View>
        );
      }
      return (
        <View style={[hug, { width: 38, height: 38, borderRadius: 19, borderWidth: 2.5, borderColor: v === 'task-selected' ? blue : 'transparent', alignItems: 'center', justifyContent: 'center' }]}>
          <View style={{ width: 28, height: 28, borderRadius: R.control, backgroundColor: blue }} />
        </View>
      );
    }

    case 'timewheel':
      return <TimeWheel value={540} onChange={noop} color={t.accent} label={v === 'range' ? (m) => fmtRange(m, 90) : fmtTime} />;

    case 'checkcircle':
      return (
        <View style={hug}>
          <CheckCircle done={v.startsWith('done')} color={blue} size={v.endsWith('26') ? 26 : 30} onPress={noop} />
        </View>
      );

    case 'checkbox': {
      const on = v === 'done';
      return (
        <View style={[hug, { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: on ? blue : taskInk(blue, t), alignItems: 'center', justifyContent: 'center' }]}>
          {on && <Selection color={blue} radius={7} />}
          {on && <Icon name="check" size={14} color={onAccent(blue)} />}
        </View>
      );
    }

    case 'iconbubble': {
      const size = v.endsWith('34') ? 34 : v.endsWith('40') ? 40 : v.endsWith('56') ? 56 : 52;
      return (
        <View style={hug}>
          <IconBubble icon="school" color={blue} filled={v.startsWith('filled')} size={size} height={v === 'soft-tall' ? 88 : undefined} />
        </View>
      );
    }

    case 'pill':
      return (
        <View style={hug}>
          <Pill icon={v === 'icon' ? 'repeat' : undefined}>Lặp hằng ngày</Pill>
        </View>
      );

    case 'agendarow':
      return (
        <View style={{ backgroundColor: t.surface, borderRadius: R.control + 4, paddingHorizontal: 12 }}>
          <AgendaRow
            task={sample(date, { doneDates: v === 'done' ? [date] : [], repeat: v === 'repeat' ? 'daily' : 'none' })}
            date={date}
            first
            onOpen={noop}
            onToggle={noop}
          />
        </View>
      );

    case 'searchresult': {
      const done = v === 'done';
      return (
        <View style={{ backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <View style={{ opacity: done ? 0.45 : 1 }}>
              <IconBubble icon="school" color={blue} filled size={40} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="title" style={done && { textDecorationLine: 'line-through', textDecorationColor: t.text, color: t.sub }}>
                Học IE106
              </Txt>
              <Txt v="mono">{fmtRange(540, 90)}</Txt>
            </View>
            <Icon name="chevronRight" size={18} color={t.sub} />
          </View>
        </View>
      );
    }

    case 'inboxcard':
      return (
        <View style={[hug, { width: 160, height: 150, borderRadius: R.card, padding: 16, backgroundColor: mix(blue, t.surface, 0.12) }]}>
          <View style={{ flex: 1 }}>
            <Icon name="cart" size={26} color={taskInk(blue, t)} />
            <Txt v="title" numberOfLines={2} style={{ marginTop: 'auto' }}>
              Mua sữa
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
            <Txt v="mono">15p</Txt>
            <View style={{ width: 34, height: 34, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="calendarEdit" size={18} color={t.text} />
            </View>
          </View>
        </View>
      );

    case 'daycapsule': {
      const sel = v.startsWith('selected');
      const dots = v.endsWith('dots');
      return (
        <View style={[hug, { width: 48, height: dots ? 80 : 68, borderRadius: R.full, alignItems: 'center', justifyContent: 'center', gap: 2 }, v === 'today' && { borderWidth: 1.5, borderColor: t.text }]}>
          {sel && <Selection color={t.accent} radius={R.full} />}
          <Text style={{ fontFamily: F.medium, fontSize: 12, lineHeight: 15, color: sel ? t.onAccent : t.sub }}>T6</Text>
          <Text style={{ fontFamily: F.bold, fontSize: 18, lineHeight: 22, color: sel ? t.onAccent : t.text }}>6</Text>
          {dots && (
            <View style={{ flexDirection: 'row', gap: 3, height: 5, marginTop: 2 }}>
              {[0, 2, 4].map((i) => (
                <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: sel ? t.onAccent : PALETTE[i] }} />
              ))}
            </View>
          )}
        </View>
      );
    }

    case 'calendarcell': {
      const sel = v === 'selected';
      return (
        <View style={[hug, { width: 50, height: 50, alignItems: 'center' }]}>
          <View style={[{ width: 40, height: 40, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' }, v === 'today' && { borderWidth: 1.5, borderColor: t.text }]}>
            {sel && <Selection color={t.accent} radius={R.full} />}
            <Text style={{ fontFamily: F.semibold, fontSize: 16, color: sel ? t.onAccent : t.text }}>6</Text>
          </View>
          {v === 'dot' && <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 2, backgroundColor: t.sub }} />}
        </View>
      );
    }

    case 'weekstrip': {
      const tasks = [0, 1, 2].map((i) => sample(date, { id: `w${i}`, color: PALETTE[i * 2] }));
      return <WeekStrip selected={date} onSelect={noop} tasks={tasks} showDots={v === 'dots'} />;
    }

    case 'monthcalendar':
      return <MonthCalendar value={date} onPick={noop} dots={v === 'dots' ? new Set([addDays(date, 1), addDays(date, 3), addDays(date, -2)]) : undefined} />;

    case 'nowline':
      return (
        <View style={{ backgroundColor: t.surface, paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', height: 30, paddingRight: 14 }}>
            <View style={{ backgroundColor: t.accent, borderRadius: R.full, paddingHorizontal: 8, height: 24, justifyContent: 'center', zIndex: 1 }}>
              <Text style={{ fontFamily: F.monoBold, fontSize: 12, color: t.onAccent }}>08:00</Text>
            </View>
            <View style={{ position: 'absolute', left: 10, right: 14, height: 2, backgroundColor: t.accentStrong }} />
            {v === 'next' && (
              <Txt v="caption" color={t.text} style={{ marginLeft: 'auto', backgroundColor: t.surface, paddingLeft: 8, maxWidth: '62%' }} numberOfLines={1}>
                còn 1g đến Học IE106
              </Txt>
            )}
          </View>
        </View>
      );

    case 'sheet':
      return (
        <View style={{ backgroundColor: t.scrim, paddingTop: 40 }}>
          <View style={{ backgroundColor: t.bg, borderTopLeftRadius: R.card, borderTopRightRadius: R.card, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 }}>
            <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 18, backgroundColor: v === 'task' ? blue : t.faint }} />
            <Txt v="h1" style={{ marginBottom: 16 }}>
              Tiêu đề sheet
            </Txt>
            <View style={{ height: 96, borderRadius: R.control, borderWidth: 1, borderColor: t.faint, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
              <Txt v="sub">Nội dung</Txt>
            </View>
          </View>
        </View>
      );

    case 'sectionheader':
      return (
        <SectionTitle
          style={{ marginTop: 0, marginBottom: 0 }}
          right={
            v === 'action' ? (
              <Txt v="label" color={t.accentText}>
                Thêm
              </Txt>
            ) : undefined
          }>
          Inbox
        </SectionTitle>
      );

    case 'settingrow': {
      if (v === 'chevron') return <SettingRow icon="palette" label="Màu nhấn và bố cục" chevron />;
      if (v === 'value') return <SettingRow icon="alarm" label="Giờ thức dậy" value="07:00" chevron />;
      const on = v === 'switch-on';
      return <SettingRow icon="bell" label="Nhắc nhở" right={<Switch value={on} trackColor={{ true: t.text, false: t.faint }} thumbColor={on ? t.accent : '#FFFFFF'} {...({ activeThumbColor: t.accent } as object)} />} />;
    }

    case 'avatar':
      if (v === 'photo') return <Image source={require('../../assets/images/icon.png')} style={{ width: 96, height: 96, borderRadius: 48 }} />;
      return (
        <View style={hug}>
          <Avatar size={v === 'initials-48' ? 48 : 96} />
        </View>
      );

    case 'toast': {
      const del = v === 'delete';
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingLeft: 16, paddingRight: 8, borderRadius: R.control, backgroundColor: '#2B2F35' }}>
          <Icon name={del ? 'trash' : 'checkCircle'} size={20} color={del ? t.accent : blue} />
          <Txt v="label" color="#FFFFFF" style={{ flex: 1 }} numberOfLines={2}>
            {del ? 'Đã xóa: Học IE106' : 'Đã xong: Học IE106'}
          </Txt>
          <View style={{ minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' }}>
            <Txt v="label" color={t.accent}>
              Hoàn tác
            </Txt>
          </View>
        </View>
      );
    }

    case 'iconset':
      return (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
          {v.split(',').map((name) => (
            <View key={name} style={{ width: 74, height: 60, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Icon name={name as IconName} size={24} color={t.text} />
              <Text style={{ fontFamily: F.mono, fontSize: 9, color: t.sub }} numberOfLines={1}>
                {name}
              </Text>
            </View>
          ))}
        </View>
      );

    default:
      return null;
  }
}
