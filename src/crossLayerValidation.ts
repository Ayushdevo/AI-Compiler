import { parseEndpoint, validateIntermediateRepresentation, type ApplicationIR, type ValidationResult } from './irValidation.ts';

export interface GeneratedArtifacts {
  uiCode: string;
  apiCode: string;
  dbCode: string;
  authYaml: string;
  permissions: unknown;
}

/**
 * Cross-layer validation.
 *
 * This does not claim to compile FastAPI/PostgreSQL/TypeScript.
 * It checks that the compiler produced all expected artifacts
 * and that the central IR is structurally valid.
 */
export function validateCrossLayerOutput(
  pipelineIR: unknown,
  artifacts: GeneratedArtifacts
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const irValidation = validateIntermediateRepresentation(
    pipelineIR
  );

  errors.push(...irValidation.errors);
  warnings.push(...irValidation.warnings);

  if (!artifacts || typeof artifacts !== 'object' || Array.isArray(artifacts)) {
    errors.push('Generated artifacts must be an object');
    return { valid: false, errors, warnings };
  }

  for (const [key, label] of [
    ['uiCode', 'UI'], ['apiCode', 'API'], ['dbCode', 'Database'], ['authYaml', 'Auth policy'],
  ] as const) {
    if (typeof artifacts[key] !== 'string') {
      errors.push(`${label} artifact must be text`);
    } else if (!artifacts[key].trim()) {
      errors.push(`${label} artifact is empty`);
    }
  }
  // Do not run text-only static checks on malformed generated values.
  if (errors.length > irValidation.errors.length) return { valid: false, errors, warnings };

  /**
   * Basic artifact sanity checks.
   */
  if (
    artifacts.apiCode &&
    !artifacts.apiCode.includes('FastAPI')
  ) {
    warnings.push('API artifact does not appear to contain FastAPI');
  }

  if (
    artifacts.dbCode &&
    !/CREATE\s+TABLE/i.test(artifacts.dbCode)
  ) {
    warnings.push('Database artifact contains no CREATE TABLE statement');
  }

  if (
    artifacts.uiCode &&
    !/(React|export\s+default|function)/i.test(artifacts.uiCode)
  ) {
    warnings.push(
      'UI artifact does not appear to contain a React component'
    );
  }

  if (irValidation.valid) {
    const ir = pipelineIR as Required<ApplicationIR>;
    const artifactText = [
      artifacts.uiCode,
      artifacts.apiCode,
      artifacts.dbCode,
      artifacts.authYaml,
      JSON.stringify(artifacts.permissions ?? {}),
    ].join('\n').toLowerCase();

    for (const entity of ir.entities) {
      // A structural type label such as "entity" is not an entity name.
      const entityNames = [entity.id, ...(!entity.type || /^(entity|model|table|object|record)$/i.test(entity.type.trim()) ? [] : [entity.type])].filter(Boolean);
      if (entityNames.length === 0) continue;

      const dbTableNames = artifacts.dbCode.matchAll(
        /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`]?([a-zA-Z0-9_]+)/gi
      );
      const hasDatabaseTable = Array.from(dbTableNames).some((match) =>
        entityNames.some((entityName) => containsIdentifier(match[1], entityName))
      );
      if (!hasDatabaseTable) {
        errors.push(`Database table missing for entity ${entity.id}`);
      }

      const apiModelNames = artifacts.apiCode.matchAll(
        /class\s+([a-zA-Z0-9_]+)\s*(?:\(|:)/gi
      );
      const hasApiModel = Array.from(apiModelNames).some((match) =>
        entityNames.some((entityName) => containsIdentifier(match[1], entityName))
      );
      if (!hasApiModel) {
        errors.push(`API model missing for entity ${entity.id}`);
      }

      for (const field of entity.fields || []) {
        const fieldName = sourceIdentifier(field);
        if (fieldName && !containsIdentifier(artifactText, fieldName)) {
          errors.push(`Field ${fieldName} from entity ${entity.id} is absent from emitted artifacts`);
        }
      }
    }

    for (const endpoint of ir.endpoints) {
      if (!hasLiteralRoute(artifacts.apiCode, endpoint)) {
        errors.push(`API route missing for endpoint ${endpoint}`);
      }
    }

    const permissionRoles = new Set<string>();
    const declaredRoles = new Set(ir.roles.map(role => role.trim()));
    const declaredEntities = new Set(ir.entities.map(entity => entity.id!.trim()));
    const inspectGrants = (roleValue: unknown, grants: unknown) => {
      if (typeof roleValue !== 'string' || !roleValue.trim() || !Array.isArray(grants)) {
        errors.push('Invalid permission role or grants array');
        return;
      }
      const role = roleValue.trim();
      if (permissionRoles.has(role)) errors.push(`Duplicate permission role ${role}`);
      permissionRoles.add(role);
      if (!declaredRoles.has(role)) errors.push(`Permission configuration references undeclared role ${role}`);
      const granted = new Set<string>();
      for (const row of grants) {
        if (!row || typeof row !== 'object' || Array.isArray(row) ||
            typeof row.entity !== 'string' || !row.entity.trim()) {
          errors.push(`Invalid grant row for role ${role}`);
          continue;
        }
        const entity = row.entity.trim();
        if (!declaredEntities.has(entity)) errors.push(`Grant for role ${role} references undeclared entity ${entity}`);
        if (granted.has(entity)) errors.push(`Duplicate grant for role ${role}, entity ${entity}`);
        granted.add(entity);
        if (['read', 'write', 'update', 'delete'].some(permission => typeof row[permission] !== 'boolean')) {
          errors.push(`Grant for role ${role}, entity ${entity} must declare boolean CRUD permissions`);
        }
      }
    };
    if (Array.isArray(artifacts.permissions)) {
      for (const entry of artifacts.permissions) {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          errors.push('Invalid permission role entry');
          continue;
        }
        inspectGrants(entry.role, entry.grants);
      }
    } else if (artifacts.permissions && typeof artifacts.permissions === 'object') {
      for (const [role, grants] of Object.entries(artifacts.permissions)) inspectGrants(role, grants);
    } else if (artifacts.permissions != null) {
      errors.push('Permission configuration must be an array or object');
    }
    for (const role of ir.roles) {
      if (!permissionRoles.has(role.trim())) {
        errors.push(`Permission configuration missing declared role ${role}`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sourceIdentifier(value: unknown): string {
  return String(value ?? '')
    .trim()
    .split(/[:\s]/, 1)[0]
    .replace(/[^a-zA-Z0-9_]/g, '');
}

function identifierVariants(value: unknown): string[] {
  const identifier = sourceIdentifier(value);
  if (!identifier) return [];

  const snake = identifier
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase();
  const canonical = snake
    .replace(/^(entity|role|model|table)_/, '')
    .replace(/_0x[0-9a-f]+$/i, '');
  const candidates = [snake, canonical];

  return Array.from(new Set(candidates.flatMap((candidate) => {
    const compact = candidate.replace(/_/g, '');
    const singular = candidate.endsWith('s') ? candidate.slice(0, -1) : candidate;
    const plural = singular.endsWith('s') ? singular : `${singular}s`;
    return [identifier.toLowerCase(), candidate, compact, singular, plural];
  }))).filter(Boolean);
}

function containsIdentifier(source: string, value: unknown): boolean {
  const lowerSource = source.toLowerCase();
  return identifierVariants(value).some((variant) =>
    new RegExp(`\\b${escapeRegExp(variant)}\\b`, 'i').test(lowerSource)
  );
}

// A static literal-decorator check, not a FastAPI parser. Match entire paths
// and the declared HTTP verb rather than a prefix in another route.
function hasLiteralRoute(source: string, endpoint: string): boolean {
  const declared = parseEndpoint(endpoint);
  if (!declared) return false;
  const { method, path } = declared;
  const decorators = source.matchAll(/^[ \t]*@(?:[A-Za-z_]\w*\.)+(get|post|put|patch|delete|head|options|trace)\s*\(\s*(['"])(\/[^'"\r\n]*)\2\s*(?=[,)])/gim);
  return Array.from(decorators).some(match => match[3] === path && (!method || match[1].toUpperCase() === method.toUpperCase()));
}
