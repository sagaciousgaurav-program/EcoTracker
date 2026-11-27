import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import {
  Card,
  Button,
  Input,
  CategoryChips,
  ScreenHeader,
  Loader,
  ErrorState,
} from '../components/common';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatKg } from '../utils/format';

export default function AddActivityScreen({ navigation, route }) {
  const editing = route.params?.activity || null;
  const preset = route.params?.preset || null;
  const { showToast, showCelebration } = useToast();
  const { refreshUser } = useAuth();

  const [factors, setFactors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState(editing?.category || preset?.category || 'transport');
  const [activityType, setActivityType] = useState(
    editing?.activityType || preset?.activityType || 'walking'
  );
  const [quantity, setQuantity] = useState(
    editing ? String(editing.quantity) : preset?.quantity || '1'
  );
  const [note, setNote] = useState(editing?.note || '');
  const [submitting, setSubmitting] = useState(false);

  const loadFactors = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.carbon.factors();
      setFactors(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFactors();
  }, []);

  const categoryFactors = factors.filter((f) => f.category === category);
  const currentFactor =
    categoryFactors.find((f) => f.activityType === activityType) || categoryFactors[0];

  useEffect(() => {
    if (categoryFactors.length && !categoryFactors.some((f) => f.activityType === activityType)) {
      setActivityType(categoryFactors[0].activityType);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, factors.length]);

  const numericQty = parseFloat(quantity) || 0;
  const previewCo2 = currentFactor ? numericQty * currentFactor.factor : 0;

  const handleSubmit = async () => {
    if (!currentFactor || numericQty <= 0) {
      showToast('Please enter a positive quantity', 'error');
      return;
    }
    try {
      setSubmitting(true);
      if (editing) {
        await api.activities.update(editing._id, {
          category,
          activityType: currentFactor.activityType,
          quantity: numericQty,
          note: note.trim(),
        });
        showToast('Activity updated');
      } else {
        const res = await api.activities.create({
          category,
          activityType: currentFactor.activityType,
          quantity: numericQty,
          note: note.trim(),
        });
        const { reward, newAchievements } = res.data;
        if (reward?.levelUp || (newAchievements && newAchievements.length > 0)) {
          showCelebration({
            levelUp: reward?.levelUp,
            levelName: reward?.levelName,
            points: reward?.points || 0,
            newAchievements,
          });
        } else if (reward?.points > 0) {
          showToast(`Activity logged! +${reward.points} Eco-Points`, 'points');
        } else {
          showToast('Activity logged successfully');
        }
      }
      await refreshUser();
      navigation.goBack();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader message="Preparing activity form..." />;
  if (error) return <ErrorState message={error} onRetry={loadFactors} />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={editing ? 'Edit Activity' : 'Log Activity'}
        subtitle="Record your daily action & track CO₂e"
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionLabel}>Category</Text>
        <CategoryChips selected={category} onSelect={setCategory} />

        <Text style={[styles.sectionLabel, { marginTop: SPACING.md }]}>Activity Type</Text>
        <View style={styles.grid}>
          {categoryFactors.map((f) => {
            const active = currentFactor?.activityType === f.activityType;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setActivityType(f.activityType)}
                style={[styles.optionCard, active && styles.optionCardActive]}
              >
                <View style={styles.optionHeader}>
                  <Text style={[styles.optionTitle, active && styles.optionTextActive]}>
                    {f.label}
                  </Text>
                  {f.isLowCarbon && (
                    <MaterialCommunityIcons
                      name="leaf"
                      size={16}
                      color={active ? COLORS.secondary : COLORS.accent}
                    />
                  )}
                </View>
                <Text style={[styles.optionSub, active && styles.optionTextActive]}>
                  {f.factor} kg CO₂e / {f.unit}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {currentFactor && (
          <Card style={{ marginTop: SPACING.md }}>
            <Input
              label={`Quantity (${currentFactor.unit})`}
              icon="scale-balance"
              keyboardType="decimal-pad"
              value={quantity}
              onChangeText={setQuantity}
              placeholder={`e.g. 2 (max ${currentFactor.maxPerEntry} ${currentFactor.unit})`}
            />
            <Input
              label="Optional Note"
              icon="note-text-outline"
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Morning commute to college"
            />

            <View style={styles.previewBox}>
              <View>
                <Text style={styles.previewLabel}>Estimated Footprint</Text>
                <Text style={styles.previewScope}>
                  {currentFactor.scope === 'direct' ? 'Direct emissions' : 'Lifecycle estimate'}
                </Text>
              </View>
              <Text style={styles.previewVal}>{formatKg(previewCo2, 3)}</Text>
            </View>

            <Button
              title={editing ? 'Save Changes' : 'Save Activity'}
              icon="check"
              onPress={handleSubmit}
              loading={submitting}
              style={{ marginTop: SPACING.md }}
            />
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.md, paddingBottom: 36 },
  sectionLabel: { fontSize: 13, fontWeight: '800', color: COLORS.textSecondary, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  optionCardActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  optionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  optionSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  optionTextActive: { color: '#FFF' },
  previewBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    padding: 14,
    borderRadius: RADIUS.sm,
  },
  previewLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  previewScope: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  previewVal: { fontSize: 18, fontWeight: '900', color: COLORS.primary },
});
