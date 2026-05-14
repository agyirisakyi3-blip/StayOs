import { authService, UserRole } from '../../services/authService';
import { StaffMember } from '../../types';

const VALID_PASS = 'ValidP@ss1';
const ZERO_HASH = '0'.repeat(64);
const MOCK_STAFF_PASSWORD = `v1$${'a'.repeat(32)}$${ZERO_HASH}`;

const createMockStaff = (overrides: Partial<StaffMember> = {}): StaffMember => ({
  id: 'staff-1',
  name: 'Test Staff',
  email: 'test@stayos.com',
  password: MOCK_STAFF_PASSWORD,
  role: 'Front Desk' as any,
  permissionRole: UserRole.FRONT_DESK,
  department: 'Front Desk',
  status: 'active' as any,
  companyId: 'stayos',
  avatar: '',
  phone: '',
  ...overrides,
});

beforeAll(() => {
  const subtleMock = {
    digest: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    generateKey: vi.fn().mockResolvedValue({}),
    encrypt: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    decrypt: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    importKey: vi.fn().mockResolvedValue({}),
    exportKey: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
  };
  Object.defineProperty(globalThis, 'crypto', {
    value: { subtle: subtleMock, getRandomValues: (arr: Uint8Array) => { for (let i = 0; i < arr.length; i++) arr[i] = i; return arr; } },
    configurable: true,
  });
});

beforeEach(() => {
  localStorage.clear();
});

describe('AuthService — Brute Force Lockout', () => {
  it('should return success for valid credentials', async () => {
    const staff = [createMockStaff({ email: 'admin@stayos.com' })];
    const result = await authService.login('admin@stayos.com', VALID_PASS, staff);
    expect(result.success).toBe(true);
  });

  it('should count failed login attempts', async () => {
    const email = 'user@stayos.com';
    const staff = [createMockStaff({ email, password: `v1$${'a'.repeat(32)}$notmatching` })];
    await authService.login(email, VALID_PASS, staff);
    await authService.login(email, VALID_PASS, staff);

    const data = localStorage.getItem(`login_attempts_${email}`);
    expect(data).not.toBeNull();
    const parsed = JSON.parse(data!);
    expect(parsed.count).toBe(2);
  }, 10000);

  it('should lock account after 5 failed attempts', async () => {
    const email = 'lockout@stayos.com';
    const staff = [createMockStaff({ email, password: `v1$${'a'.repeat(32)}$notmatching` })];

    for (let i = 0; i < 5; i++) {
      await authService.login(email, VALID_PASS, staff);
    }

    const result = await authService.login(email, VALID_PASS, staff);
    expect(result.success).toBe(false);
    expect(result.locked).toBe(true);
    expect(result.error).toContain('locked');
  }, 30000);

  it('should reset attempts on successful login', async () => {
    const email = 'reset@stayos.com';
    const staff = [createMockStaff({ email, password: `v1$${'a'.repeat(32)}$notmatching` })];

    await authService.login(email, VALID_PASS, staff);
    await authService.login(email, VALID_PASS, staff);

    const successStaff = [createMockStaff({ email })];
    await authService.login(email, VALID_PASS, successStaff);

    const data = localStorage.getItem(`login_attempts_${email}`);
    expect(data).toBeNull();
  }, 15000);

  it('should return remaining attempts count', async () => {
    const email = 'remaining@stayos.com';
    const staff = [createMockStaff({ email, password: `v1$${'a'.repeat(32)}$notmatching` })];

    const result = await authService.login(email, VALID_PASS, staff);
    expect(result.success).toBe(false);
    expect(result.error).toContain('4 attempt(s) remaining');
  }, 10000);

  it('should reject invalid email format without counting attempt', async () => {
    const staff = [createMockStaff()];
    const result = await authService.login('notanemail', VALID_PASS, staff);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Invalid email');

    const attempts = localStorage.getItem('login_attempts_notanemail');
    expect(attempts).toBeNull();
  });
});

describe('AuthService — hasPermission', () => {
  it('should allow front_desk to access front_desk resources', () => {
    expect(authService.hasPermission(UserRole.FRONT_DESK, UserRole.FRONT_DESK)).toBe(true);
  });

  it('should allow admin to access any role resource', () => {
    expect(authService.hasPermission(UserRole.ADMIN, UserRole.FRONT_DESK)).toBe(true);
    expect(authService.hasPermission(UserRole.ADMIN, UserRole.MANAGEMENT)).toBe(true);
    expect(authService.hasPermission(UserRole.ADMIN, UserRole.ADMIN)).toBe(true);
  });

  it('should prevent front_desk from accessing management resources', () => {
    expect(authService.hasPermission(UserRole.FRONT_DESK, UserRole.MANAGEMENT)).toBe(false);
    expect(authService.hasPermission(UserRole.FRONT_DESK, UserRole.ADMIN)).toBe(false);
  });

  it('should prevent housekeeping from accessing admin resources', () => {
    expect(authService.hasPermission(UserRole.HOUSEKEEPING, UserRole.ADMIN)).toBe(false);
  });

  it('should allow management to access front_desk resources', () => {
    expect(authService.hasPermission(UserRole.MANAGEMENT, UserRole.FRONT_DESK)).toBe(true);
  });
});

describe('AuthService — validatePassword', () => {
  it('should accept valid password', () => {
    const result = authService.validatePassword('Str0ng!Pass');
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject short password', () => {
    const result = authService.validatePassword('Sh0rt!');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must be at least 8 characters long');
  });

  it('should reject password without uppercase', () => {
    const result = authService.validatePassword('lowercase1!');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one uppercase letter');
  });

  it('should reject password without number', () => {
    const result = authService.validatePassword('NoNumbers!');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one number');
  });

  it('should reject password without special char', () => {
    const result = authService.validatePassword('NoSpecial1');
    expect(result.isValid).toBe(false);
    expect(result.errors.some((e: string) => e.includes('special character'))).toBe(true);
  });
});
