import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/config';

export async function saveToken(token) {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token);
  } else {
    await SecureStore.setItemAsync(STORAGE_KEYS.TOKEN, token);
  }
}

export async function getToken() {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
  }
  return SecureStore.getItemAsync(STORAGE_KEYS.TOKEN);
}

export async function clearToken() {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(STORAGE_KEYS.TOKEN);
  } else {
    await SecureStore.deleteItemAsync(STORAGE_KEYS.TOKEN);
  }
}

export async function getOnboarded() {
  const val = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDED);
  return val === 'true';
}

export async function setOnboarded() {
  await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
}
