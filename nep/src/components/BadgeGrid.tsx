import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Press, Txt } from '@/components/ui';
import { BADGES, type Badge, type BadgeState } from '@/lib/badges';
import { R, makeStyles, mix, useTheme } from '@/lib/theme';
import { todayKey } from '@/lib/time';
import type { Task } from '@/store/types';

/** Unlocked badges in colour; locked ones faded with their progress. */
export function BadgeGrid({ tasks, onOpen }: { tasks: Task[]; onOpen: (badge: Badge, state: BadgeState) => void }) {
  const st = useSt();
  const t = useTheme();
  const today = todayKey();
  return (
    <View style={st.grid}>
      {BADGES.map((b) => {
        const s = b.check(tasks, today);
        return (
          <Press key={b.id} onPress={() => onOpen(b, s)} style={st.cell}
            accessibilityRole="button" accessibilityLabel={`${b.title}: ${b.note}. ${s.done ? 'Đã mở, bấm để chia sẻ' : `Tiến độ ${s.have} trên ${s.goal}, bấm để xem cách mở`}`}>
            {/* Only the medal fades when locked; fading the label too pushed it below readable contrast. */}
            <View style={[st.medal, { backgroundColor: s.done ? t.accent : mix(t.sub, t.surface, 0.25) }, !s.done && { opacity: 0.55 }]}>
              <Icon name={b.icon} size={22} color={s.done ? t.onAccent : t.sub} />
            </View>
            <Txt v="caption" numberOfLines={2} color={s.done ? t.text : t.sub} style={{ textAlign: 'center' }}>{b.title}</Txt>
            {!s.done && s.goal > 1 && <Txt v="mono" color={t.sub} style={{ fontSize: 12 }}>{s.have}/{s.goal}</Txt>}
          </Press>
        );
      })}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: t.surface, borderRadius: R.card, padding: 12, rowGap: 14 },
  // Four per row (not five) so names like "Một tuần liền" fit on two lines instead of colliding.
  cell: { width: '25%', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  medal: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
}));
