import { AppError } from '../utils/AppError.js';

function formatZodIssues(issues) {
  const fields = {};
  for (const issue of issues) {
    const key = issue.path.join('.') || 'body';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

/**
 * Validates req.body, req.query, or req.params using a Zod schema and
 * replaces the target property with the sanitized parsed result.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const fields = formatZodIssues(result.error.issues);
      const message =
        source === 'body'
          ? 'Please correct the highlighted fields.'
          : result.error.issues[0]?.message || 'Invalid request parameters.';
      return next(new AppError(message, 400, 'VALIDATION_ERROR', fields));
    }
    req[source] = result.data;
    return next();
  };
}
