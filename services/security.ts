/**
 * Security utilities for input sanitization and injection protection
 */

const DANGEROUS_PATTERN = /[<>'"&]/g;
const SQL_INJECTION_PATTERNS = [
  /(\bSELECT\b.*\bFROM\b)/i,
  /(\bDROP\b.*\bTABLE\b)/i,
  /(\bDELETE\b.*\bFROM\b)/i,
  /(\bINSERT\b.*\bINTO\b)/i,
  /(\bUPDATE\b.*\bSET\b)/i,
  /(\bUNION\b.*\bSELECT\b)/i,
  /(\bALTER\b.*\bTABLE\b)/i,
  /(\bCREATE\b.*\bTABLE\b)/i,
  /(\bEXEC\b|\bEXECUTE\b)/i,
  /(\bxp_cmdshell\b)/i,
  /--/,
  /\/\*/,
];

export function sanitizeId(id: string): string {
  if (typeof id !== 'string') {
    throw new Error('ID must be a string');
  }

  const sanitized = id.replace(DANGEROUS_PATTERN, '').trim();

  if (sanitized.length === 0) {
    throw new Error('ID cannot be empty after sanitization');
  }

  if (sanitized.length > 128) {
    throw new Error('ID exceeds maximum length');
  }

  return sanitized;
}

function deepSanitizeObject(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') return obj.replace(DANGEROUS_PATTERN, '').substring(0, 10000);
  if (Array.isArray(obj)) return obj.map(deepSanitizeObject);
  if (typeof obj === 'object') {
    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      const cleanKey = key.replace(DANGEROUS_PATTERN, '').replace(/^\$/, '').replace(/\./g, '_');
      if (cleanKey) {
        sanitized[cleanKey] = deepSanitizeObject(value);
      }
    }
    return sanitized;
  }
  return obj;
}

export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  return deepSanitizeObject(obj) as T;
}

export function isNoSQLInjection(input: string): boolean {
  if (typeof input !== 'string') {
    return false;
  }

  const patterns = [
    /\$\w+\s*:/,
    /\{\s*\$/,
    /\}\s*\$/,
    /\$where/i,
    /\$regex/i,
    /\$ne/i,
    /\$gt/i,
    /\$lt/i,
    /\$exists/i,
  ];

  return patterns.some(pattern => pattern.test(input));
}

export function isSQLInjection(input: string): boolean {
  if (typeof input !== 'string') {
    return false;
  }
  // Also check for common NoSQL patterns via existing isNoSQLInjection
  return SQL_INJECTION_PATTERNS.some(pattern => pattern.test(input)) || isNoSQLInjection(input);
}

export function sanitizeSearchQuery(query: string): string {
  if (typeof query !== 'string') {
    return '';
  }

  return query.replace(DANGEROUS_PATTERN, '').replace(/[;\\]/g, '').substring(0, 100);
}

export function validateNumber(value: string): boolean;
export function validateNumber(value: number | string, options: { min?: number, max?: number }): number;
export function validateNumber(value: number | string, options?: { min?: number, max?: number }): boolean | number {
  const num = Number(value);
  const isValid = !isNaN(num) && (typeof value === 'number' || value.trim() !== '');

  if (!options) {
    return isValid;
  }

  if (!isValid) {
    throw new Error('Invalid number');
  }

  if (options.min !== undefined && num < options.min) {
    throw new Error(`Number must be at least ${options.min}`);
  }
  if (options.max !== undefined && num > options.max) {
    throw new Error(`Number must be at most ${options.max}`);
  }

  return num;
}

export function sanitizeUrl(url: string): string {
  if (typeof url !== 'string') {
    return '';
  }

  let sanitized = url.trim();

  // Block dangerous protocol schemes
  const dangerousProtocols = /^(javascript|data|vbscript|file|blob):/i;
  if (dangerousProtocols.test(sanitized)) {
    return '';
  }

  // Remove dangerous characters
  sanitized = sanitized.replace(DANGEROUS_PATTERN, '');

  // Limit URL length
  if (sanitized.length > 2048) {
    sanitized = sanitized.substring(0, 2048);
  }

  return sanitized;
}

export function sanitizeString(input: string, options?: { allowHTML?: boolean; maxLength?: number }): string {
  if (typeof input !== 'string') {
    return '';
  }

  let sanitized = input;

  if (!options?.allowHTML) {
    sanitized = sanitized.replace(DANGEROUS_PATTERN, '');
  }

  // Always strip script tags regardless of allowHTML
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  sanitized = sanitized.replace(/on\w+\s*=\s*"[^"]*"/gi, '');
  sanitized = sanitized.replace(/on\w+\s*=\s*'[^']*'/gi, '');

  if (options?.maxLength) {
    sanitized = sanitized.substring(0, options.maxLength);
  }

  return sanitized;
}

export function encodeHTMLEntities(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

export function validateEmail(email: string): boolean {
  if (typeof email !== 'string' || email.length > 254) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

export function validateFilePath(path: string): boolean {
  if (typeof path !== 'string') return false;
  // Prevent directory traversal
  if (path.includes('..') || path.includes('~')) return false;
  // Only allow safe characters
  return /^[\w\-./]+$/.test(path);
}

export function isRateLimited(lastAttempt: number, minInterval: number): boolean {
  return Date.now() - lastAttempt < minInterval;
}
