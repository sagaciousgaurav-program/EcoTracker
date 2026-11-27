import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import {
  Card,
  ProgressBar,
  Loader,
  ErrorState,
  EmptyState,
  ScreenHeader,
} from '../components/common';
import { useFocusData } from '../hooks/useFocusData';
import { api } from '../services/api';
import { formatShortDate } from '../utils/format';

const TABS = [
  { key: 'daily', label: 'Daily (+20 pts)' },
  { key: 'weekly', label: 'Weekly (+100 pts)' },
  { key: 'history', label: 'History' },
];

export default function ChallengesScreen({ navigation }) {
  const [tab, setTab] = useState('daily');

  const { data, loading, refreshing, error, reload, refresh } = useFocusData(
    async () => {
      if (tab === 'history') {
        return (await api.challenges.history()).data;
      }
      return (await api.challenges.list(tab)).data;
    },
    [tab]
  );

  const renderActiveChallenge = ({ item }) => {
    const isClaimed = item.status === 'claimed';
    const canClaim = item.canClaim;
    return (
      <Card
        onPress={() => navigation.navigate('ChallengeDetails', { challengeId: item._id })}
      >
        <View style={styles.rowTop}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="flag-variant" size={22} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc} numberOfLines={2}>
              {item.description}
            </Text>
          </View>
          <View style={styles.rewardPill}>
            <Text style={styles.rewardText}>+{item.rewardPoints}</Text>
          </View>
        </View>

        <View style={{ marginTop: SPACING.md }}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressText}>{item.progressText}</Text>
            <Text
              style={[
                styles.statusTag,
                canClaim && { color: COLORS.accent },
                isClaimed && { color: COLORS.primary },
              ]}
            >
              {isClaimed
                ? 'Claimed ✓'
                : canClaim
                ? 'Ready to Claim!'
                : item.joined
                ? 'In Progress'
                : 'Tap to Join'}
            </Text>
          </View>
          <ProgressBar
            progress={item.progressRatio}
            color={isClaimed ? COLORS.primary : COLORS.accent}
            height={8}
          />
        </View>
      </Card>
    );
  };

  const renderHistoryItem = ({ item }) => (
    <Card>
      <View style={styles.rowTop}>
        <View style={styles.iconBox}>
          <MaterialCommunityIcons
            name={item.status === 'claimed' ? 'check-decagram' : 'history'}
            size={22}
            color={item.status === 'claimed' ? COLORS.primary : COLORS.textMuted}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{item.challenge?.title}</Text>
          <Text style={styles.desc}>
            {item.challenge?.type?.toUpperCase()} • Joined {formatShortDate(item.joinedAt)}
          </Text>
        </View>
        <Text style={[styles.statusTag, item.status === 'claimed' && { color: COLORS.primary }]}>
          {item.status === 'claimed' ? `+${item.challenge?.rewardPoints} pts` : item.status}
        </Text>
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Eco Challenges"
        subtitle="Complete verified goals & claim eco-points"
      />

      <View style={styles.tabsRow}>
        {TABS.map((t) => {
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

      {loading && !data ? (
        <Loader message="Loading challenges..." />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={data || []}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={refresh}
          renderItem={tab === 'history' ? renderHistoryItem : renderActiveChallenge}
          ListEmptyComponent={
            <EmptyState
              icon="trophy-outline"
              title={tab === 'history' ? 'No challenge history yet' : 'No challenges available'}
              subtitle="Join a daily or weekly challenge and log activities to track your progress."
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
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: '#FFF' },
  list: { padding: SPACING.md, paddingBottom: 32, flexGrow: 1 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  desc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2, lineHeight: 17 },
  rewardPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  rewardText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  statusTag: { fontSize: 12, fontWeight: '800', color: COLORS.textMuted },
});
