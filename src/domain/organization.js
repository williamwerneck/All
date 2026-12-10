// Organization domain model. Personal and commercial spaces are independent.
export const ORGANIZATION_TYPES = Object.freeze({
  PERSONAL: 'personal',
  COMMERCIAL: 'commercial',
});

export function createDefaultOrganizations(ownerId = 'local-owner') {
  return [
    {
      id: 'org-personal',
      ownerId,
      name: 'Pessoal / Familiar',
      type: ORGANIZATION_TYPES.PERSONAL,
      role: 'owner',
      memberIds: [ownerId],
      createdAt: null,
    },
    {
      id: 'org-commercial',
      ownerId,
      name: 'Comercial',
      type: ORGANIZATION_TYPES.COMMERCIAL,
      role: 'owner',
      memberIds: [ownerId],
      createdAt: null,
    },
  ];
}

export function normalizeOrganization(organization) {
  return {
    id: organization?.id || 'org-' + String(Date.now()),
    ownerId: organization?.ownerId || 'local-owner',
    name: String(organization?.name || 'Nova organização'),
    type: organization?.type || ORGANIZATION_TYPES.PERSONAL,
    role: organization?.role || 'owner',
    memberIds: Array.isArray(organization?.memberIds) ? organization.memberIds : [],
    createdAt: organization?.createdAt || null,
  };
}

export function canCreateOrganization(organizations, plan = 'basic') {
  const limit = plan === 'upgrade' ? 7 : 2;
  return organizations.length < limit;
}
