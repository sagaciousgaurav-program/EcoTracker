import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import {
  Card,
  Button,
  ProgressBar,
  ScreenHeader,
  Loader,
  ErrorState,
} from '../components/common';
import { useFocusData } from '../hooks/useFocusData';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatShortDate } from '../utils/format';

export default function ChallengeDetailsScreen({ navigation, route }) {
  const { challengeId } = route.params;
  const { showToast, showCelebration } = useToast();
  const { refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);

  const { data: challenge, loading, error, reload } = useFocusData(
    async () => (await api.challenges.getOne(challengeId)).data,
    [challengeId]
  );

  const handleJoin = async () => {
    try {
      setBusy(true);
      await api.challenges.join(challengeId);
      showToast('Challenge joined! Log activities to complete it.');
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleClaim = async () => {
    try {
      setBusy(true);
      const res = await api.challenges.claim(challengeId);
      const { reward, newAchievements } = res.data;
      if (reward?.levelUp || (newAchievements && newAchievements.length > 0)) {
        showCelebration({
          levelUp: reward.levelUp,
          levelName: reward.levelName,
          points: reward.points,
          newAchievements,
        });
      } else {
        showToast(`+${reward.points} Eco-Points claimed!`, 'points');
      }
      await refreshUser();
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !challenge) return <Loader message="Loading challenge..." />;
  if (error && !challenge) return <ErrorState message={error} onRetry={reload} />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Challenge Details"
        subtitle={`${challenge.type.toUpperCase()} CHALLENGE`}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.hero}>
          <View style={styles.badgeCircle}>
            <MaterialCommunityIcons name="trophy" size={40} color={COLORS.primary} />
          </View>
          <Text style={styles.title}>{challenge.title}</Text>
          <Text style={styles.reward}>+{challenge.rewardPoints} Eco-Points Reward</Text>
          <Text style={styles.desc}>{challenge.description}</Text>

          <View style={styles.datesBox}>
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>Starts</Text>
              <Text style={styles.dateVal}>{formatShortDate(challenge.startDate)}</Text>
            </View>
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>Ends</Text>
              <Text style={styles.dateVal}>{formatShortDate(challenge.endDate)}</Text>
            </View>
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>Status</Text>
              <Text style={styles.dateVal}>{challenge.status.toUpperCase()}</Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Verified Progress</Text>
          <Text style={styles.progressDetail}>{challenge.progressText}</Text>
          <ProgressBar
            progress={challenge.progressRatio}
            color={challenge.status === 'claimed' ? COLORS.primary : COLORS.accent}
            height={10}
          />
          <Text style={styles.note}>
            Progress is automatically calculated on the backend from your logged activities during
            the challenge window.
          </Text>

          {!challenge.joined && challenge.isOpen && (
            <Button
              title="Join Challenge"
              icon="flag-plus"
              onPress={handleJoin}
              loading={busy}
              style={{ marginTop: SPACING.md }}
            />
          )}

          {challenge.joined && challenge.canClaim && (
            <Button
              title={`Claim +${challenge.rewardPoints} Eco-Points`}
              icon="gift"
              onPress={handleClaim}
              loading={busy}
              style={{ marginTop: SPACING.md }}
            />
          )}

          {challenge.joined && !challenge.canClaim && challenge.status !== 'claimed' && (
            <Button
              title="Log an Activity Now"
              variant="outline"
              icon="plus-circle-outline"
              onPress={() => navigation.navigate('AddActivity')}
              style={{ marginTop: SPACING.md }}
            />
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.md, paddingBottom: 32 },
  hero: { alignItems: 'center', padding: SPACING.lg },
  badgeCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  reward: { fontSize: 14, fontWeight: '800', color: COLORS.accent, marginTop: 4 },
  desc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: SPACING.sm,
  },
  datesBox: {
    flexDirection: 'row',
    width: '100%',
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  dateItem: { flex: 1, alignItems: 'center' },
  dateLabel: { fontSize: 11, color: COLORS.textMuted },
  dateVal: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  progressDetail: { fontSize: 14, fontWeight: '600', color: COLORS.primary, marginVertical: 8 },
  note: { fontSize: 12, color: COLORS.textMuted, marginTop: SPACING.sm, lineHeight: 17 },
});
