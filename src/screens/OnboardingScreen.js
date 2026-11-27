import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Button } from '../components/common';
import { useAuth } from '../context/AuthContext';

const SLIDES = [
  {
    icon: 'earth',
    title: 'Track Your Daily Footprint',
    description:
      'Log transportation, electricity, food, and lifestyle choices with transparent, scientifically sourced emission factors.',
  },
  {
    icon: 'trophy-award',
    title: 'Earn Eco-Points & Level Up',
    description:
      'Complete daily and weekly environmental challenges, unlock achievement badges, and grow from a Seedling to a Planet Hero.',
  },
  {
    icon: 'chart-bar',
    title: 'See Your Real Impact',
    description:
      'Visualize daily, weekly, and monthly CO₂e trends, compare category breakdowns, and climb the community leaderboard.',
  },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const { completeOnboarding } = useAuth();
  const current = SLIDES[step];

  const handleNext = () => {
    if (step < SLIDES.length - 1) {
      setStep(step + 1);
    } else {
      completeOnboarding();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topRow}>
        <TouchableOpacity onPress={completeOnboarding}>
          <Text style={styles.skip}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.center}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name={current.icon} size={74} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.desc}>{current.description}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, idx) => (
            <View key={idx} style={[styles.dot, idx === step && styles.dotActive]} />
          ))}
        </View>
        <Button
          title={step === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          onPress={handleNext}
          icon="arrow-right"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: SPACING.lg },
  topRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  skip: { fontSize: 15, fontWeight: '700', color: COLORS.textSecondary, padding: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING.md },
  iconCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginBottom: SPACING.md },
  desc: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 23 },
  footer: { paddingBottom: SPACING.md },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: SPACING.lg, gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.border },
  dotActive: { width: 26, backgroundColor: COLORS.primary },
});
