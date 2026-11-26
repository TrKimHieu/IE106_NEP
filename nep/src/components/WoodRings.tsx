import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { Press, Txt } from '@/components/ui';
import { weekRings } from '@/lib/rings';
import { R, makeStyles, useTheme } from '@/lib/theme';
import { todayKey } from '@/lib/time';
import type { Task } from '@/store/types';

const SIZE = 150;
const R0 = 18;
const GAP = 10;

/** Tree-ring view of the last six weeks. Innermost = this week, drawn as an arc that grows day by day. */
export function WoodRings({ tasks, streak, onPress, size = SIZE }: { tasks: Task[]; streak: number; onPress?: () => void; size?: number }) {
  const st = useSt();
  const t = useTheme();
  const { rings, daysDone, wilted, caption } = weekRings(tasks, todayKey());
  const c = size / 2;
  const scale = size / SIZE;
  const ink = wilted ? t.sub : t.accent;

  const art = (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      {rings.map((ring, i) => {
        const r = (R0 + i * GAP) * scale;
        const w = ring.width * scale * 0.65; // leave air between rings
        if (i > 0) return <Circle key={ring.start} cx={c} cy={c} r={r} stroke={t.accent} strokeOpacity={ring.opacity * (ring.minutes ? 0.85 : 0.3)} strokeWidth={w} fill="none" />;
        const len = 2 * Math.PI * r;
        return (
          <G key={ring.start}>
            <Circle cx={c} cy={c} r={r} stroke={t.faint} strokeWidth={w} fill="none" />
            {daysDone > 0 && <Circle cx={c} cy={c} r={r} stroke={ink} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={`${(len * daysDone) / 7} ${len}`} />}
          </G>
        );
      })}
    </Svg>
  );
  if (!onPress) return art;

  return (
    <Press onPress={onPress} style={st.card} accessibilityRole="button" accessibilityLabel={`Vòng gỗ: chuỗi ${streak} ngày, tuần này ${daysDone} trên 7 ngày. ${caption}`}>
      {art}
      <View style={{ flex: 1, gap: 4 }}>
        <Txt v="caption">Chuỗi hiện tại</Txt>
        <Txt v="number" style={{ fontSize: 34, lineHeight: 40 }}>{streak} ngày</Txt>
        <Txt v="label">Tuần này {daysDone}/7 ngày</Txt>
        <Txt v="caption">{wilted ? 'Vòng trong đang nhạt: hoàn thành một việc hôm nay để giữ chuỗi.' : caption}</Txt>
      </View>
    </Press>
  );
}

const useSt = makeStyles((t) => ({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: t.surface, borderRadius: R.card, padding: 14 },
}));
