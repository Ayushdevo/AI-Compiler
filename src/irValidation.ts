/** Deterministic structural validation before emitted artifacts are trusted. */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ApplicationIR {
  architectureVersion?: string;
  complexityClassification?: string;
  entities?: Array<{ id?: string; type?: string; fields?: string[] }>;
  endpoints?: string[];
  roles?: string[];
  securityLevel?: string;
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

export function parseEndpoint(value: string): { method?: string; path: string } | null {
  const match = value.trim().match(/^(?:(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE)\s+)?(\/[^\s?#\u0000-\u001f\u007f-\u009f]*)$/i);
  if (!match) return null;
  return { method: match[1]?.toUpperCase(), path: match[2] };
}

export function validateIntermediateRepresentation(value: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { valid: false, errors: ['Intermediate representation is not an object'], warnings };
  }

  const ir = value as ApplicationIR;
  if (!isText(ir.architectureVersion)) errors.push('Missing or invalid architectureVersion');

  if (!Array.isArray(ir.entities)) {
    errors.push('entities must be an array');
  } else {
    if (ir.entities.length === 0) warnings.push('No entities were generated');
    const entityIds = new Set<string>();
    Array.from(ir.entities).forEach((entity, index) => {
      if (!entity || typeof entity !== 'object' || Array.isArray(entity)) {
        errors.push(`Entity ${index} is invalid`);
        return;
      }
      const label = isText(entity.id) ? entity.id : index;
      if (!isText(entity.id)) errors.push(`Entity ${index} is missing a valid id`);
      else {
        const id = entity.id.trim();
        if (entityIds.has(id)) errors.push(`Duplicate entity id: ${id}`);
        entityIds.add(id);
      }
      if (!isText(entity.type)) errors.push(`Entity ${index} is missing a valid type`);
      if (!Array.isArray(entity.fields)) {
        errors.push(`Entity ${label} fields must be an array`);
      } else {
        if (entity.fields.length === 0) warnings.push(`Entity ${label} has no fields`);
        const fieldNames = new Set<string>();
        Array.from(entity.fields).forEach((field, fieldIndex) => {
          if (!isText(field)) errors.push(`Entity ${label} field ${fieldIndex} must be nonempty text`);
          else {
            // IR fields may include a type annotation ("id: integer").
            const name = field.trim().split(/[:\s]/, 1)[0];
            if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
              errors.push(`Entity ${label} field ${fieldIndex} has an invalid identifier`);
              return;
            }
            if (fieldNames.has(name)) errors.push(`Entity ${label} has duplicate field: ${name}`);
            fieldNames.add(name);
          }
        });
      }
    });
  }

  for (const key of ['endpoints', 'roles'] as const) {
    const entries = ir[key];
    if (!Array.isArray(entries)) {
      errors.push(`${key} must be an array`);
    } else {
      const seen = new Set<string>();
      Array.from(entries).forEach((entry, index) => {
        if (!isText(entry)) errors.push(`${key}[${index}] must be nonempty text`);
        else {
          let name = entry.trim();
          if (key === 'endpoints') {
            const endpoint = parseEndpoint(name);
            if (!endpoint) {
              errors.push(`endpoints[${index}] must be a literal path or HTTP method and path`);
              return;
            }
            name = endpoint.method ? `${endpoint.method} ${endpoint.path}` : endpoint.path;
          }
          if (seen.has(name)) errors.push(`Duplicate ${key} entry: ${name}`);
          seen.add(name);
        }
      });
    }
  }
  if (!isText(ir.securityLevel)) warnings.push('No security level was specified');
  return { valid: errors.length === 0, errors, warnings };
}

