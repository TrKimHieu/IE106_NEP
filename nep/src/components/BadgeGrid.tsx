import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Press, Txt } from '@/components/ui';
import type { BadgeProgress } from '@/lib/badges';
import { R, makeStyles, mix, useTheme } from '@/lib/theme';
/** One tile per achievement, showing its highest unlocked milestone. */
export function BadgeGrid({ groups, onOpen }: { groups: BadgeProgress[]; onOpen: (group: BadgeProgress) => void }) {
  const st = useSt();
  const t = useTheme();
  return (
    <View style={st.grid}>
      {groups.map((group) => {
        const { badge, state } = group.current;
        const next = group.levels.find((level) => !level.state.done);
        return (
          <Press key={group.levels[0].badge.id} onPress={() => onOpen(group)} style={st.cell}
            accessibilityRole="button" accessibilityLabel={`${badge.title}. ${state.done ? 'Đã mở' : badge.note}${next && next.state.goal > 1 ? `. Mốc ${next.badge.title}: ${next.state.have} trên ${next.state.goal}` : ''}. Xem thành tựu.`}>
            <View style={[st.medal, { backgroundColor: state.done ? t.accent : mix(t.sub, t.surface, 0.18) }]}>
              <Icon name={badge.icon} size={22} color={state.done ? t.onAccent : t.sub} />
              {!state.done && <View style={st.lock}><Icon name="lock" size={11} color={t.text} /></View>}
            </View>
            <Txt v="caption" numberOfLines={2} color={state.done ? t.text : t.sub} style={st.label}>{badge.title}</Txt>
            {next && next.state.goal > 1 && (
              <Txt v="caption" style={st.label}>{state.done ? 'Mốc sau ' : ''}{next.state.have}/{next.state.goal}</Txt>
            )}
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
  lock: { position: 'absolute', right: -2, bottom: -2, width: 18, height: 18, borderRadius: 9, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center' },
}));
