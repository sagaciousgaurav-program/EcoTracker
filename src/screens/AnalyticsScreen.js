import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Card, ScreenHeader, Loader, ErrorState } from '../components/common';
import { EmissionBarChart, CategoryBreakdownChart } from '../components/charts';
import { useFocusData } from '../hooks/useFocusData';
import { api } from '../services/api';
import { formatKg, formatActivityLabel } from '../utils/format';

export default function AnalyticsScreen({ navigation }) {
  const [periodTab, setPeriodTab] = useState('daily');
  const [catPeriod, setCatPeriod] = useState('month');

  const { data, loading, refreshing, error, reload, refresh } = useFocusData(
    async () => {
      const [daily, weekly, monthly, categories] = await Promise.all([
        api.analytics.daily(7),
        api.analytics.weekly(8),
        api.analytics.monthly(6),
        api.analytics.categories(catPeriod),
      ]);
      return {
        daily: daily.data,
        weekly: weekly.data,
        monthly: monthly.data,
        categories: categories.data,
      };
    },
    [catPeriod]
  );

  if (loading && !data) return <Loader message="Aggregating carbon analytics..." />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const activeSeries =
    periodTab === 'daily'
      ? data.daily
      : periodTab === 'weekly'
      ? data.weekly
      : data.monthly;

  const trend = activeSeries?.trend;
  const cats = data.categories;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Carbon Analytics"
        subtitle="Trends, category breakdowns & reductions"
        onBack={() => navigation.goBack()}
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
      >
        {/* Period switcher */}
        <View style={styles.tabsRow}>
          {[
            { key: 'daily', label: 'Daily (7d)' },
            { key: 'weekly', label: 'Weekly (8w)' },
            { key: 'monthly', label: 'Monthly (6m)' },
          ].map((t) => {
            const active = periodTab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setPeriodTab(t.key)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Bar chart card */}
        <Card>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.cardTitle}>
                {periodTab === 'daily'
                  ? 'Daily Emissions'
                  : periodTab === 'weekly'
                  ? 'Weekly Emissions'
                  : 'Monthly Emissions'}
              </Text>
              <Text style={styles.cardSub}>
                Total: {formatKg(activeSeries.total)} • Avg: {formatKg(activeSeries.average)}
              </Text>
            </View>
            {trend && trend.changePct !== null && (
              <View
                style={[
                  styles.trendPill,
                  { backgroundColor: trend.direction === 'down' ? COLORS.primaryLight : COLORS.warningLight },
                ]}
              >
                <MaterialCommunityIcons
                  name={trend.direction === 'down' ? 'trending-down' : 'trending-up'}
                  size={16}
                  color={trend.direction === 'down' ? COLORS.primary : COLORS.warning}
                />
                <Text
                  style={[
                    styles.trendText,
                    { color: trend.direction === 'down' ? COLORS.primary : COLORS.warning },
                  ]}
                >
                  {trend.changePct > 0 ? `+${trend.changePct}%` : `${trend.changePct}%`}
                </Text>
              </View>
            )}
          </View>
          <EmissionBarChart data={activeSeries.series} height={190} />
        </Card>

        {/* Category breakdown */}
        <Card>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.cardTitle}>Category Distribution</Text>
              <Text style={styles.cardSub}>
                {formatKg(cats.totalCo2)} across {cats.activityCount} activities
              </Text>
            </View>
            <View style={styles.catFilterRow}>
              {['week', 'month', 'all'].map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setCatPeriod(p)}
                  style={[styles.smallChip, catPeriod === p && styles.smallChipActive]}
                >
                  <Text style={[styles.smallChipText, catPeriod === p && styles.smallChipTextActive]}>
                    {p.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <CategoryBreakdownChart categories={cats.byCategory} totalCo2={cats.totalCo2} />
        </Card>

        {/* Historical Stats & Avoided Emissions */}
        <Card>
          <Text style={styles.cardTitle}>Impact Highlights ({catPeriod.toUpperCase()})</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{cats.activityCount}</Text>
              <Text style={styles.statLabel}>Total Logs</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: COLORS.primary }]}>{cats.ecoActivityCount}</Text>
              <Text style={styles.statLabel}>Low-Carbon Actions</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: COLORS.accent }]}>
                {cats.totalAvoided.toFixed(2)} kg
              </Text>
              <Text style={styles.statLabel}>Avoided vs Baseline</Text>
            </View>
          </View>

          {cats.byType?.length > 0 && (
            <View style={{ marginTop: SPACING.md }}>
              <Text style={styles.subHeading}>Top Activity Breakdown</Text>
              {cats.byType.slice(0, 6).map((t) => (
                <View key={`${t.category}-${t.activityType}`} style={styles.typeRow}>
                  <Text style={styles.typeName}>{formatActivityLabel(t.activityType)}</Text>
                  <Text style={styles.typeQty}>
                    {t.quantity} {t.unit} ({t.count}x)
                  </Text>
                  <Text style={styles.typeCo2}>{formatKg(t.co2)}</Text>
                </View>
              ))}
            </View>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.md, paddingBottom: 32 },
  tabsRow: { flexDirection: 'row', gap: 8, marginBottom: SPACING.md },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: '#FFF' },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  cardSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    gap: 4,
  },
  trendText: { fontSize: 12, fontWeight: '800' },
  catFilterRow: { flexDirection: 'row', gap: 4 },
  smallChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceAlt,
  },
  smallChipActive: { backgroundColor: COLORS.primary },
  smallChipText: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  smallChipTextActive: { color: '#FFF' },
  statsGrid: {
    flexDirection: 'row',
    marginTop: SPACING.md,
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    padding: 12,
    alignItems: 'center',
  },
  statVal: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2, textAlign: 'center' },
  subHeading: { fontSize: 13, fontWeight: '800', color: COLORS.textSecondary, marginBottom: 6 },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  typeName: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.text },
  typeQty: { fontSize: 12, color: COLORS.textMuted, marginRight: 12 },
  typeCo2: { fontSize: 13, fontWeight: '700', color: COLORS.text },
});
