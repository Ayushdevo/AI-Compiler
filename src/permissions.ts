import type { PermissionRow, TemplateData } from './types';

/** Normalize model output without carrying policies over from an earlier template. */
export function compilationPermissions(value: unknown): TemplateData['permissions'] {
  const rows = (candidates: unknown): PermissionRow[] => {
    if (!Array.isArray(candidates)) return [];
    return candidates.flatMap((candidate): PermissionRow[] => {
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return [];
      const row = candidate as Record<string, unknown>;
      if (typeof row.entity !== 'string' || !row.entity.trim()) return [];
      return [{
        entity: row.entity,
        icon: typeof row.icon === 'string' ? row.icon : 'database',
        read: row.read === true,
        write: row.write === true,
        update: row.update === true,
        delete: row.delete === true,
      }];
    });
  };

  // New compilations use an array because the model's JSON schema cannot
  // enumerate arbitrary role names in advance. Keep legacy template objects.
  const entries: [string, unknown][] = Array.isArray(value)
    ? value.flatMap((item): [string, unknown][] =>
        item && typeof item === 'object' && !Array.isArray(item) &&
        typeof item.role === 'string' ? [[item.role, item.grants]] : [])
    : value && typeof value === 'object'
      ? Object.entries(value)
      : [];
  const permissions: Record<string, PermissionRow[]> = Object.create(null);
  for (const [name, grants] of entries) {
    const role = name.trim();
    if (!role) continue;
    permissions[role] = [...(permissions[role] ?? []), ...rows(grants)];
  }
  if (!Object.keys(permissions).length ||
      (!Array.isArray(value) && Object.keys(permissions).every(role => ['admin', 'member', 'guest'].includes(role)))) {
    return { admin: permissions.admin ?? [], member: permissions.member ?? [], guest: permissions.guest ?? [] };
  }
  return permissions;
}
