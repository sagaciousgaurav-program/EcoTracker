import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import {
  CategoryChips,
  Loader,
  ErrorState,
  EmptyState,
  ScreenHeader,
} from '../components/common';
import { ActivityItem } from '../components/ActivityItem';
import { useFocusData } from '../hooks/useFocusData';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatKg } from '../utils/format';

const DATE_FILTERS = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
];

function getDateParams(filterKey) {
  const todayStr = new Date().toISOString().slice(0, 10);
  if (filterKey === 'today') return { date: todayStr };
  if (filterKey === '7d') {
    const from = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
    return { from, to: todayStr };
  }
  return {};
}

export default function ActivityHistoryScreen({ navigation }) {
  const { showToast } = useToast();
  const { refreshUser } = useAuth();
  const [category, setCategory] = useState(null);
  const [dateFilter, setDateFilter] = useState('all');

  const { data, loading, refreshing, error, reload, refresh } = useFocusData(
    async () => {
      const params = { limit: 50, ...getDateParams(dateFilter) };
      if (category) params.category = category;
      return api.activities.list(params);
    },
    [category, dateFilter]
  );

  const performDelete = async (activity) => {
    try {
      const res = await api.activities.remove(activity._id);
      const rev = res.data?.pointsReversed || 0;
      showToast(rev > 0 ? `Activity deleted (-${rev} pts reversed)` : 'Activity deleted');
      await refreshUser();
      reload();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = (activity) => {
    if (Platform.OS === 'web') {
      performDelete(activity);
      return;
    }
    Alert.alert('Delete Activity', 'Remove this activity log?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => performDelete(activity) },
    ]);
  };

  const items = data?.data || [];
  const meta = data?.meta || { total: 0, totalCo2: 0 };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Activity History"
        subtitle={`${meta.total} entries • ${formatKg(meta.totalCo2)}`}
        rightAction={
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('AddActivity')}
          >
            <MaterialCommunityIcons name="plus" size={20} color="#FFF" />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        }
      />

      <View style={styles.filtersWrap}>
        <CategoryChips selected={category} onSelect={setCategory} includeAll />
        <View style={styles.dateRow}>
          {DATE_FILTERS.map((df) => {
            const active = dateFilter === df.key;
            return (
              <TouchableOpacity
                key={df.key}
                onPress={() => setDateFilter(df.key)}
                style={[styles.dateChip, active && styles.dateChipActive]}
              >
                <Text style={[styles.dateChipText, active && styles.dateChipTextActive]}>
                  {df.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {loading && !data ? (
        <Loader message="Loading activities..." />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={refresh}
          renderItem={({ item }) => (
            <ActivityItem
              activity={item}
              onEdit={(act) => navigation.navigate('AddActivity', { activity: act })}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="clipboard-text-outline"
              title="No matching activities"
              subtitle="Log a transportation, electricity, food, or lifestyle activity to see it here."
              actionLabel="Log Activity"
              onAction={() => navigation.navigate('AddActivity')}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    gap: 4,
  },
  addBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  filtersWrap: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.sm },
  dateRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  dateChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateChipActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  dateChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  dateChipTextActive: { color: COLORS.primary, fontWeight: '800' },
  list: { padding: SPACING.md, paddingBottom: 32, flexGrow: 1 },
});
