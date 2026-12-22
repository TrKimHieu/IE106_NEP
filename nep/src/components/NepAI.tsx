import { Input } from '@/components/Input';
import { router, usePathname } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createBubbleDrag, settleBubble, type BubbleSide } from './bubbleDrag';
import { useFeedback, useToastSpace } from './Feedback';
import { Icon } from './Icon';
import { MASCOT_BG, Mascot } from './mascot';
import { TimeWheel } from './TimeWheel';
import { Button, CheckCircle, IconBubble, Press, Sheet, Txt } from './ui';
import { PROMPTS, VOICE_SAMPLE, dayLabel, freeMinutes, clashes, intentOf, lateTasks, mockPlan, replyFor, retime, type Intent, type PlanItem } from '@/lib/aiMock';
import { TAB_BAR_HEIGHT } from '@/lib/responsive';
import { onTuckBubble } from '@/lib/tuckBubble';
import { makeStyles, mix, onAccent, useTheme } from '@/lib/theme';
import { addDays, fmtDate, fmtDur, fmtRange, fmtTime, nowMinutes, todayKey } from '@/lib/time';
import { inboxTasks, unscheduledOn, useStore } from '@/store';
import type { Task } from '@/store/types';

/** Screens the bubble shows on; everything else (login, onboarding, /task, /focus...) hides it. */
const SHOW_ON = ['/', '/dashboard', '/explore'];
const SIZE = 54;
const EDGE = 16;
const REPLY_MS = 1200;
const LISTEN_MS = 2200;


/** AI messages keep intent + lead so the text can be rebuilt when the card's times change. */
type Msg = { id: number; from: 'ai' | 'me'; text: string; plan?: PlanItem[]; date?: string; applied?: boolean; intent?: Intent; lead?: string };

/** Floating "Nếp AI" bubble + chat sheet. Mock only: replies are canned per quick prompt. */
export function NepAI() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const openChat = useCallback(() => setOpen(true), []);
  const closeChat = useCallback(() => setOpen(false), []);
  // Chat stays mounted on every screen so its history survives leaving the tab.
  return (
    <>
      <Bubble visible={SHOW_ON.includes(path)} onPress={openChat} />
      <Chat open={open} onClose={closeChat} />
    </>
  );
}

function Bubble({ visible, onPress }: { visible: boolean; onPress: () => void }) {
  const st = useSt();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const minX = insets.left + EDGE;
  const maxX = Math.max(minX, width - insets.right - SIZE - EDGE);
  const minY = insets.top + EDGE;
  const maxY = Math.max(minY, height - insets.bottom - TAB_BAR_HEIGHT - SIZE - 8);
  const [pos] = useState(() => new Animated.ValueXY({ x: minX, y: maxY }));
  // When the undo toast slides up, lift the bubble just enough to clear it; it drops back as the toast leaves.
  const space = useToastSpace();
  const [lift] = useState(() => new Animated.Value(0));
  const restY = useRef(maxY);
  const [side, setSide] = useState<BubbleSide>('left');
  useEffect(() => {
    const id = pos.y.addListener(({ value }) => { restY.current = value; });
    return () => pos.y.removeListener(id);
  }, [pos]);
  useEffect(() => {
    const overlap = space ? Math.max(0, restY.current - (maxY - space)) : 0;
    Animated.spring(lift, { toValue: -overlap, useNativeDriver: false, friction: 8 }).start();
  }, [space, lift, maxY]);
  const drag = useMemo(
    () => createBubbleDrag(pos, minX, maxX, minY, maxY, onPress, setSide),
    [pos, minX, maxX, minY, maxY, onPress],
  );
  // Keep the chosen side after rotation or other changes to the safe area.
  useEffect(() => settleBubble(pos, minX, maxX, minY, maxY, side), [pos, minX, maxX, minY, maxY, side]);

  // Out of the way while a list scrolls; back once it has been still for a moment.
  const [tuck] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let back: ReturnType<typeof setTimeout> | null = null;
    const slide = (toValue: number) => Animated.timing(tuck, { toValue, duration: 180, useNativeDriver: false }).start();
    const stop = onTuckBubble(() => {
      if (back) clearTimeout(back);
      else slide(1);
      back = setTimeout(() => { back = null; slide(0); }, 700);
    });
    return () => { stop(); if (back) clearTimeout(back); tuck.setValue(0); };
  }, [tuck]);

  if (!visible) return null;

  const away = tuck.interpolate({ inputRange: [0, 1], outputRange: [0, (SIZE + EDGE * 2) * (side === 'left' ? -1 : 1)] });

  return (
    <Animated.View
      {...drag.handlers}
      style={[st.bubble, { backgroundColor: t.dark ? t.raised : MASCOT_BG, transform: [...pos.getTranslateTransform(), { translateY: lift }, { translateX: away }] }]}>
      <Press style={st.bubblePress} onPress={drag.press} accessibilityRole="button" accessibilityLabel="Mở Nếp AI">
        <Mascot state="idle" size={SIZE * 0.82} />
      </Press>
    </Animated.View>
  );
}

