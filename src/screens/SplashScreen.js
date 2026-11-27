import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../constants/theme';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logoCircle}>
        <MaterialCommunityIcons name="leaf-circle" size={64} color={COLORS.primary} />
      </View>
      <Text style={styles.title}>EcoTrack</Text>
      <Text style={styles.subtitle}>Gamified Carbon Footprint Tracker</Text>
      <ActivityIndicator size="large" color="#FFF" style={{ marginTop: SPACING.xl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  logoCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  title: { fontSize: 34, fontWeight: '900', color: '#FFF', letterSpacing: 0.5 },
  subtitle: { fontSize: 15, color: COLORS.secondary, marginTop: 6, fontWeight: '600' },
});
