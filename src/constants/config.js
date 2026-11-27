import { Platform } from 'react-native';
import Constants from 'expo-constants';

export const DEFAULT_LAN_API_URL = 'http://172.30.232.178:5000/api';

function resolveApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }
  if (Platform.OS === 'web') {
    return 'http://localhost:5000/api';
  }
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:5000/api`;
  }
  // In a standalone APK (where hostUri is not present), default to the laptop's LAN IP
  if (Platform.OS === 'android') return DEFAULT_LAN_API_URL;
  return 'http://localhost:5000/api';
}

export const API_BASE_URL = resolveApiUrl();
export const STORAGE_KEYS = {
  ONBOARDED: '@ecotrack/onboarded_v1',
  TOKEN: 'ecotrack_jwt_token',
  API_URL: '@ecotrack/custom_api_url_v1',
};
