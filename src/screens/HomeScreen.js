import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Card, Avatar, ProgressBar, ProgressRing, Loader, ErrorState, EmptyState } from '../components/common';
import { EmissionBarChart } from '../components/charts';
import { ActivityItem } from '../components/ActivityItem';
import { useAuth } from '../context/AuthContext';
import { useFocusData } from '../hooks/useFocusData';
import { api } from '../services/api';
import { formatKg } from '../utils/format';

const QUICK_ACTIONS = [
  { label: 'Walked', icon: 'walk', category: 'transport', activityType: 'walking', quantity: '2' },
  { label: 'Cycled', icon: 'bike', category: 'transport', activityType: 'cycling', quantity: '4' },
  { label: 'Bus / Train', icon: 'bus', category: 'transport', activityType: 'bus', quantity: '5' },
  { label: 'Veg Meal', icon: 'food-apple', category: 'food', activityType: 'vegetarian_meal', quantity: '1' },
  { label: 'Refill Bottle', icon: 'bottle-soda-classic-outline', category: 'lifestyle', activityType: 'reusable_bottle', quantity: '1' },
  { label: 'Electricity', icon: 'lightning-bolt', category: 'electricity', activityType: 'grid_electricity', quantity: '3' },
];

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useFocusData(
    async () => (await api.carbon.dashboard()).data,
    []
  );

  if (loading && !data) return <Loader message="Loading your eco-dashboard..." />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const { summary, gamification, recentActivities, weekSeries, tip } = data;
  const levelInfo = gamification.levelInfo;
  const goal = summary.dailyGoal;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
      >
        {/* Top Greeting + Level */}
        <View style={styles.topBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0] || 'Eco Friend'} 👋</Text>
            <Text style={styles.subGreeting}>
              Level {levelInfo.level} • {levelInfo.name}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.pointsBadge}
            onPress={() => navigation.navigate('Achievements')}
          >
            <MaterialCommunityIcons name="star-circle" size={20} color={COLORS.primary} />
            <Text style={styles.pointsText}>{gamification.totalPoints} pts</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('ProfileTab')}>
            <Avatar avatar={user?.avatar} size={42} />
          </TouchableOpacity>
        </View>

        {/* Hero Card: Today's Carbon + Daily Goal Ring */}
        <Card style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={{ flex: 1, paddingRight: SPACING.md }}>
              <Text style={styles.heroLabel}>TODAY&apos;S CARBON FOOTPRINT</Text>
              <Text style={styles.heroValue}>{formatKg(summary.today.co2)}</Text>
              <Text style={styles.heroSub}>
                {goal.exceeded
                  ? `Above your ${goal.limitKg} kg daily target`
                  : `${goal.remainingKg.toFixed(2)} kg remaining of ${goal.limitKg} kg target`}
              </Text>
              {summary.today.avoided > 0 && (
                <View style={styles.avoidedPill}>
                  <MaterialCommunityIcons name="leaf" size={14} color={COLORS.secondary} />
                  <Text style={styles.avoidedPillText}>
                    Est. {summary.today.avoided.toFixed(2)} kg avoided today vs baseline
                  </Text>
                </View>
              )}
            </View>
            <ProgressRing
              size={104}
              strokeWidth={10}
              progress={goal.progress}
              color={goal.exceeded ? '#FBBF24' : COLORS.secondary}
              label={`${Math.round(goal.progress * 100)}%`}
              sublabel="of goal"
            />
          </View>

          <View style={styles.periodStatsRow}>
            <View style={styles.periodStat}>
              <Text style={styles.periodLabel}>This Week</Text>
              <Text style={styles.periodVal}>{formatKg(summary.week.co2)}</Text>
            </View>
            <View style={styles.periodDivider} />
            <View style={styles.periodStat}>
              <Text style={styles.periodLabel}>This Month</Text>
              <Text style={styles.periodVal}>{formatKg(summary.month.co2)}</Text>
            </View>
            <View style={styles.periodDivider} />
            <View style={styles.periodStat}>
              <Text style={styles.periodLabel}>Today&apos;s Logs</Text>
              <Text style={styles.periodVal}>{summary.today.count}</Text>
            </View>
          </View>
        </Card>

        {/* Gamification Level Progress Bar */}
        <Card onPress={() => navigation.navigate('Achievements')}>
          <View style={styles.levelRow}>
            <View style={styles.levelIconBox}>
              <MaterialCommunityIcons name="sprout" size={22} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.levelHeader}>
                <Text style={styles.levelTitle}>
                  Level {levelInfo.level}: {levelInfo.name}
                </Text>
                <Text style={styles.levelPts}>
                  {levelInfo.nextLevel
                    ? `${levelInfo.pointsToNext} pts to ${levelInfo.nextLevel.name}`
                    : 'Max Level Reached!'}
                </Text>
              </View>
              <ProgressBar progress={levelInfo.progress} color={COLORS.accent} height={8} />
            </View>
          </View>
        </Card>

        {/* Quick Log Buttons */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Activity Log</Text>
          <TouchableOpacity onPress={() => navigation.navigate('CarbonCalculator')}>
            <Text style={styles.sectionLink}>Calculator →</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickScroll}>
          {QUICK_ACTIONS.map((q) => (
            <TouchableOpacity
              key={q.label}
              style={styles.quickBtn}
              onPress={() =>
                navigation.navigate('AddActivity', {
                  preset: { category: q.category, activityType: q.activityType, quantity: q.quantity },
                })
              }
            >
              <View style={styles.quickIcon}>
                <MaterialCommunityIcons name={q.icon} size={22} color={COLORS.primary} />
              </View>
              <Text style={styles.quickLabel}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Daily Eco-Tip */}
        <Card style={styles.tipCard}>
          <View style={styles.tipHeader}>
            <MaterialCommunityIcons name="lightbulb-on-outline" size={20} color={COLORS.primary} />
            <Text style={styles.tipTitle}>Daily Eco-Tip</Text>
          </View>
          <Text style={styles.tipBody}>{tip}</Text>
        </Card>

        {/* 7-Day Emission Chart */}
        <Card>
          <View style={styles.sectionHeaderInline}>
            <View>
              <Text style={styles.cardTitle}>Last 7 Days (kg CO₂e)</Text>
              <Text style={styles.cardSub}>Daily emissions trend</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Analytics')}>
              <Text style={styles.sectionLink}>Full Analytics →</Text>
            </TouchableOpacity>
          </View>
          <EmissionBarChart data={weekSeries} height={175} />
        </Card>

        {/* Recent Activities */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activities</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ActivitiesTab')}>
            <Text style={styles.sectionLink}>See All →</Text>
          </TouchableOpacity>
        </View>
        {recentActivities.length === 0 ? (
          <EmptyState
            icon="notebook-outline"
            title="No activities logged yet"
            subtitle="Tap one of the quick buttons above to log your first activity and earn eco-points!"
            actionLabel="Log Activity"
            onAction={() => navigation.navigate('AddActivity')}
          />
        ) : (
          recentActivities.map((act) => <ActivityItem key={act._id} activity={act} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.md, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: 10,
  },
  greeting: { fontSize: 21, fontWeight: '800', color: COLORS.text },
  subGreeting: { fontSize: 13, fontWeight: '600', color: COLORS.primary, marginTop: 2 },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    gap: 5,
  },
  pointsText: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
    padding: SPACING.lg,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLabel: { fontSize: 11, fontWeight: '800', color: COLORS.secondary, letterSpacing: 0.8 },
  heroValue: { fontSize: 28, fontWeight: '900', color: '#FFF', marginTop: 4 },
  heroSub: { fontSize: 12, color: '#E2F5EA', marginTop: 4 },
  avoidedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginTop: 10,
    alignSelf: 'flex-start',
    gap: 5,
  },
  avoidedPillText: { fontSize: 11, fontWeight: '600', color: '#FFF' },
  periodStatsRow: {
    flexDirection: 'row',
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  periodStat: { flex: 1, alignItems: 'center' },
  periodDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  periodLabel: { fontSize: 11, color: '#D1FAE5' },
  periodVal: { fontSize: 14, fontWeight: '800', color: '#FFF', marginTop: 3 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  levelIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  levelTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  levelPts: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  sectionHeaderInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  sectionLink: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  quickScroll: { paddingBottom: SPACING.md, gap: 10 },
  quickBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginRight: 10,
    minWidth: 92,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickLabel: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  tipCard: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  tipTitle: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  tipBody: { fontSize: 13, color: COLORS.text, lineHeight: 19 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  cardSub: { fontSize: 12, color: COLORS.textMuted },
});
