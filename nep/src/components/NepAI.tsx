import { router, usePathname } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, ScrollView, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeedback } from './Feedback';
import { Icon } from './Icon';
import { Button, CheckCircle, IconBubble, Press, Sheet, Txt } from './ui';
import { PROMPTS, VOICE_SAMPLE, dayLabel, freeMinutes, intentOf, lateTasks, mockPlan, replyFor, shiftItem, type Intent, type PlanItem } from '@/lib/aiMock';
import { TAB_BAR_HEIGHT } from '@/lib/responsive';
import { makeStyles, mix, onAccent, useTheme } from '@/lib/theme';
import { addDays, fmtDate, fmtDur, fmtRange, fmtTime, nowMinutes, todayKey } from '@/lib/time';
import { inboxTasks, unscheduledOn, useStore } from '@/store';

/** Screens the bubble shows on; everything else (login, onboarding, /task, /focus...) hides it. */
const SHOW_ON = ['/', '/dashboard', '/explore'];
const SIZE = 54;
const EDGE = 16;
/** Height of the undo toast above the tab bar (2 lines + gap). */
const TOAST_BAND = 76;
const REPLY_MS = 1200;
const LISTEN_MS = 2200;

/** AI messages keep intent + lead so the text can be rebuilt when the card's times change. */
type Msg = { id: number; from: 'ai' | 'me'; text: string; plan?: PlanItem[]; date?: string; applied?: boolean; intent?: Intent; lead?: string };

/** Floating "Nếp AI" bubble + chat sheet. Mock only: replies are canned per quick prompt. */
export function NepAI() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // Chat stays mounted on every screen so its history survives leaving the tab.
  return (
    <>
      {SHOW_ON.includes(path) && <Bubble onPress={() => setOpen(true)} />}
      <Chat open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function Bubble({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  const st = useSt();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const minY = insets.top + EDGE;
  // Stays above the band where the undo toast pops up, so the toast never hides it.
  const maxY = height - insets.bottom - TAB_BAR_HEIGHT - TOAST_BAND - SIZE - EDGE;
  // Starts on the left, over the time column: the right edge is where the tick circles sit.
  const [pos] = useState(() => new Animated.ValueXY({ x: EDGE, y: maxY }));
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        // Keep the gesture from parents (the timeline's day swipe) once it starts here.
        onPanResponderTerminationRequest: () => false,
        // Drag relative to where the bubble rests: offset = resting spot, value = finger delta.
        onPanResponderGrant: () => pos.extractOffset(),
        onPanResponderMove: (_, g) => pos.setValue({ x: g.dx, y: g.dy }),
        onPanResponderRelease: (_, g) => {
          pos.flattenOffset();
          if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) {
            snap(pos, width, minY, maxY);
            onPress();
          } else snap(pos, width, minY, maxY);
        },
        // Interrupted (call, system gesture): settle back on screen instead of staying mid-drag.
        onPanResponderTerminate: () => {
          pos.flattenOffset();
          snap(pos, width, minY, maxY);
        },
      }),
    [pos, width, minY, maxY, onPress],
  );
  // Screen size or safe area changed (rotation, keyboard, insets arriving late): pull it back inside.
  useEffect(() => snap(pos, width, minY, maxY), [pos, width, minY, maxY]);

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[st.bubble, { backgroundColor: t.accent, transform: pos.getTranslateTransform() }]}
      accessibilityRole="button"
      accessibilityLabel="Mở Nếp AI">
      <Icon name="sparkles" size={26} color={onAccent(t.accent)} />
    </Animated.View>
  );
}