function Chat({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTheme();
  const st = useSt();
  const { height } = useWindowDimensions();
  const { tasks, settings, viewDate, setViewDate, dispatch } = useStore();
  const { toast } = useFeedback();
  const today = todayKey();
  const date = viewDate < today ? today : viewDate;
  const now = date === today ? nowMinutes() : 0;
  const inbox = useMemo(() => [...inboxTasks(tasks), ...unscheduledOn(tasks, date)], [tasks, date]);
  const free = freeMinutes(tasks, date, settings.wake, settings.sleep, now);
  const greeting = `Chào bạn! ${dayLabel(date)} còn trống ${fmtDur(free)} giữa ${fmtTime(settings.wake)} – ${fmtTime(settings.sleep)} và có ${inbox.length} việc trong Hộp chờ. Bạn muốn mình xếp gì nào?`;

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const send = (q: string) => {
    if (!q.trim() || typing) return;
    const intent = intentOf(q.trim());
    setMsgs((m) => [...m, { id: ++seq.current, from: 'me', text: q.trim() }]);
    setText('');
    setTyping(true);
    timer.current = setTimeout(() => {
      setTyping(false);
      let day = date;
      const late = intent === 'late' ? lateTasks(tasks, date, now) : [];
      let plan = mockPlan(intent, tasks, inbox, day, settings.wake, settings.sleep, now, late);
      let lead = '';
      // A full day moves the plan to the next day (late tasks too); an empty inbox or no late task just says so.
      const hasWork = intent === 'inbox' ? inbox.length > 0 : intent === 'late' ? late.length > 0 : true;
      // Voice asked for three specific tasks: if today cannot hold all of them, plan them all tomorrow.
      if ((!plan.length && hasWork) || (intent === 'voice' && plan.length < 3)) {
        lead = `${dayLabel(date)} kín lịch rồi, mình xếp sang ngày ${fmtDate(addDays(date, 1)).slice(0, 5)} nhé. `;
        day = addDays(date, 1);
        plan = mockPlan(intent, tasks, inbox, day, settings.wake, settings.sleep, 0, late);
      }
      setMsgs((m) => [...m, { id: ++seq.current, from: 'ai', text: lead + replyFor(intent, plan, day, late.length > 0), plan: plan.length ? plan : undefined, date: day, intent, lead }]);
    }, REPLY_MS);
  };
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    setTyping(false);
    setListening(false);
  };
  const reset = () => {
    cancel();
    setMsgs([]);
    setText(''); // a leftover draft kept the send button up and hid the mic
  };
  // Fake voice input: "listens" for a moment, then sends a fixed sentence.
  const listen = () => {
    if (typing) return;
    setListening(true);
    timer.current = setTimeout(() => {
      setListening(false);
      send(VOICE_SAMPLE);
    }, LISTEN_MS);
  };

  const setStart = (msg: Msg, id: string, start: number) =>
    setMsgs((m) =>
      m.map((x) => {
        if (x.id !== msg.id) return x;
        const plan = retime(x.plan!, id, start, settings.wake, settings.sleep);
        return { ...x, plan, text: (x.lead ?? '') + replyFor(x.intent!, plan, x.date!) };
      }),
    );

  const apply = (msg: Msg, chosen: PlanItem[]) => {
    // An old card may list an inbox task deleted since: skip it rather than crash.
    const picked = chosen.filter((p) => p.status === 'new' || tasks.some((x) => x.id === p.task.id));
    const existing = picked.filter((p) => p.status !== 'new');
    const before = existing.map((p) => {
      const old = tasks.find((x) => x.id === p.task.id)!;
      return { id: old.id, patch: { date: old.date, start: old.start, duration: old.duration } };
    });
    picked.filter((p) => p.status === 'new').forEach((p) => dispatch({ type: 'add', task: p.task }));
    // Duration too: an inbox task with none is shown as 30 minutes on the card and should keep it.
    dispatch({ type: 'patchMany', patches: existing.map((p) => ({ id: p.task.id, patch: { date: p.task.date, start: p.task.start, duration: p.task.duration } })) });
    setMsgs((m) => m.map((x) => (x.id === msg.id ? { ...x, applied: true } : x)));
    onClose();
    setViewDate(msg.date!);
    router.navigate('/');
    toast({
      message: `Đã áp dụng ${picked.length} việc từ Nếp AI`,
      icon: 'sparkles',
      ms: 7000,
      action: {
        label: 'Hoàn tác',
        run: () => {
          picked.filter((p) => p.status === 'new').forEach((p) => dispatch({ type: 'delete', id: p.task.id }));
          dispatch({ type: 'patchMany', patches: before });
          setMsgs((m) => m.map((x) => (x.id === msg.id ? { ...x, applied: false } : x)));
        },
      },
    });
  };

  return (
    <Sheet visible={open} onClose={onClose} style={{ height: height * 0.85 }}>
      <View style={st.head}>
        {/* The mascot reacts: listens while you talk, thinks while it answers. */}
        <View style={[st.headMascot, { backgroundColor: MASCOT_BG }]}>
          <Mascot state={listening ? 'listening' : typing ? 'thinking' : 'happy'} size={33} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt v="title">Nếp AI</Txt>
          <Txt v="caption" color={t.sub}>{`${dayLabel(date)}${date === today ? ` ${fmtDate(date).slice(0, 5)}` : ''} · còn trống ${fmtDur(free)}`}</Txt>
        </View>
        <Press onPress={reset} style={st.iconBtn} accessibilityRole="button" accessibilityLabel="Làm mới cuộc trò chuyện">
          <Icon name="reset" size={20} color={t.sub} />
        </Press>
        <Press onPress={onClose} style={st.iconBtn} accessibilityRole="button" accessibilityLabel="Thu gọn">
          <Icon name="close" size={22} color={t.sub} />
        </Press>
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 8 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })} keyboardShouldPersistTaps="handled">
        <Bubbled from="ai" text={greeting} />
        {/* First open: prompts sit right under the greeting instead of across an empty gap at the bottom. */}
        {msgs.length === 0 && (
          <View style={st.grid}>
            {PROMPTS.map((c) => (
              <Press key={c.label} onPress={() => send(c.label)} disabled={typing || listening} style={[st.cell, { backgroundColor: t.chip }]} accessibilityRole="button">
                <Icon name={c.icon} size={20} color={t.text} />
                <Txt v="label">{c.label}</Txt>
              </Press>
            ))}
          </View>
        )}
        {msgs.map((m) => (
          <View key={m.id} style={{ gap: 8 }}>
            <Bubbled from={m.from} text={m.text} />
            {m.plan && <PlanCard msg={m} tasks={tasks} onRetime={(id, start) => setStart(m, id, start)} onApply={(p) => apply(m, p)} />}
          </View>
        ))}
        {typing && (
          <View style={[st.row, { gap: 10 }]}>
            <View style={[st.msg, { backgroundColor: t.surface }]}><Txt v="body" color={t.sub}>• • •</Txt></View>
            <Press onPress={cancel} style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button"><Txt v="sub" color={t.sub}>Hủy</Txt></Press>
          </View>
        )}
      </ScrollView>

      {/* Once chatting, quick prompts stay above the input so another one is always a tap away. */}
      {msgs.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.chipBar} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
        {PROMPTS.map((c) => (
          <Press key={c.label} onPress={() => send(c.label)} disabled={typing || listening} style={[st.chip, { backgroundColor: t.chip }]} accessibilityRole="button">
            <Icon name={c.icon} size={16} color={t.text} />
            <Txt v="sub">{c.label}</Txt>
          </Press>
        ))}
      </ScrollView>}

      {listening ? (
        <View style={[st.inputRow, { backgroundColor: t.surface }]}>
          <Wave color={t.accentStrong} />
          <Txt v="sub" color={t.sub} style={{ flex: 1 }}>Đang nghe…</Txt>
          <Press onPress={cancel} style={[st.round, { backgroundColor: t.chip }]} accessibilityRole="button" accessibilityLabel="Dừng nghe">
            <Icon name="stop" size={18} color={t.text} />
          </Press>
        </View>
      ) : (
        <View style={[st.inputRow, { backgroundColor: t.surface }]}>
          <Input
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => send(text)}
            focusFill="bare" placeholder="Nhắn kế hoạch bạn muốn xếp..."
            placeholderTextColor={t.sub}
            style={[st.input, { color: t.text }]}
            returnKeyType="send"
          />
          {text.trim() ? (
            // Same filled circle as the mic: a bare light-green icon sank into the white field in light mode.
            <Press onPress={() => send(text)} style={[st.round, { backgroundColor: t.accentStrong }]} accessibilityRole="button" accessibilityLabel="Gửi">
              <Icon name="send" size={18} color={onAccent(t.accentStrong)} />
            </Press>
          ) : (
            <Press onPress={listen} disabled={typing} style={[st.round, { backgroundColor: t.accent }]} accessibilityRole="button" accessibilityLabel="Nói kế hoạch">
              <Icon name="mic" size={18} color={onAccent(t.accent)} />
            </Press>
          )}
        </View>
      )}
    </Sheet>
  );
}

