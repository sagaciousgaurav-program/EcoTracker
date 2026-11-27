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
import { formatKg } from '../utils/format';

export default function CarbonCalculatorScreen({ navigation }) {
  const { showToast } = useToast();
  const [factors, setFactors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('transport');
  const [selectedFactor, setSelectedFactor] = useState(null);
  const [quantity, setQuantity] = useState('5');
  const [result, setResult] = useState(null);
  const [calculating, setCalculating] = useState(false);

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

  useEffect(() => {
    if (categoryFactors.length > 0) {
      setSelectedFactor(categoryFactors[0]);
      setResult(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, factors.length]);

  const handleCalculate = async () => {
    const qty = parseFloat(quantity);
    if (!selectedFactor || Number.isNaN(qty) || qty <= 0) {
      showToast('Enter a valid positive quantity', 'error');
      return;
    }
    try {
      setCalculating(true);
      const res = await api.carbon.calculate({
        category,
        activityType: selectedFactor.activityType,
        quantity: qty,
      });
      setResult(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCalculating(false);
    }
  };

  if (loading) return <Loader message="Loading emission factors..." />;
  if (error) return <ErrorState message={error} onRetry={loadFactors} />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Carbon Calculator"
        subtitle="Estimate CO₂e with documented emission factors"
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>1. Choose Category</Text>
        <CategoryChips selected={category} onSelect={setCategory} />

        <Text style={[styles.label, { marginTop: SPACING.md }]}>2. Choose Activity Type</Text>
        <View style={styles.typesGrid}>
          {categoryFactors.map((f) => {
            const active = selectedFactor?.key === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => {
                  setSelectedFactor(f);
                  setResult(null);
                }}
                style={[styles.typeCard, active && styles.typeCardActive]}
              >
                <Text style={[styles.typeLabel, active && styles.typeLabelActive]}>{f.label}</Text>
                <Text style={[styles.typeRate, active && styles.typeLabelActive]}>
                  {f.factor} kg / {f.unit}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {selectedFactor && (
          <Card style={{ marginTop: SPACING.md }}>
            <Input
              label={`3. Enter Quantity (${selectedFactor.unit})`}
              icon="counter"
              keyboardType="decimal-pad"
              value={quantity}
              onChangeText={setQuantity}
              placeholder={`Max ${selectedFactor.maxPerEntry} ${selectedFactor.unit}`}
            />
            <Button
              title="Calculate Emissions"
              icon="calculator"
              onPress={handleCalculate}
              loading={calculating}
            />
          </Card>
        )}

        {result && (
          <Card style={styles.resultCard}>
            <Text style={styles.resultTag}>
              {result.scope === 'direct' ? 'DIRECT EMISSIONS' : 'LIFECYCLE ESTIMATE'}
            </Text>
            <Text style={styles.resultNumber}>{formatKg(result.co2Emission, 3)}</Text>
            <Text style={styles.resultFormula}>
              {result.quantity} {result.unit} × {result.emissionFactor} kg CO₂e/{result.unit}
            </Text>

            {result.avoidedCo2 > 0 && result.baseline && (
              <View style={styles.baselineBox}>
                <MaterialCommunityIcons name="leaf" size={18} color={COLORS.primary} />
                <Text style={styles.baselineText}>
                  Estimated {formatKg(result.avoidedCo2)} avoided compared with baseline:{' '}
                  {result.baseline.description} ({result.baseline.factor} kg/{result.unit}).
                </Text>
              </View>
            )}

            <View style={styles.metaBox}>
              <Text style={styles.metaHeading}>Methodology & Source ({result.factorVersion})</Text>
              <Text style={styles.metaBody}>{result.source}</Text>
              {result.assumptions ? (
                <Text style={[styles.metaBody, { marginTop: 4 }]}>
                  Assumptions: {result.assumptions}
                </Text>
              ) : null}
            </View>

            <Button
              title="Log This Activity Now"
              icon="plus-circle"
              style={{ marginTop: SPACING.md }}
              onPress={() =>
                navigation.navigate('AddActivity', {
                  preset: {
                    category: result.category,
                    activityType: result.activityType,
                    quantity: String(result.quantity),
                  },
                })
              }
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
  label: { fontSize: 13, fontWeight: '800', color: COLORS.textSecondary, marginBottom: 8 },
  typesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 12,
  },
  typeCardActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  typeLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  typeRate: { fontSize: 12, color: COLORS.textMuted, marginTop: 3 },
  typeLabelActive: { color: '#FFF' },
  resultCard: { backgroundColor: COLORS.surfaceAlt, borderColor: COLORS.secondary },
  resultTag: { fontSize: 11, fontWeight: '800', color: COLORS.primary, letterSpacing: 0.7 },
  resultNumber: { fontSize: 30, fontWeight: '900', color: COLORS.text, marginTop: 4 },
  resultFormula: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  baselineBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginTop: SPACING.md,
    gap: 8,
  },
  baselineText: { flex: 1, fontSize: 12, color: COLORS.primaryDark, lineHeight: 17 },
  metaBox: {
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaHeading: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  metaBody: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2, lineHeight: 16 },
});
