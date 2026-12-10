import AsyncStorage from '@react-native-async-storage/async-storage';

const ITEMS_STORAGE_KEY = '@all/items/v1';

// Isolate persistence so the storage provider can evolve without screen changes.
export async function loadItems() {
  const raw = await AsyncStorage.getItem(ITEMS_STORAGE_KEY);
  if (!raw) return [];

  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export async function saveItems(items) {
  return AsyncStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(items));
}
