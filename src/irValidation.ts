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
    ir.entities.forEach((entity, index) => {
      if (!entity || typeof entity !== 'object' || Array.isArray(entity)) {
        errors.push(`Entity ${index} is invalid`);
        return;
      }
      if (!isText(entity.id)) errors.push(`Entity ${index} is missing a valid id`);
      if (!isText(entity.type)) errors.push(`Entity ${index} is missing a valid type`);
      if (!Array.isArray(entity.fields)) {
        errors.push(`Entity ${entity.id || index} fields must be an array`);
      } else {
        if (entity.fields.length === 0) warnings.push(`Entity ${entity.id || index} has no fields`);
        entity.fields.forEach((field, fieldIndex) => {
          if (!isText(field)) errors.push(`Entity ${entity.id || index} field ${fieldIndex} must be nonempty text`);
        });
      }
    });
  }

  for (const key of ['endpoints', 'roles'] as const) {
    const entries = ir[key];
    if (!Array.isArray(entries)) {
      errors.push(`${key} must be an array`);
    } else {
      entries.forEach((entry, index) => {
        if (!isText(entry)) errors.push(`${key}[${index}] must be nonempty text`);
      });
    }
  }
  if (!isText(ir.securityLevel)) warnings.push('No security level was specified');
  return { valid: errors.length === 0, errors, warnings };
}
