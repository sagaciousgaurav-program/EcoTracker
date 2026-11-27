import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import {
  Card,
  Avatar,
  Loader,
  ErrorState,
  EmptyState,
  ScreenHeader,
} from '../components/common';
import { useFocusData } from '../hooks/useFocusData';
import { api } from '../services/api';

export default function LeaderboardScreen() {
  const [period, setPeriod] = useState('global');

  const { data, loading, refreshing, error, reload, refresh } = useFocusData(
    async () =>
      period === 'global'
        ? (await api.leaderboard.global()).data
        : (await api.leaderboard.weekly()).data,
    [period]
  );

  const entries = data?.entries || [];
  const currentUser = data?.currentUser;

  const renderRow = ({ item }) => {
    const medalColor =
      item.rank === 1 ? '#EAB308' : item.rank === 2 ? '#94A3B8' : item.rank === 3 ? '#D97706' : null;
    return (
      <View style={[styles.row, item.isCurrentUser && styles.rowCurrent]}>
        <View style={styles.rankCol}>
          {medalColor ? (
            <MaterialCommunityIcons name="medal" size={24} color={medalColor} />
          ) : (
            <Text style={styles.rankText}>#{item.rank}</Text>
          )}
        </View>
        <Avatar avatar={item.avatar} size={42} />
        <View style={styles.userCol}>
          <Text style={styles.userName}>
            {item.name} {item.isCurrentUser ? '(You)' : ''}
          </Text>
          <Text style={styles.userLevel}>
            Level {item.level} • {item.levelName}
          </Text>
        </View>
        <View style={styles.pointsCol}>
          <Text style={styles.pointsVal}>{item.points}</Text>
          <Text style={styles.pointsUnit}>pts</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Leaderboard"
        subtitle="Compete with the community on earned eco-points"
      />

      <View style={styles.tabsRow}>
        {[
          { key: 'global', label: 'All-Time Global' },
          { key: 'weekly', label: 'This Week' },
        ].map((t) => {
          const active = period === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setPeriod(t.key)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {currentUser && (
        <View style={styles.myRankWrap}>
          <Card style={styles.myRankCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar avatar={currentUser.avatar} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={styles.myRankLabel}>YOUR CURRENT RANK</Text>
                <Text style={styles.myRankValue}>
                  {currentUser.rank ? `#${currentUser.rank}` : 'Unranked this week'} •{' '}
                  {currentUser.points} pts
                </Text>
              </View>
              <View style={styles.levelBadge}>
                <Text style={styles.levelBadgeText}>Lvl {currentUser.level}</Text>
              </View>
            </View>
          </Card>
        </View>
      )}

      {loading && !data ? (
        <Loader message="Loading rankings..." />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => String(item.userId)}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={refresh}
          renderItem={renderRow}
          ListEmptyComponent={
            <EmptyState
              icon="podium"
              title="No points earned this week yet"
              subtitle="Log an eco-friendly activity or claim a challenge to take the #1 spot!"
            />
          }
        />
      )}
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
  myRankWrap: { paddingHorizontal: SPACING.md },
  myRankCard: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
    marginBottom: SPACING.sm,
  },
  myRankLabel: { fontSize: 10, fontWeight: '800', color: COLORS.secondary, letterSpacing: 0.7 },
  myRankValue: { fontSize: 16, fontWeight: '900', color: '#FFF', marginTop: 2 },
  levelBadge: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  levelBadgeText: { color: '#FFF', fontWeight: '800', fontSize: 12 },
  list: { padding: SPACING.md, paddingBottom: 32, flexGrow: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowCurrent: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceAlt },
  rankCol: { width: 38, alignItems: 'center', marginRight: 6 },
  rankText: { fontSize: 14, fontWeight: '800', color: COLORS.textSecondary },
  userCol: { flex: 1, marginLeft: 12 },
  userName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  userLevel: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  pointsCol: { alignItems: 'flex-end' },
  pointsVal: { fontSize: 16, fontWeight: '900', color: COLORS.primary },
  pointsUnit: { fontSize: 10, color: COLORS.textMuted },
});
