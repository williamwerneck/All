import { normalizeFolder } from '../domain/folder';

// Folders store item IDs, so one item can be referenced by multiple folders.
export function addItemToFolder(folders, folderId, itemId) {
  return folders.map(folder => folder.id !== folderId ? folder : {
    ...folder,
    itemIds: [...new Set([...(folder.itemIds || []), itemId])],
  });
}

export function removeItemFromFolder(folders, folderId, itemId) {
  return folders.map(folder => folder.id !== folderId ? folder : {
    ...folder,
    itemIds: (folder.itemIds || []).filter(id => id !== itemId),
  });
}

export function getFolderItems(folder, items) {
  const ids = new Set(folder?.itemIds || []);
  return items.filter(item => ids.has(item.id));
}

export function addFolder(folders, folder) {
  return [...folders, normalizeFolder(folder)];
}

export function removeItemFromAllFolders(folders, itemId) {
  return folders.map(folder => ({
    ...folder,
    itemIds: (folder.itemIds || []).filter(id => id !== itemId),
  }));
}
