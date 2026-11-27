import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, AVATAR_MAP, CATEGORY_META } from '../constants/theme';

export function Card({ children, style, onPress }) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper activeOpacity={0.85} onPress={onPress} style={[styles.card, style]}>
      {children}
    </Wrapper>
  );
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon, style }) {
  const isOutline = variant === 'outline';
  const isDanger = variant === 'danger';
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        isOutline && styles.buttonOutline,
        isDanger && styles.buttonDanger,
        (disabled || loading) && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? COLORS.primary : '#FFF'} size="small" />
      ) : (
        <View style={styles.buttonInner}>
          {icon && (
            <MaterialCommunityIcons
              name={icon}
              size={19}
              color={isOutline ? COLORS.primary : '#FFF'}
              style={{ marginRight: 8 }}
            />
          )}
          <Text style={[styles.buttonText, isOutline && styles.buttonTextOutline]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function Input({ label, icon, error, style, ...props }) {
  return (
    <View style={[styles.inputGroup, style]}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <View style={[styles.inputBox, error && styles.inputBoxError]}>
        {icon && <MaterialCommunityIcons name={icon} size={20} color={COLORS.textMuted} style={{ marginRight: 10 }} />}
        <TextInput
          placeholderTextColor={COLORS.textMuted}
          style={styles.textInput}
          {...props}
        />
      </View>
      {error && <Text style={styles.inputError}>{error}</Text>}
    </View>
  );
}

export function Avatar({ avatar = 'leaf', size = 48 }) {
  const meta = AVATAR_MAP[avatar] || AVATAR_MAP.leaf;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: meta.bg,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <MaterialCommunityIcons name={meta.icon} size={Math.round(size * 0.54)} color={meta.color} />
    </View>
  );
}

export function ProgressBar({ progress = 0, color = COLORS.accent, height = 8 }) {
  const pct = Math.max(0, Math.min(1, Number(progress) || 0));
  return (
    <View style={[styles.progressTrack, { height, borderRadius: height / 2 }]}>
      <View
        style={{
          width: `${Math.round(pct * 100)}%`,
          height: '100%',
          backgroundColor: color,
          borderRadius: height / 2,
        }}
      />
    </View>
  );
}

export function ProgressRing({
  size = 110,
  strokeWidth = 10,
  progress = 0,
  color = COLORS.accent,
  label,
  sublabel,
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  const strokeDashoffset = circumference * (1 - clamped);

  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          stroke={COLORS.surfaceAlt}
          fill="none"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
        />
        <Circle
          stroke={color}
          fill="none"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.ringCenter}>
        {label ? <Text style={styles.ringLabel}>{label}</Text> : null}
        {sublabel ? <Text style={styles.ringSublabel}>{sublabel}</Text> : null}
      </View>
    </View>
  );
}

export function CategoryChips({ selected, onSelect, includeAll = false }) {
  const keys = Object.keys(CATEGORY_META);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
      {includeAll && (
        <TouchableOpacity
          onPress={() => onSelect(null)}
          style={[styles.chip, !selected && styles.chipActive]}
        >
          <Text style={[styles.chipText, !selected && styles.chipTextActive]}>All</Text>
        </TouchableOpacity>
      )}
      {keys.map((k) => {
        const m = CATEGORY_META[k];
        const active = selected === k;
        return (
          <TouchableOpacity
            key={k}
            onPress={() => onSelect(k)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <MaterialCommunityIcons
              name={m.icon}
              size={16}
              color={active ? '#FFF' : m.color}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{m.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export function Loader({ message = 'Loading...' }) {
  return (
    <View style={styles.centerBox}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.centerSub}>{message}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <View style={styles.centerBox}>
      <MaterialCommunityIcons name="cloud-alert" size={48} color={COLORS.danger} />
      <Text style={styles.centerTitle}>Something went wrong</Text>
      <Text style={styles.centerSub}>{message}</Text>
      {onRetry && <Button title="Try Again" onPress={onRetry} style={{ marginTop: SPACING.md, paddingHorizontal: 28 }} />}
    </View>
  );
}

export function EmptyState({ icon = 'leaf-off', title = 'Nothing here yet', subtitle, actionLabel, onAction }) {
  return (
    <View style={styles.centerBox}>
      <View style={styles.emptyIcon}>
        <MaterialCommunityIcons name={icon} size={36} color={COLORS.primary} />
      </View>
      <Text style={styles.centerTitle}>{title}</Text>
      {subtitle && <Text style={styles.centerSub}>{subtitle}</Text>}
      {actionLabel && onAction && (
        <Button title={actionLabel} onPress={onAction} style={{ marginTop: SPACING.md, paddingHorizontal: 24 }} />
      )}
    </View>
  );
}

export function ScreenHeader({ title, subtitle, onBack, rightAction }) {
  return (
    <View style={styles.header}>
      {onBack && (
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={COLORS.text} />
        </TouchableOpacity>
      )}
      <View style={{ flex: 1 }}>
        <Text style={styles.headerTitle}>{title}</Text>
        {subtitle ? <Text style={styles.headerSub}>{subtitle}</Text> : null}
      </View>
      {rightAction}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F2918',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  buttonDanger: { backgroundColor: COLORS.danger },
  buttonDisabled: { opacity: 0.55 },
  buttonInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  buttonTextOutline: { color: COLORS.primary },
  inputGroup: { marginBottom: SPACING.md },
  inputLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 6 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    height: 48,
  },
  inputBoxError: { borderColor: COLORS.danger },
  textInput: { flex: 1, fontSize: 15, color: COLORS.text },
  inputError: { color: COLORS.danger, fontSize: 12, marginTop: 4 },
  progressTrack: { width: '100%', backgroundColor: COLORS.surfaceAlt, overflow: 'hidden' },
  ringCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ringLabel: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  ringSublabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },
  chipsRow: { paddingVertical: 4, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: '#FFF' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  centerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text, marginTop: SPACING.sm, textAlign: 'center' },
  centerSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, textAlign: 'center', lineHeight: 19 },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  headerSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
});