/** Five bars bobbing out of step: the "listening" cue. */
function Wave({ color }: { color: string }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 900, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 24 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Animated.View
          key={i}
          style={{
            width: 4, height: 22, borderRadius: 2, backgroundColor: color,
            transform: [{ scaleY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: i % 2 ? [0.3, 1, 0.3] : [1, 0.3, 1] }) }],
          }}
        />
      ))}
    </View>
  );
}

function Bubbled({ from, text }: { from: 'ai' | 'me'; text: string }) {
  const t = useTheme();
  const st = useSt();
  const me = from === 'me';
  return (
    <View style={[st.msg, me ? { alignSelf: 'flex-end', backgroundColor: t.accent } : { alignSelf: 'flex-start', backgroundColor: t.surface }]}>
      <Txt v="body" color={me ? onAccent(t.accent) : t.text}>{text}</Txt>
    </View>
  );
}

const STATUS = { new: 'Mới', inbox: 'Từ Hộp chờ', moved: 'Dời giờ' } as const;

function PlanCard({ msg, tasks, onRetime, onApply }: { msg: Msg; tasks: Task[]; onRetime: (id: string, start: number) => void; onApply: (picked: PlanItem[]) => void }) {
  const t = useTheme();
  const st = useSt();
  const plan = msg.plan!;
  const [off, setOff] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const picked = plan.filter((p) => !off.has(p.task.id));
  const clash = clashes(picked, tasks, msg.date!);
  const total = picked.reduce((n, p) => n + p.task.duration, 0);
  return (
    <View style={[st.card, { backgroundColor: t.surface }]}>
      <Txt v="caption" color={t.sub}>{`Lịch đề xuất · ${fmtDate(msg.date!).slice(0, 5)}${total ? ` · ${fmtDur(total)}` : ''}`}</Txt>
      {plan.map((p) => {
        const on = !off.has(p.task.id);
        const bad = on && clash.has(p.task.id);
        return (
          <View key={p.task.id} style={{ gap: 8 }}>
            <View style={[st.row, { gap: 10 }]}>
              <CheckCircle
                done={on}
                color={p.task.color}
                size={24}
                label={p.task.title}
                onPress={() => !msg.applied && setOff((s) => { const n = new Set(s); if (n.has(p.task.id)) n.delete(p.task.id); else n.add(p.task.id); return n; })}
              />
              <IconBubble icon={p.task.icon} color={p.task.color} filled={false} size={36} />
              <View style={{ flex: 1 }}>
                <Txt v="label" numberOfLines={1}>{p.task.title}</Txt>
                <View style={[st.row, { gap: 6 }]}>
                  <View style={[st.tag, { backgroundColor: mix(p.task.color, t.surface, 0.18) }]}><Txt v="caption">{STATUS[p.status]}</Txt></View>
                  {bad ? <Txt v="caption" color={t.danger}>Trùng giờ</Txt> : p.task.subtasks.length > 0 && <Txt v="caption" color={t.sub}>{`${p.task.subtasks.length} việc con`}</Txt>}
                </View>
              </View>
              {/* Pencil + chip shape say the time is editable; tapping opens a wheel right under the row. */}
              <Press
                onPress={() => setEditing(editing === p.task.id ? null : p.task.id)}
                disabled={msg.applied}
                style={[st.time, { backgroundColor: msg.applied ? 'transparent' : t.chip }, bad && { backgroundColor: mix(t.danger, t.chip, 0.12) }]}
                accessibilityRole="button"
                accessibilityLabel={`Đổi giờ ${p.task.title}`}>
                <Txt v="mono" color={bad ? t.danger : t.sub}>{fmtRange(p.task.start!, p.task.duration)}</Txt>
                {!msg.applied && <Icon name="pencil" size={12} color={t.sub} />}
              </Press>
            </View>
            {editing === p.task.id && !msg.applied && (
              <View style={[st.wheel, { backgroundColor: t.chip }]}>
                <TimeWheel value={p.task.start!} onChange={(v) => onRetime(p.task.id, v)} color={p.task.color} rows={3} />
                <Button label="Xong" variant="surface" onPress={() => setEditing(null)} />
              </View>
            )}
          </View>
        );
      })}
      <Button
        label={msg.applied ? 'Đã áp dụng' : `Áp dụng vào lịch (${picked.length} việc)`}
        icon={msg.applied ? 'check' : undefined}
        disabled={msg.applied || picked.length === 0}
        onPress={() => { setEditing(null); onApply(picked); }}
      />
    </View>
  );
}

/** react-native-web draws a square focus ring that cut across the rounded input. */


const useSt = makeStyles((t) => ({
  headMascot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bubble: {
    position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE, borderRadius: SIZE / 2,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  bubblePress: { flex: 1, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 8 },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  chipBar: { flexGrow: 0, marginTop: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  msg: { maxWidth: '85%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  card: { borderRadius: 18, padding: 14, gap: 12 },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  time: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 8 },
  wheel: { borderRadius: 14, padding: 8, gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '48%', flexGrow: 1, gap: 6, padding: 12, borderRadius: 14 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, paddingLeft: 16, paddingRight: 6, paddingVertical: 4, marginTop: 8, minHeight: 56 },
  input: { flex: 1, minHeight: 48, fontSize: 16, paddingVertical: 8 },
}));
