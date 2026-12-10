import { canCreateOrganization, normalizeOrganization } from '../domain/organization';

export function getOrganizationItems(items, organizationId) {
  return items.filter(item => (item.organizationId || 'org-personal') === organizationId);
}

export function addOrganization(organizations, organization, plan = 'basic') {
  if (!canCreateOrganization(organizations, plan)) {
    return { organizations, created: false, reason: 'organization-limit' };
  }
  const normalized = normalizeOrganization(organization);
  return { organizations: [...organizations, normalized], created: true, organization: normalized };
}

export function getOrganizationById(organizations, organizationId) {
  return organizations.find(organization => organization.id === organizationId) || null;
}

export function getOrganizationItems(items, organizationId) {
  return items.filter(item => (item.organizationId || 'org-personal') === organizationId);
}

export function getOrganizationById(organizations, organizationId) {
  return organizations.find(organization => organization.id === organizationId) || null;
}
