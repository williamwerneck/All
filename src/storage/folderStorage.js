import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeFolder } from '../domain/folder';

const FOLDERS_STORAGE_KEY = '@all/folders/v1';

export async function loadFolders() {
  const raw = await AsyncStorage.getItem(FOLDERS_STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed.map(normalizeFolder) : [];
}

export async function saveFolders(folders) {
  const normalized = folders.map(normalizeFolder);
  return AsyncStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(normalized));
}
