import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeItem } from '../domain/item';

const ITEMS_STORAGE_KEY = '@all/items/v1';

// Keep the original key and array format so existing installations remain readable.
export async function loadItems() {
  const raw = await AsyncStorage.getItem(ITEMS_STORAGE_KEY);
  if (!raw) return [];

  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed.map(normalizeItem) : [];
}

export async function saveItems(items) {
  const normalized = items.map(normalizeItem);
  return AsyncStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(normalized));
}
