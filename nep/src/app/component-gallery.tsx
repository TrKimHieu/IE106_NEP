import { useLocalSearchParams } from 'expo-router';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';

import { GalleryPiece } from '@/components/GalleryPieces';
import { TabBar } from '@/components/TabBar';
import { TaskRow } from '@/components/Timeline';
import { Button } from '@/components/ui';
import { PALETTE, useTheme } from '@/lib/theme';
import { todayKey } from '@/lib/time';
import { useStore } from '@/store';
import type { Layout, Task } from '@/store/types';

/*
 * Renders one component alone, so tools/render-components.py can export it for
 * the Figma handoff: /component-gallery?c=<component>&v=<variant>
 * Nothing in the app links here.
 */

const noop = () => {};
const WIDTH = 390;

const BUTTONS: Record<string, ComponentProps<typeof Button>> = {
  solid: { label: 'Tiếp tục', onPress: noop },
  'solid-icon': { label: 'Đánh dấu xong', icon: 'checkCircle', onPress: noop },
  'surface-icon': { label: 'Sửa tác vụ', icon: 'pencil', variant: 'surface', onPress: noop },
  ghost: { label: 'Không bật', variant: 'ghost', onPress: noop },
  disabled: { label: 'Tiếp tục', disabled: true, onPress: noop },
};

const task = (date: string, over: Partial<Task> = {}): Task => ({
  id: 'demo',
  title: 'Học IE106',
  icon: 'school',
  color: PALETTE[4],
  date,
  start: 540,
  duration: 90,
  repeat: 'none',
  doneDates: [],
  notes: 'Ôn chương 3',
  subtasks: [
    { id: 'a', title: 'Đọc slide', done: true },
    { id: 'b', title: 'Làm bài tập', done: false },
  ],
  ...over,
});

const BEFORE = 480;
const DURING = 570;
const ROWS: Record<string, { now: number; over?: Partial<Task>; layout?: Layout; frozen?: { swipeX?: number; dragStart?: number }; done?: boolean }> = {
  upcoming: { now: BEFORE },
  running: { now: DURING },
  done: { now: DURING, done: true },
  repeat: { now: BEFORE, over: { repeat: 'daily', subtasks: [], notes: '' } },
  short: { now: BEFORE, over: { duration: 15, subtasks: [], notes: '' } },
  'layout-simplified': { now: BEFORE, layout: 'simplified' },
  'layout-minimal': { now: BEFORE, layout: 'minimal' },
  'swipe-done': { now: BEFORE, frozen: { swipeX: 100 } },
  'swipe-delete': { now: BEFORE, frozen: { swipeX: -100 } },
  dragging: { now: BEFORE, frozen: { dragStart: 600 } },
};

const TABS = ['dashboard', 'index', 'search', 'profile'];

function Demo({ c, v }: { c: string; v: string }): ReactNode {
  const t = useTheme();
  if (c === 'button') return <Button {...BUTTONS[v]} style={{ alignSelf: 'center', minWidth: 220 }} />;
  if (c === 'taskrow') {
    const r = ROWS[v];
    const date = todayKey();
    const layout = r.layout ?? 'full';
    return (
      <View style={{ backgroundColor: t.surface, paddingVertical: r.frozen?.dragStart != null ? 24 : 8, paddingRight: 8, overflow: r.frozen?.dragStart != null ? 'visible' : 'hidden' }}>
        <TaskRow
          task={task(date, { ...r.over, doneDates: r.done ? [date] : [] })}
          date={date}
          now={r.now}
          first
          last
          layout={layout}
          timeW={layout === 'minimal' ? 0 : 50}
          railW={64}
          frozen={r.frozen}
          onOpen={noop}
          onToggle={noop}
          onDelete={noop}
          onMove={noop}
          onFocus={noop}
        />
      </View>
    );
  }
  if (c === 'tabbar') {
    const props = {
      state: { index: TABS.indexOf(v), routes: TABS.map((name) => ({ name, key: name })) },
      navigateToTab: noop,
      insets: { top: 0, right: 0, bottom: 0, left: 0 },
    } as unknown as ComponentProps<typeof TabBar>;
    return <TabBar {...props} />;
  }
  return <GalleryPiece c={c} v={v} />;
}

export default function ComponentGallery() {
  const { c = '', v = '' } = useLocalSearchParams<{ c: string; v: string }>();
  const t = useTheme();
  const { ready, settings, dispatch } = useStore();
  // Headless browsers report a dark system theme; the handoff images are light mode.
  useEffect(() => {
    if (ready && settings.theme !== 'light') dispatch({ type: 'settings', patch: { theme: 'light' } });
  }, [ready, settings.theme, dispatch]);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, padding: 24, alignItems: 'flex-start' }}>
      <View style={{ width: WIDTH }} testID="specimen">
        <Demo c={c} v={v} />
      </View>
    </View>
  );
}
