/**
 * Escapes regex metacharacters so user-supplied search input cannot cause
 * ReDoS or unintended regular expression matching in MongoDB queries.
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
