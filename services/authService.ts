import { StaffMember, UserRole, RESTCredential, APIService } from '../types.ts';
export { UserRole } from '../types.ts';
import {
  sanitizeString,
  validateEmail as secureValidateEmail,
  isNoSQLInjection,
} from './security';
import { dbService } from './dbService';
import { trackEvent, identifyUser, clearUserIdentity } from './monitoringService';
import { AuditAction } from '../types';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000;
const PROGRESSIVE_DELAYS = [0, 1000, 2000, 4000, 8000];

const getLoginAttempts = (email: string): { count: number; lastAttempt: number; lockedUntil: number } => {
  try {
    const data = localStorage.getItem(`login_attempts_${email}`);
    if (!data) return { count: 0, lastAttempt: 0, lockedUntil: 0 };
    return JSON.parse(data);
  } catch {
    return { count: 0, lastAttempt: 0, lockedUntil: 0 };
  }
};

const recordLoginAttempt = (email: string, success: boolean) => {
  try {
    if (success) {
      localStorage.removeItem(`login_attempts_${email}`);
      return;
    }
    const attempts = getLoginAttempts(email);
    attempts.count += 1;
    attempts.lastAttempt = Date.now();
    if (attempts.count >= MAX_LOGIN_ATTEMPTS) {
      attempts.lockedUntil = Date.now() + LOCKOUT_DURATION;
    }
    localStorage.setItem(`login_attempts_${email}`, JSON.stringify(attempts));
  } catch {
    // localStorage not available
  }
};

const getSessionToken = (user: StaffMember): string => {
  const payload = {
    userId: user.id,
    userName: user.name,
    role: user.permissionRole,
    timestamp: Date.now(),
  };
  return btoa(JSON.stringify(payload));
};

// Password hashing helpers
// v1 format: v1$<saltHex>$<hashHex>
export const hashPassword = async (password: string): Promise<string> => {
  const encoder = new TextEncoder();
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);

  const pwd = encoder.encode(password);
  const combined = new Uint8Array(salt.length + pwd.length);
  combined.set(salt, 0);
  combined.set(pwd, salt.length);

  const hashBuffer = await crypto.subtle.digest('SHA-256', combined);
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  const saltHex = Array.from(salt)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return `v1$${saltHex}$${hashHex}`;
};

