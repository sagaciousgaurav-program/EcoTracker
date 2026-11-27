import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, AVATAR_MAP } from '../constants/theme';
import { Card, Button, Input, ScreenHeader } from '../components/common';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function EditProfileScreen({ navigation, route }) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const initial = route.params?.profile || user || {};

  const [name, setName] = useState(initial.name || '');
  const [avatar, setAvatar] = useState(initial.avatar || 'leaf');
  const [bio, setBio] = useState(initial.bio || '');
  const [dailyGoalKg, setDailyGoalKg] = useState(String(initial.dailyGoalKg || 5));
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const handleSaveProfile = async () => {
    const goal = parseFloat(dailyGoalKg);
    if (!name.trim() || name.trim().length < 2) {
      showToast('Name must be at least 2 characters', 'error');
      return;
    }
    if (Number.isNaN(goal) || goal < 1 || goal > 100) {
      showToast('Daily goal must be between 1 and 100 kg CO₂e', 'error');
      return;
    }
    try {
      setSaving(true);
      await api.users.updateProfile({
        name: name.trim(),
        avatar,
        bio: bio.trim(),
        dailyGoalKg: goal,
      });
      await refreshUser();
      showToast('Profile updated');
      navigation.goBack();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Fill in all password fields', 'error');
      return;
    }
    try {
      setChangingPw(true);
      await api.users.changePassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Edit Profile"
        subtitle="Customize your avatar, bio & daily carbon target"
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={styles.sectionTitle}>Choose Eco Avatar</Text>
          <View style={styles.avatarGrid}>
            {Object.entries(AVATAR_MAP).map(([key, meta]) => {
              const selected = avatar === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => setAvatar(key)}
                  style={[
                    styles.avatarOption,
                    { backgroundColor: meta.bg },
                    selected && styles.avatarSelected,
                  ]}
                >
                  <MaterialCommunityIcons name={meta.icon} size={26} color={meta.color} />
                  <Text style={styles.avatarLabel}>{meta.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Input label="Full Name" icon="account-outline" value={name} onChangeText={setName} />
          <Input
            label="Short Bio"
            icon="text-short"
            placeholder="e.g. CS student aiming for net-zero commute"
            value={bio}
            onChangeText={setBio}
          />
          <Input
            label="Daily Carbon Target (kg CO₂e / day)"
            icon="target"
            keyboardType="decimal-pad"
            value={dailyGoalKg}
            onChangeText={setDailyGoalKg}
          />
          <Button
            title="Save Profile"
            icon="content-save-outline"
            onPress={handleSaveProfile}
            loading={saving}
          />
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Change Password</Text>
          <Input
            label="Current Password"
            icon="lock-outline"
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <Input
            label="New Password (8+ chars, letters & numbers)"
            icon="lock-plus-outline"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <Input
            label="Confirm New Password"
            icon="lock-check-outline"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
          <Button
            title="Update Password"
            variant="outline"
            icon="key-outline"
            onPress={handleChangePassword}
            loading={changingPw}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.md, paddingBottom: 36 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.sm },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.md,
  },
  avatarOption: {
    width: '18%',
    aspectRatio: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  avatarSelected: { borderColor: COLORS.primary },
  avatarLabel: { fontSize: 10, fontWeight: '700', color: COLORS.text, marginTop: 2 },
});
