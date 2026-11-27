import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import {
  Card,
  ProgressBar,
  ScreenHeader,
  Loader,
  ErrorState,
  EmptyState,
} from '../components/common';
import { useFocusData } from '../hooks/useFocusData';
import { api } from '../services/api';
import { formatShortDate, formatTimeAgo } from '../utils/format';

export default function AchievementsScreen({ navigation }) {
  const [tab, setTab] = useState('badges');

  const { data, loading, refreshing, error, reload, refresh } = useFocusData(
    async () => {
      const [ach, tx] = await Promise.all([
        api.gamification.achievements(),
        api.gamification.pointsHistory({ limit: 50 }),
      ]);
      return { achievements: ach.data, pointsHistory: tx.data };
    },
    []
  );

  if (loading && !data) return <Loader message="Loading achievements..." />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const achData = data.achievements;
  const txItems = data.pointsHistory || [];

  const renderBadge = ({ item }) => (
    <Card style={[styles.badgeCard, !item.unlocked && styles.badgeLocked]}>
      <View style={styles.row}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: item.unlocked ? COLORS.primaryLight : COLORS.surfaceAlt },
          ]}
        >
          <MaterialCommunityIcons
            name={item.unlocked ? 'medal' : 'lock-outline'}
            size={26}
            color={item.unlocked ? COLORS.primary : COLORS.textMuted}
          />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={[styles.progressNums, item.unlocked && { color: COLORS.primary }]}>
              {item.unlocked ? 'Unlocked ✓' : `${item.current} / ${item.target}`}
            </Text>
          </View>
          <Text style={styles.desc}>{item.description}</Text>
          <View style={{ marginTop: 8 }}>
            <ProgressBar
              progress={item.progress}
              color={item.unlocked ? COLORS.primary : COLORS.accent}
              height={6}
            />
          </View>
          {item.unlockedAt && (
            <Text style={styles.unlockedDate}>Unlocked on {formatShortDate(item.unlockedAt)}</Text>
          )}
        </View>
      </View>
    </Card>
  );

  const renderTx = ({ item }) => {
    const positive = item.points >= 0;
    return (
      <Card>
        <View style={styles.row}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: positive ? COLORS.primaryLight : COLORS.dangerLight },
            ]}
          >
            <MaterialCommunityIcons
              name={positive ? 'plus-circle' : 'minus-circle'}
              size={22}
              color={positive ? COLORS.primary : COLORS.danger}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{item.description}</Text>
            <Text style={styles.desc}>
              {item.source.toUpperCase()} • {formatTimeAgo(item.createdAt)}
            </Text>
          </View>
          <Text
            style={[
              styles.txPts,
              { color: positive ? COLORS.primary : COLORS.danger },
            ]}
          >
            {positive ? `+${item.points}` : item.points} pts
          </Text>
        </View>
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Achievements & Points"
        subtitle={`${achData.unlockedCount} of ${achData.total} badges unlocked`}
        onBack={() => navigation.goBack()}
      />

      <View style={styles.tabsRow}>
        {[
          { key: 'badges', label: `Badges (${achData.unlockedCount}/${achData.total})` },
          { key: 'history', label: 'Points Ledger' },
        ].map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={tab === 'badges' ? achData.items : txItems}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={refresh}
        renderItem={tab === 'badges' ? renderBadge : renderTx}
        ListEmptyComponent={
          <EmptyState
            icon="star-outline"
            title="No points transactions yet"
            subtitle="Log eco-friendly activities or claim challenges to earn points."
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    gap: 8,
  },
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
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: '#FFF' },
  list: { padding: SPACING.md, paddingBottom: 32, flexGrow: 1 },
  badgeCard: {},
  badgeLocked: { opacity: 0.78 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  progressNums: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  desc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  unlockedDate: { fontSize: 11, color: COLORS.primary, marginTop: 4, fontWeight: '600' },
  txPts: { fontSize: 15, fontWeight: '900' },
});
