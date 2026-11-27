import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Modal, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [celebration, setCelebration] = useState(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, type });
    Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    timerRef.current = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => setToast(null));
    }, 3200);
  }, [opacity]);

  const showCelebration = useCallback(({ levelUp, levelName, points, newAchievements }) => {
    if (levelUp || (newAchievements && newAchievements.length > 0)) {
      setCelebration({ levelUp, levelName, points, newAchievements: newAchievements || [] });
    } else if (points > 0) {
      showToast(`+${points} Eco-Points earned!`, 'points');
    }
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, showCelebration }}>
      {children}
      {toast && (
        <Animated.View
          style={[
            styles.toast,
            toast.type === 'error' && styles.toastError,
            toast.type === 'points' && styles.toastPoints,
            { opacity },
          ]}
        >
          <MaterialCommunityIcons
            name={toast.type === 'error' ? 'alert-circle' : toast.type === 'points' ? 'star-circle' : 'check-circle'}
            size={20}
            color="#FFF"
          />
          <Text style={styles.toastText}>{toast.message}</Text>
        </Animated.View>
      )}

      <Modal visible={Boolean(celebration)} transparent animationType="fade" onRequestClose={() => setCelebration(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <MaterialCommunityIcons
                name={celebration?.levelUp ? 'crown' : 'trophy-award'}
                size={46}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.modalTitle}>
              {celebration?.levelUp ? `Level Up! ${celebration.levelName}` : 'Achievement Unlocked!'}
            </Text>
            {celebration?.points > 0 && (
              <Text style={styles.modalSubtitle}>+{celebration.points} Eco-Points earned</Text>
            )}
            {celebration?.newAchievements?.map((ach) => (
              <View key={ach.key} style={styles.achRow}>
                <MaterialCommunityIcons name="medal" size={22} color={COLORS.accent} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.achTitle}>{ach.title}</Text>
                  <Text style={styles.achDesc}>{ach.description}</Text>
                </View>
              </View>
            ))}
            <TouchableOpacity style={styles.modalBtn} onPress={() => setCelebration(null)}>
              <Text style={styles.modalBtnText}>Awesome!</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 90,
    left: SPACING.lg,
    right: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  toastError: { backgroundColor: COLORS.danger },
  toastPoints: { backgroundColor: COLORS.accent },
  toastText: { color: '#FFF', fontWeight: '600', fontSize: 14, marginLeft: 10, flex: 1 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 42, 28, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  modalIconWrap: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  modalSubtitle: { fontSize: 15, fontWeight: '700', color: COLORS.accent, marginTop: 4, marginBottom: SPACING.md },
  achRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    width: '100%',
    marginTop: SPACING.sm,
  },
  achTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  achDesc: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  modalBtn: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: RADIUS.pill,
    width: '100%',
    alignItems: 'center',
  },
  modalBtnText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
});