/** Settle the bubble on the nearer side edge, clamped inside [minY, maxY], so it can never end up off screen. */
function snap(pos: Animated.ValueXY, width: number, minY: number, maxY: number) {
  pos.stopAnimation(({ x, y }) => {
    const toX = x + SIZE / 2 < width / 2 ? EDGE : width - SIZE - EDGE;
    const toY = Math.min(Math.max(minY, maxY), Math.max(minY, y));
    Animated.spring(pos, { toValue: { x: toX, y: toY }, useNativeDriver: false, friction: 7 }).start();
  });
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
  const greeting = `Chào bạn! ${dayLabel(date)} còn trống ${fmtDur(free) || '0p'} giữa ${fmtTime(settings.wake)} – ${fmtTime(settings.sleep)} và có ${inbox.length} việc trong Hộp chờ. Bạn muốn mình xếp gì nào?`;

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
      let plan = mockPlan(intent, tasks, inbox, day, settings.wake, settings.sleep, now);
      let lead = '';
      // A full day moves the plan to the next day; an empty inbox or no late task just says so.
      if (!plan.length && (intent === 'today' || intent === 'study' || (intent === 'inbox' && inbox.length > 0))) {
        lead = `${dayLabel(date)} kín lịch rồi, mình xếp sang ngày ${fmtDate(addDays(date, 1)).slice(0, 5)} nhé. `;
        day = addDays(date, 1);
        plan = mockPlan(intent, tasks, inbox, day, settings.wake, settings.sleep, 0);
      }
      setMsgs((m) => [...m, { id: ++seq.current, from: 'ai', text: lead + replyFor(intent, plan, day, intent === 'late' && lateTasks(tasks, date, now).length > 0), plan: plan.length ? plan : undefined, date: day, intent, lead }]);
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

  const shift = (msg: Msg, id: string) =>
    setMsgs((m) =>
      m.map((x) => {
        if (x.id !== msg.id) return x;
        const plan = shiftItem(x.plan!, id, tasks, x.date!, settings.wake, settings.sleep, x.date === today ? nowMinutes() : 0);
        return { ...x, plan, text: (x.lead ?? '') + replyFor(x.intent!, plan, x.date!) };
      }),
    );

  const apply = (msg: Msg, picked: PlanItem[]) => {
    const existing = picked.filter((p) => p.status !== 'new');
    const before = existing.map((p) => {
      const old = tasks.find((x) => x.id === p.task.id)!;
      return { id: old.id, patch: { date: old.date, start: old.start } };
    });
    picked.filter((p) => p.status === 'new').forEach((p) => dispatch({ type: 'add', task: p.task }));
    dispatch({ type: 'patchMany', patches: existing.map((p) => ({ id: p.task.id, patch: { date: p.task.date, start: p.task.start } })) });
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
        <IconBubble icon="sparkles" color={t.accent} filled size={36} />
        <View style={{ flex: 1 }}>
          <Txt v="title">Nếp AI</Txt>
          <Txt v="caption" color={t.sub}>{`${dayLabel(date)}${date === today ? ` ${fmtDate(date).slice(0, 5)}` : ''} · còn trống ${fmtDur(free) || '0p'}`}</Txt>
        </View>
        <Press onPress={reset} hitSlop={10} style={st.iconBtn} accessibilityRole="button" accessibilityLabel="Làm mới cuộc trò chuyện">
          <Icon name="reset" size={20} color={t.sub} />
        </Press>
        <Press onPress={onClose} hitSlop={10} style={st.iconBtn} accessibilityRole="button" accessibilityLabel="Thu gọn">
          <Icon name="close" size={22} color={t.sub} />
        </Press>
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 8 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })} keyboardShouldPersistTaps="handled">
        <Bubbled from="ai" text={greeting} />
        {msgs.map((m) => (
          <View key={m.id} style={{ gap: 8 }}>
            <Bubbled from={m.from} text={m.text} />
            {m.plan && <PlanCard msg={m} onShift={(id) => shift(m, id)} onApply={(p) => apply(m, p)} />}
          </View>
        ))}
        {typing && (
          <View style={[st.row, { gap: 10 }]}>
            <View style={[st.msg, { backgroundColor: t.surface }]}><Txt v="body" color={t.sub}>• • •</Txt></View>
            <Press onPress={cancel} hitSlop={8} accessibilityRole="button"><Txt v="sub" color={t.sub}>Hủy</Txt></Press>
          </View>
        )}
      </ScrollView>

      {/* Quick prompts stay above the input so another one is always a tap away. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.chipBar} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
        {PROMPTS.map((c) => (
          <Press key={c.label} onPress={() => send(c.label)} disabled={typing || listening} style={[st.chip, { backgroundColor: t.chip }]} accessibilityRole="button">
            <Icon name={c.icon} size={16} color={t.text} />
            <Txt v="sub">{c.label}</Txt>
          </Press>
        ))}
      </ScrollView>

      {listening ? (
        <View style={[st.inputRow, { backgroundColor: t.surface }]}>
          <Wave color={t.accent} />
          <Txt v="sub" color={t.sub} style={{ flex: 1 }}>Đang nghe…</Txt>
          <Press onPress={cancel} hitSlop={8} style={[st.round, { backgroundColor: t.chip }]} accessibilityRole="button" accessibilityLabel="Dừng nghe">
            <Icon name="stop" size={18} color={t.text} />
          </Press>
        </View>
      ) : (
        <View style={[st.inputRow, { backgroundColor: t.surface }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => send(text)}
            placeholder="Nhắn kế hoạch bạn muốn xếp..."
            placeholderTextColor={t.sub}
            style={[st.input, { color: t.text }]}
            returnKeyType="send"
          />
          {text.trim() ? (
            <Press onPress={() => send(text)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Gửi">
              <Icon name="send" size={30} color={t.accent} />
            </Press>
          ) : (
            <Press onPress={listen} disabled={typing} hitSlop={8} style={[st.round, { backgroundColor: t.accent }]} accessibilityRole="button" accessibilityLabel="Nói kế hoạch">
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

function PlanCard({ msg, onShift, onApply }: { msg: Msg; onShift: (id: string) => void; onApply: (picked: PlanItem[]) => void }) {
  const t = useTheme();
  const st = useSt();
  const plan = msg.plan!;
  const [off, setOff] = useState<Set<string>>(new Set());
  const picked = plan.filter((p) => !off.has(p.task.id));
  return (
    <View style={[st.card, { backgroundColor: t.surface, borderColor: t.line }]}>
      <Txt v="caption" color={t.sub}>{`Lịch đề xuất · ${fmtDate(msg.date!).slice(0, 5)}`}</Txt>
      {plan.map((p) => {
        const on = !off.has(p.task.id);
        return (
          <View key={p.task.id} style={[st.row, { gap: 10, opacity: on ? 1 : 0.45 }]}>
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
                {p.task.subtasks.length > 0 && <Txt v="caption" color={t.sub}>{`${p.task.subtasks.length} việc con`}</Txt>}
              </View>
            </View>
            <Press
              onPress={() => onShift(p.task.id)}
              disabled={msg.applied}
              hitSlop={6}
              style={[st.time, { backgroundColor: msg.applied ? 'transparent' : t.chip }]}
              accessibilityRole="button"
              accessibilityLabel={`Dời ${p.task.title} thêm 15 phút`}>
              <Txt v="mono" color={t.sub}>{fmtRange(p.task.start!, p.task.duration)}</Txt>
            </Press>
          </View>
        );
      })}
      <Button
        label={msg.applied ? 'Đã áp dụng' : `Áp dụng vào lịch (${picked.length} việc)`}
        icon={msg.applied ? 'check' : undefined}
        disabled={msg.applied || picked.length === 0}
        onPress={() => onApply(picked)}
      />
    </View>
  );
}

const useSt = makeStyles(() => ({
  bubble: {
    position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 8 },
  iconBtn: { padding: 6 },
  row: { flexDirection: 'row', alignItems: 'center' },
  chipBar: { flexGrow: 0, marginTop: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  msg: { maxWidth: '85%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 12 },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  time: { paddingHorizontal: 6, paddingVertical: 4, borderRadius: 8 },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, paddingLeft: 16, paddingRight: 6, paddingVertical: 4, marginTop: 8, minHeight: 48 },
  input: { flex: 1, fontSize: 16, paddingVertical: 8 },
}));