export const verifyPassword = async (password: string, storedHash: string): Promise<boolean> => {
  try {
    if (storedHash.startsWith('v1$')) {
      const parts = storedHash.split('$');
      if (parts.length !== 3) return false;
      const saltHex = parts[1];
      const expectedHashHex = parts[2];

      const salt = new Uint8Array(saltHex.match(/.{1,2}/g)!.map(h => parseInt(h, 16)));
      const encoder = new TextEncoder();
      const pwd = encoder.encode(password);
      const combined = new Uint8Array(salt.length + pwd.length);
      combined.set(salt, 0);
      combined.set(pwd, salt.length);

      const hashBuffer = await crypto.subtle.digest('SHA-256', combined);
      const hashHex = Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      return hashHex === expectedHashHex;
    }

    // Legacy deterministic (no version marker)
    const encoder = new TextEncoder();
    const legacyData = encoder.encode(password + 'luxestay_salt_2024');
    const legacyHashBuffer = await crypto.subtle.digest('SHA-256', legacyData);
    const legacyHashHex = Array.from(new Uint8Array(legacyHashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    return legacyHashHex === storedHash;
  } catch {
    return false;
  }
};

// Input validation functions
export const validateEmail = (email: string): boolean => secureValidateEmail(email);

export const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (typeof password !== 'string') {
    return { isValid: false, errors: ['Password must be a string'] };
  }

  if (isNoSQLInjection(password)) {
    errors.push('Invalid password format');
    return { isValid: false, errors };
  }

  if (password.length < 8) errors.push('Password must be at least 8 characters long');
  if (password.length > 128) errors.push('Password must be less than 128 characters');
  if (!/[A-Z]/.test(password)) errors.push('Password must contain at least one uppercase letter');
  if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter');
  if (!/\d/.test(password)) errors.push('Password must contain at least one number');
  if (!/[!@#$%^&*]/.test(password)) errors.push('Password must contain at least one special character (!@#$%^&*)');

  return { isValid: errors.length === 0, errors };
};

export const sanitizeInput = (input: string): string => sanitizeString(input, { allowHTML: false, maxLength: 10000 });

// Role-based access control
export const hasPermission = (userRole: UserRole, requiredRole: UserRole): boolean => {
  const roleHierarchy: Record<UserRole, number> = {
    [UserRole.FRONT_DESK]: 1,
    [UserRole.HOUSEKEEPING]: 1,
    [UserRole.MAINTENANCE]: 1,
    [UserRole.MANAGEMENT]: 2,
    [UserRole.ADMIN]: 3,
  };
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
};

// CSRF token generation using crypto.getRandomValues
const generateCSRFToken = (): string => {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(36).padStart(2, '0')).join('');
};

class AuthService {
  private currentUser: StaffMember | null = null;
  private currentCompanyId: string | null = null;
  private sessionTimeout: number = 8 * 60 * 60 * 1000;
  private csrfToken: string = generateCSRFToken();

  async login(
    email: string,
    password: string,
    staffMembers: StaffMember[]
  ): Promise<{ success: boolean; user?: StaffMember; error?: string; locked?: boolean; delay?: number }> {
    const sanitizedEmail = email?.trim().toLowerCase() || '';

    if (!validateEmail(sanitizedEmail)) {
      return { success: false, error: 'Invalid email format' };
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return { success: false, error: 'Password does not meet security requirements' };
    }

    // Brute force check
    const attempts = getLoginAttempts(sanitizedEmail);
    if (attempts.lockedUntil > Date.now()) {
      const remaining = Math.ceil((attempts.lockedUntil - Date.now()) / 1000);
      trackEvent('auth_blocked', { email: sanitizedEmail, reason: 'account_locked' });
      return {
        success: false,
        error: `Account temporarily locked. Try again in ${remaining} seconds.`,
        locked: true,
      };
    }

    // Progressive delay
    const delay = PROGRESSIVE_DELAYS[Math.min(attempts.count, PROGRESSIVE_DELAYS.length - 1)];
    if (delay > 0) {
      await new Promise(r => setTimeout(r, delay));
    }

    const user = staffMembers.find(s => s.email === sanitizedEmail);
    if (!user || !user.password) {
      recordLoginAttempt(sanitizedEmail, false);
      trackEvent('auth_failure', { email: sanitizedEmail, reason: 'user_not_found' });
      return { success: false, error: 'Invalid credentials' };
    }

    const isValidPassword = await verifyPassword(password, user.password);
    if (!isValidPassword) {
      recordLoginAttempt(sanitizedEmail, false);
      trackEvent('auth_failure', { email: sanitizedEmail, reason: 'invalid_credentials' });

      const newAttempts = getLoginAttempts(sanitizedEmail);
      const remainingAttempts = MAX_LOGIN_ATTEMPTS - newAttempts.count;
      const msg = remainingAttempts > 0
        ? `Invalid credentials. ${remainingAttempts} attempt(s) remaining.`
        : 'Account temporarily locked due to too many failed attempts.';

      return { success: false, error: msg };
    }

    // Success — reset attempts
    recordLoginAttempt(sanitizedEmail, true);

    this.currentUser = user;
    this.setSession(user);
    this.refreshCSRFToken();

    identifyUser(user.id, {
      email: user.email,
      name: user.name,
      role: user.permissionRole,
      companyId: user.companyId,
    });
    trackEvent('auth_success', { userId: user.id });

    // Store session token for API auth
    try {
      localStorage.setItem('session_token', getSessionToken(user));
    } catch {}

    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'Server/Node.js';

    dbService.addAuditLog({
      userId: user.id,
      userName: user.name,
      companyId: user.companyId,
      action: AuditAction.LOGIN,
      resource: 'auth',
      details: `User logged in from ${userAgent}`
    });

    return { success: true, user };
  }

  logout(): void {
    if (this.currentUser) {
      dbService.addAuditLog({
        userId: this.currentUser.id,
        userName: this.currentUser.name,
        companyId: this.currentUser.companyId,
        action: AuditAction.LOGOUT,
        resource: 'auth',
        details: 'User logged out'
      });
      trackEvent('auth_logout', { userId: this.currentUser.id });
    }
    this.currentUser = null;
    this.clearSession();
    clearUserIdentity();
    try {
      localStorage.removeItem('session_token');
    } catch {}
  }

  getCurrentUser(): StaffMember | null {
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    const session = this.getSession();
    if (!session) return false;

    const now = Date.now();
    const sessionAge = now - session.timestamp;

    if (sessionAge > this.sessionTimeout) {
      this.clearSession();
      return false;
    }
    return true;
  }

  // Public for tests
  setSession(user: StaffMember): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const session = { userId: user.id, timestamp: Date.now(), role: user.permissionRole };
    localStorage.setItem('luxestay_session', JSON.stringify(session));
  }

  private getSession(): { userId: string; timestamp: number; role: UserRole } | null {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const sessionStr = localStorage.getItem('luxestay_session');
    if (!sessionStr) return null;
    try { return JSON.parse(sessionStr); } catch { return null; }
  }

  private clearSession(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    localStorage.removeItem('luxestay_session');
  }

  // Get session token for API auth
  getSessionToken(): string | null {
    try {
      return localStorage.getItem('session_token');
    } catch {
      return null;
    }
  }

  // Data encryption for sensitive information
  async encryptData(data: string): Promise<string> {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      dataBuffer
    );

    const keyData = await crypto.subtle.exportKey('raw', key);
    const keyArray = new Uint8Array(keyData);

    const combined = new Uint8Array(iv.length + keyArray.length + encrypted.byteLength);
    combined.set(iv, 0);
    combined.set(keyArray, iv.length);
    combined.set(new Uint8Array(encrypted), iv.length + keyArray.length);

    return btoa(String.fromCharCode(...combined));
  }

  async decryptData(encryptedData: string): Promise<string> {
    try {
      const combined = new Uint8Array(atob(encryptedData).split('').map(c => c.charCodeAt(0)));
      const iv = combined.slice(0, 12);
      const keyArray = combined.slice(12, 44);
      const encrypted = combined.slice(44);

      const key = await crypto.subtle.importKey(
        'raw',
        keyArray,
        { name: 'AES-GCM', length: 256 },
        false,
        ['decrypt']
      );

      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        encrypted
      );

      const decoder = new TextDecoder();
      return decoder.decode(decrypted);
    } catch {
      throw new Error('Failed to decrypt data');
    }
  }

  async hashPassword(password: string): Promise<string> { return hashPassword(password); }
  async verifyPassword(password: string, storedHash: string): Promise<boolean> { return verifyPassword(password, storedHash); }
  validatePassword(password: string) { return validatePassword(password); }
  sanitizeInput(input: string) { return sanitizeInput(input); }
  hasPermission(userRole: UserRole, requiredRole: UserRole) { return hasPermission(userRole, requiredRole); }

  async encryptRESTCredential(credential: Partial<RESTCredential>): Promise<Partial<RESTCredential>> {
    const encrypted: Partial<RESTCredential> = { ...credential };
    if (credential.apiKey) {
      encrypted.apiKey = await this.encryptData(credential.apiKey);
    }
    if (credential.secretKey) {
      encrypted.secretKey = await this.encryptData(credential.secretKey);
    }
    encrypted.encrypted = true;
    return encrypted;
  }

  async requestPasswordReset(email: string, staffMembers: StaffMember[]): Promise<{ success: boolean; error?: string }> {
    if (!validateEmail(email)) {
      return { success: false, error: 'Invalid email format' };
    }

    const user = staffMembers.find(s => s.email === email);
    if (!user) {
      return { success: true };
    }

    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const resetToken = Array.from(bytes).map(b => b.toString(36).padStart(2, '0')).join('');
    const resetExpiry = Date.now() + (15 * 60 * 1000);

    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(`reset_${email}`, JSON.stringify({ token: resetToken, expiry: resetExpiry }));
    }

    console.log(`Password reset requested for ${email}. Reset token: ${resetToken}`);

    dbService.addAuditLog({
      userId: user.id,
      userName: user.name,
      companyId: user.companyId,
      action: AuditAction.PASSWORD_RESET,
      resource: 'auth',
      details: 'Password reset requested'
    });

    return { success: true };
  }

  async resetPassword(email: string, resetToken: string, newPassword: string, staffMembers: StaffMember[]): Promise<{ success: boolean; error?: string }> {
    if (!validateEmail(email)) {
      return { success: false, error: 'Invalid email format' };
    }

    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      return { success: false, error: passwordValidation.errors.join(', ') };
    }

    if (typeof window !== 'undefined' && window.localStorage) {
      const storedReset = localStorage.getItem(`reset_${email}`);
      if (!storedReset) {
        return { success: false, error: 'Invalid or expired reset token' };
      }

      try {
        const { token, expiry } = JSON.parse(storedReset);
        if (token !== resetToken || Date.now() > expiry) {
          return { success: false, error: 'Invalid or expired reset token' };
        }
      } catch {
        return { success: false, error: 'Invalid reset token format' };
      }
    }

    const userIndex = staffMembers.findIndex(s => s.email === email);
    if (userIndex === -1) {
      return { success: false, error: 'User not found' };
    }

    const hashedPassword = await hashPassword(newPassword);
    staffMembers[userIndex].password = hashedPassword;

    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(`reset_${email}`);
    }

    dbService.addAuditLog({
      userId: staffMembers[userIndex].id,
      userName: staffMembers[userIndex].name,
      companyId: staffMembers[userIndex].companyId,
      action: AuditAction.PASSWORD_RESET,
      resource: 'auth',
      details: 'Password reset completed'
    });

    return { success: true };
  }

  async adminResetPassword(adminUser: StaffMember, targetUserId: string, newPassword: string, staffMembers: StaffMember[]): Promise<{ success: boolean; error?: string }> {
    if (!hasPermission(adminUser.permissionRole, UserRole.ADMIN)) {
      return { success: false, error: 'Insufficient permissions' };
    }

    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      return { success: false, error: passwordValidation.errors.join(', ') };
    }

    const userIndex = staffMembers.findIndex(s => s.id === targetUserId);
    if (userIndex === -1) {
      return { success: false, error: 'User not found' };
    }

    const hashedPassword = await hashPassword(newPassword);
    staffMembers[userIndex].password = hashedPassword;

    dbService.addAuditLog({
      userId: adminUser.id,
      userName: adminUser.name,
      companyId: adminUser.companyId,
      action: AuditAction.PASSWORD_RESET,
      resource: 'auth',
      details: `Admin reset password for user ${staffMembers[userIndex].name} (${staffMembers[userIndex].email})`
    });

    return { success: true };
  }

  getCSRFToken(): string { return this.csrfToken; }
  validateCSRFToken(token: string): boolean { return this.csrfToken === token; }
  refreshCSRFToken(): void { this.csrfToken = generateCSRFToken(); }

  // Get login attempt info for security dashboard
  getLoginAttemptInfo(): { locked: boolean; remainingLockout: number; recentAttempts: number } {
    const email = this.currentUser?.email;
    if (!email) return { locked: false, remainingLockout: 0, recentAttempts: 0 };
    const attempts = getLoginAttempts(email);
    return {
      locked: attempts.lockedUntil > Date.now(),
      remainingLockout: Math.max(0, attempts.lockedUntil - Date.now()),
      recentAttempts: attempts.count,
    };
  }
}

export const authService = new AuthService();
