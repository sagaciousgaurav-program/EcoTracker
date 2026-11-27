import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, G, Circle, Text as SvgText } from 'react-native-svg';
import { COLORS, SPACING, CATEGORY_META } from '../constants/theme';

/**
 * Clean, responsive SVG Bar Chart for daily/weekly/monthly emissions.
 */
export function EmissionBarChart({ data = [], height = 180, barColor = COLORS.primary }) {
  if (!data || data.length === 0) return null;
  const maxVal = Math.max(1, ...data.map((d) => Number(d.co2) || 0));
  const chartHeight = height - 42;
  const colWidth = 100 / data.length;

  return (
    <View style={[styles.chartContainer, { height }]}>
      <View style={[styles.barsRow, { height: chartHeight }]}>
        {data.map((item, idx) => {
          const val = Number(item.co2) || 0;
          const pct = Math.max(val > 0 ? 0.06 : 0.02, val / maxVal);
          const barH = Math.round(pct * (chartHeight - 24));
          return (
            <View key={item.key || idx} style={[styles.barCol, { width: `${colWidth}%` }]}>
              <Text style={styles.barValue} numberOfLines={1}>
                {val > 0 ? val.toFixed(1) : ''}
              </Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: barH,
                      backgroundColor: val > 0 ? barColor : COLORS.border,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
      <View style={styles.labelsRow}>
        {data.map((item, idx) => (
          <View key={item.key || idx} style={{ width: `${colWidth}%`, alignItems: 'center' }}>
            <Text style={styles.barLabel} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Category distribution breakdown with horizontal stacked bar + legend.
 */
export function CategoryBreakdownChart({ categories = [], totalCo2 = 0 }) {
  return (
    <View>
      <View style={styles.stackedTrack}>
        {totalCo2 > 0 ? (
          categories.map((c) => {
            if (!c.co2) return null;
            const meta = CATEGORY_META[c.category] || { color: COLORS.primary };
            return (
              <View
                key={c.category}
                style={{
                  flex: Math.max(0.05, c.co2 / totalCo2),
                  backgroundColor: meta.color,
                  height: '100%',
                }}
              />
            );
          })
        ) : (
          <View style={{ flex: 1, backgroundColor: COLORS.surfaceAlt }} />
        )}
      </View>

      <View style={{ marginTop: SPACING.md }}>
        {categories.map((c) => {
          const meta = CATEGORY_META[c.category] || { label: c.category, color: COLORS.primary };
          return (
            <View key={c.category} style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: meta.color }]} />
              <Text style={styles.legendLabel}>{meta.label}</Text>
              <Text style={styles.legendCount}>{c.count} logs</Text>
              <Text style={styles.legendVal}>
                {Number(c.co2).toFixed(2)} kg ({c.percent}%)
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartContainer: { width: '100%', paddingTop: 6 },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 6,
  },
  barCol: { alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  barValue: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 4 },
  barTrack: { width: '58%', maxWidth: 26, alignItems: 'center', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 6 },
  labelsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  barLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  stackedTrack: {
    height: 16,
    borderRadius: 8,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  legendDot: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  legendLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.text },
  legendCount: { fontSize: 12, color: COLORS.textMuted, marginRight: 12 },
  legendVal: { fontSize: 13, fontWeight: '700', color: COLORS.text },
});
