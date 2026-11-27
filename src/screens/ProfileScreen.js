import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import {
  Card,
  Avatar,
  Button,
  ProgressBar,
  ScreenHeader,
  Loader,
  ErrorState,
} from '../components/common';
import { useFocusData } from '../hooks/useFocusData';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { formatKg } from '../utils/format';

export default function ProfileScreen({ navigation }) {
  const { logout } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useFocusData(
    async () => (await api.users.getProfile()).data,
    []
  );

  if (loading && !data) return <Loader message="Loading profile..." />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  const { user, levelInfo, stats } = data;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="My Profile"
        subtitle="Account, sustainability stats & achievements"
        rightAction={
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => navigation.navigate('EditProfile', { profile: user })}
          >
            <MaterialCommunityIcons name="account-edit-outline" size={18} color={COLORS.primary} />
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
      >
        <Card style={styles.profileCard}>
          <Avatar avatar={user.avatar} size={76} />
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
          {user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

          <View style={styles.levelBanner}>
            <View style={styles.levelTop}>
              <Text style={styles.levelBadge}>
                Level {levelInfo.level} • {levelInfo.name}
              </Text>
              <Text style={styles.pointsTotal}>{user.totalPoints} Eco-Points</Text>
            </View>
            <ProgressBar progress={levelInfo.progress} color={COLORS.accent} height={8} />
            <Text style={styles.levelSub}>
              {levelInfo.nextLevel
                ? `${levelInfo.pointsToNext} points needed for Level ${levelInfo.nextLevel.level} (${levelInfo.nextLevel.name})`
                : 'Maximum level achieved — Planet Hero!'}
            </Text>
          </View>
        </Card>

        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <MaterialCommunityIcons name="notebook-check-outline" size={24} color={COLORS.primary} />
            <Text style={styles.statValue}>{stats.activityCount}</Text>
            <Text style={styles.statLabel}>Activities Logged</Text>
          </Card>
          <Card style={styles.statCard}>
            <MaterialCommunityIcons name="sprout" size={24} color={COLORS.accent} />
            <Text style={styles.statValue}>{stats.ecoActivityCount}</Text>
            <Text style={styles.statLabel}>Eco Actions</Text>
          </Card>
          <Card style={styles.statCard}>
            <MaterialCommunityIcons name="fire" size={24} color="#D97706" />
            <Text style={styles.statValue}>{stats.currentStreak}d</Text>
            <Text style={styles.statLabel}>Current Streak</Text>
          </Card>
          <Card style={styles.statCard}>
            <MaterialCommunityIcons name="flag-checkered" size={24} color="#0284C7" />
            <Text style={styles.statValue}>{stats.challengesCompleted}</Text>
            <Text style={styles.statLabel}>Challenges Won</Text>
          </Card>
        </View>

        <Card>
          <Text style={styles.sectionTitle}>Lifetime Carbon Summary</Text>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryLabel}>Total Recorded Footprint</Text>
              <Text style={styles.summaryVal}>{formatKg(stats.totalCo2)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.summaryLabel}>Est. Avoided vs Baseline</Text>
              <Text style={[styles.summaryVal, { color: COLORS.primary }]}>
                {formatKg(stats.totalAvoided)}
              </Text>
            </View>
          </View>
          <Text style={styles.goalNote}>
            Daily Carbon Budget Target: {user.dailyGoalKg} kg CO₂e / day
          </Text>
        </Card>

        <Card onPress={() => navigation.navigate('Achievements')}>
          <View style={styles.linkRow}>
            <View style={styles.linkIcon}>
              <MaterialCommunityIcons name="medal-outline" size={22} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkTitle}>Achievements & Points Ledger</Text>
              <Text style={styles.linkSub}>{stats.achievementsUnlocked} badges unlocked</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
          </View>
        </Card>

        <Card onPress={() => navigation.navigate('Analytics')}>
          <View style={styles.linkRow}>
            <View style={styles.linkIcon}>
              <MaterialCommunityIcons name="chart-areaspline" size={22} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkTitle}>Detailed Carbon Analytics</Text>
              <Text style={styles.linkSub}>Daily, weekly, monthly & category charts</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.textMuted} />
          </View>
        </Card>

        <Button
          title="Log Out"
          variant="danger"
          icon="logout"
          onPress={logout}
          style={{ marginTop: SPACING.sm }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.md, paddingBottom: 36 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    gap: 5,
  },
  editBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  profileCard: { alignItems: 'center', padding: SPACING.lg },
  name: { fontSize: 21, fontWeight: '800', color: COLORS.text, marginTop: SPACING.sm },
  email: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  bio: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, textAlign: 'center' },
  levelBanner: {
    width: '100%',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  levelTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  levelBadge: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  pointsTotal: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  levelSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 6 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  statValue: { fontSize: 20, fontWeight: '900', color: COLORS.text, marginTop: 6 },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.sm },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 12, color: COLORS.textMuted },
  summaryVal: { fontSize: 17, fontWeight: '900', color: COLORS.text, marginTop: 2 },
  goalNote: { fontSize: 12, color: COLORS.textSecondary, marginTop: SPACING.sm },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linkIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  linkSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
});
