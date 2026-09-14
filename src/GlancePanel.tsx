import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, useHoldMenuColors, type HoldMenuColors } from './theme';

export interface GlanceStat {
  value: string;
  label: string;
}

/**
 * The shared inner layout for a hold-to-peek "glance" panel — a header slot, a row of key stats,
 * and whatever `body` fills the rest (a sparkline, a donut, anything). The panel's own chrome
 * (background/border/size) is applied by whichever overlay renders `glance` — both the fallback
 * overlay and the native peek size it square via `glancePanelSize()`/`glancePanelStyle()` (see
 * `HoldMenuOverlay`) — so this component only owns the inside and must stay `flex: 1` to actually
 * fill whatever square it's handed. `body` isn't forced to stretch — a chart that wants to fill
 * the panel should set `flex: 1` on itself.
 */
export function GlancePanel({
  header,
  stats,
  body,
  caption,
}: {
  /** Badge/icon + title row — bring your own. */
  header: ReactNode;
  stats: GlanceStat[];
  body: ReactNode;
  caption: string;
}) {
  const colors = useHoldMenuColors();
  const styles = createStyles(colors);

  return (
    <View style={styles.root}>
      <View style={styles.header}>{header}</View>
      <View style={styles.statRow}>
        {stats.map((s) => (
          <View key={s.label} style={styles.statCell}>
            <Text style={styles.statValue} numberOfLines={1}>
              {s.value}
            </Text>
            <Text style={styles.statLabel} numberOfLines={1}>
              {s.label}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.divider} />
      <View style={styles.body}>{body}</View>
      <Text style={styles.caption}>{caption}</Text>
    </View>
  );
}

const createStyles = (colors: HoldMenuColors) =>
  StyleSheet.create({
    root: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    statRow: { flexDirection: 'row', marginTop: spacing.lg },
    statCell: { flex: 1, alignItems: 'center', gap: 2 },
    statValue: { fontSize: 22, fontWeight: '700', color: colors.text },
    statLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase', color: colors.textMuted },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.md },
    body: { flex: 1, justifyContent: 'center' },
    caption: { fontSize: 10, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  });
