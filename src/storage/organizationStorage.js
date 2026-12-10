import AsyncStorage from '@react-native-async-storage/async-storage';
import { createDefaultOrganizations, normalizeOrganization } from '../domain/organization';

const ORGANIZATIONS_STORAGE_KEY = '@all/organizations/v1';

export async function loadOrganizations() {
  const raw = await AsyncStorage.getItem(ORGANIZATIONS_STORAGE_KEY);
  if (!raw) return createDefaultOrganizations();
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length === 0) return createDefaultOrganizations();
  return parsed.map(normalizeOrganization);
}

export async function saveOrganizations(organizations) {
  const normalized = organizations.map(normalizeOrganization);
  return AsyncStorage.setItem(ORGANIZATIONS_STORAGE_KEY, JSON.stringify(normalized));
}

const ACTIVE_ORGANIZATION_KEY = '@all/active-organization/v1';

export async function loadActiveOrganizationId() {
  return AsyncStorage.getItem(ACTIVE_ORGANIZATION_KEY);
}

export async function saveActiveOrganizationId(organizationId) {
  if (!organizationId) return AsyncStorage.removeItem(ACTIVE_ORGANIZATION_KEY);
  return AsyncStorage.setItem(ACTIVE_ORGANIZATION_KEY, organizationId);
}
