import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Button, Input, Card } from '../components/common';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getActiveApiUrl, setCustomApiUrl } from '../services/api';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(getActiveApiUrl());

  useEffect(() => {
    setServerUrl(getActiveApiUrl());
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      showToast('Please enter both email and password', 'error');
      return;
    }
    try {
      setLoading(true);
      await login(email.trim(), password);
      showToast('Welcome back to EcoTrack!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveServerUrl = async () => {
    const updated = await setCustomApiUrl(serverUrl);
    setServerUrl(updated);
    setShowServerConfig(false);
    showToast(`Server set to ${updated}`);
  };

  const fillDemo = () => {
    setEmail('demo@ecotrack.app');
    setPassword('DemoPass123');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={styles.logoWrap}>
              <MaterialCommunityIcons name="leaf" size={38} color="#FFF" />
            </View>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to track your carbon footprint & eco-points</Text>
          </View>

          <Card style={styles.formCard}>
            <Input
              label="Email Address"
              icon="email-outline"
              placeholder="you@college.edu"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <Input
              label="Password"
              icon="lock-outline"
              placeholder="Enter your password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            <Button title="Sign In" onPress={handleLogin} loading={loading} icon="login" />

            <TouchableOpacity onPress={fillDemo} style={styles.demoChip}>
              <MaterialCommunityIcons name="lightning-bolt" size={16} color={COLORS.primary} />
              <Text style={styles.demoText}>Tap to fill Demo Account (demo@ecotrack.app)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowServerConfig(!showServerConfig)}
              style={styles.serverToggle}
            >
              <MaterialCommunityIcons name="server-network" size={14} color={COLORS.textMuted} />
              <Text style={styles.serverToggleText} numberOfLines={1}>
                API: {serverUrl} (Change)
              </Text>
            </TouchableOpacity>

            {showServerConfig && (
              <View style={styles.serverBox}>
                <Input
                  label="Backend Server URL (Laptop Wi-Fi IP or Cloud URL)"
                  icon="lan-connect"
                  autoCapitalize="none"
                  value={serverUrl}
                  onChangeText={setServerUrl}
                  placeholder="http://192.168.1.5:5000/api"
                />
                <Button
                  title="Save Server URL"
                  variant="outline"
                  onPress={handleSaveServerUrl}
                />
              </View>
            )}
          </Card>

          <View style={styles.bottomRow}>
            <Text style={styles.bottomText}>New to EcoTrack? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.bottomLink}>Create an Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg },
  brand: { alignItems: 'center', marginBottom: SPACING.xl },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },
  formCard: { padding: SPACING.lg },
  demoChip: {
    marginTop: SPACING.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primaryLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  demoText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  serverToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
    gap: 5,
  },
  serverToggleText: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  serverBox: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bottomRow: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.md },
  bottomText: { fontSize: 14, color: COLORS.textSecondary },
  bottomLink: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
});
