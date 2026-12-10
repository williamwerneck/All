// Folder references organize items without duplicating item records.
export function createFolder({ name, organizationId, parentId = null } = {}) {
  return {
    id: 'folder-' + String(Date.now()) + '-' + Math.random().toString(36).slice(2, 7),
    name: String(name || '').trim(),
    organizationId: organizationId || 'org-personal',
    parentId,
    itemIds: [],
    createdAt: new Date().toISOString(),
  };
}

export function normalizeFolder(folder) {
  return {
    id: folder?.id || 'folder-' + String(Date.now()),
    name: String(folder?.name || 'Nova pasta'),
    organizationId: folder?.organizationId || 'org-personal',
    parentId: folder?.parentId || null,
    itemIds: Array.isArray(folder?.itemIds) ? [...new Set(folder.itemIds)] : [],
    createdAt: folder?.createdAt || null,
  };
}

export function getChildFolders(folders, parentId = null, organizationId) {
  return folders.filter(folder =>
    folder.parentId === parentId &&
    (!organizationId || folder.organizationId === organizationId)
  );
}
