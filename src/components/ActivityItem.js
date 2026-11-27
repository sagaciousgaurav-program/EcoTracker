import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, CATEGORY_META } from '../constants/theme';
import { formatKg, formatTimeAgo, formatActivityLabel } from '../utils/format';

export function ActivityItem({ activity, onEdit, onDelete }) {
  const catMeta = CATEGORY_META[activity.category] || CATEGORY_META.transport;

  return (
    <View style={styles.row}>
      <View style={[styles.iconBox, { backgroundColor: catMeta.bg }]}>
        <MaterialCommunityIcons name={catMeta.icon} size={22} color={catMeta.color} />
      </View>
      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text style={styles.title}>{formatActivityLabel(activity.activityType)}</Text>
          <Text style={[styles.emission, activity.isLowCarbon && styles.emissionLow]}>
            {formatKg(activity.co2Emission)}
          </Text>
        </View>
        <View style={styles.subLine}>
          <Text style={styles.meta}>
            {activity.quantity} {activity.unit} • {formatTimeAgo(activity.occurredAt)}
          </Text>
          {activity.avoidedCo2 > 0 && (
            <Text style={styles.avoided}>Est. -{activity.avoidedCo2.toFixed(2)} kg vs car</Text>
          )}
        </View>
        {activity.note ? <Text style={styles.note}>{activity.note}</Text> : null}
        {(onEdit || onDelete) && (
          <View style={styles.actions}>
            {onEdit && (
              <TouchableOpacity onPress={() => onEdit(activity)} style={styles.actionBtn}>
                <MaterialCommunityIcons name="pencil-outline" size={16} color={COLORS.primary} />
                <Text style={styles.actionText}>Edit</Text>
              </TouchableOpacity>
            )}
            {onDelete && (
              <TouchableOpacity onPress={() => onDelete(activity)} style={styles.actionBtn}>
                <MaterialCommunityIcons name="trash-can-outline" size={16} color={COLORS.danger} />
                <Text style={[styles.actionText, { color: COLORS.danger }]}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  body: { flex: 1 },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  emission: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  emissionLow: { color: COLORS.primary },
  subLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 },
  meta: { fontSize: 12, color: COLORS.textMuted },
  avoided: { fontSize: 11, fontWeight: '600', color: COLORS.accent },
  note: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, fontStyle: 'italic' },
  actions: { flexDirection: 'row', marginTop: 8, gap: 16 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
});
