/**
 * Escapes RegExp metacharacters from untrusted user input to prevent ReDoS
 * and malformed MongoDB $regex queries.
 */
export const escapeRegex = (input: string): string =>
  input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
