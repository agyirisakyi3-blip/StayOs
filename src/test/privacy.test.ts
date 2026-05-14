import { privacyService } from '../../services/privacyService';
import { UserRole, DataClassification, Guest } from '../../types';

describe('privacyService — maskValue', () => {
  const testValue = 'john.doe@example.com';

  it('should return full value for admin on any classification', () => {
    const result = privacyService.maskValue(testValue, DataClassification.RESTRICTED, UserRole.ADMIN);
    expect(result).toBe(testValue);
  });

  it('should return full value for management on SENSITIVE', () => {
    const result = privacyService.maskValue(testValue, DataClassification.SENSITIVE, UserRole.MANAGEMENT);
    expect(result).toBe(testValue);
  });

  it('should mask SENSITIVE for front_desk', () => {
    const result = privacyService.maskValue(testValue, DataClassification.SENSITIVE, UserRole.FRONT_DESK);
    expect(result).toBe('j***m');
  });

  it('should mask RESTRICTED for management', () => {
    const result = privacyService.maskValue(testValue, DataClassification.RESTRICTED, UserRole.MANAGEMENT);
    expect(result).toBe('j***m');
  });

  it('should return *** for very short values when masked', () => {
    const result = privacyService.maskValue('ab', DataClassification.RESTRICTED, UserRole.FRONT_DESK);
    expect(result).toBe('***');
  });

  it('should return PUBLIC unmasked for any role', () => {
    const result = privacyService.maskValue(testValue, DataClassification.PUBLIC, UserRole.FRONT_DESK);
    expect(result).toBe(testValue);
  });

  it('should return INTERNAL unmasked for front_desk', () => {
    const result = privacyService.maskValue(testValue, DataClassification.INTERNAL, UserRole.FRONT_DESK);
    expect(result).toBe(testValue);
  });

  it('should mask RESTRICTED for housekeeping', () => {
    const result = privacyService.maskValue(testValue, DataClassification.RESTRICTED, UserRole.HOUSEKEEPING);
    expect(result).toBe('j***m');
  });

  it('should show SENSITIVE to maintenance as masked', () => {
    const result = privacyService.maskValue(testValue, DataClassification.SENSITIVE, UserRole.MAINTENANCE);
    expect(result).toBe('j***m');
  });
});

describe('privacyService — maskGuest', () => {
  const sampleGuest: Guest = {
    id: 'guest-1',
    companyId: 'stayos',
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+1234567890',
    location: 'New York, USA',
    documentId: 'PASS123456',
    nationality: 'American',
    ageGroup: '26-35',
  };

  it('should return full data for admin', () => {
    const result = privacyService.maskGuest(sampleGuest, UserRole.ADMIN);
    expect(result.name).toBe('John Doe');
    expect(result.email).toBe('john@example.com');
    expect(result.phone).toBe('+1234567890');
    expect(result.documentId).toBe('PASS123456');
  });

  it('should mask sensitive fields for front_desk', () => {
    const result = privacyService.maskGuest(sampleGuest, UserRole.FRONT_DESK);
    expect(result.name).toBe('John Doe');
    expect(result.email).toBe('j***m');
    expect(result.phone).toBe('+***0');
    expect(result.documentId).toBe('P***6');
    expect(result.nationality).toBe('American');
  });

  it('should mask restricted fields for management', () => {
    const result = privacyService.maskGuest(sampleGuest, UserRole.MANAGEMENT);
    expect(result.email).toBe('john@example.com');
    expect(result.phone).toBe('+1234567890');
    expect(result.documentId).toBe('P***6');
  });
});

describe('privacyService — canViewField', () => {
  it('should allow admin to view RESTRICTED', () => {
    expect(privacyService.canViewField(UserRole.ADMIN, DataClassification.RESTRICTED)).toBe(true);
  });

  it('should prevent front_desk from viewing SENSITIVE', () => {
    expect(privacyService.canViewField(UserRole.FRONT_DESK, DataClassification.SENSITIVE)).toBe(false);
  });

  it('should allow management to view SENSITIVE', () => {
    expect(privacyService.canViewField(UserRole.MANAGEMENT, DataClassification.SENSITIVE)).toBe(true);
  });

  it('should prevent housekeeping from viewing RESTRICTED', () => {
    expect(privacyService.canViewField(UserRole.HOUSEKEEPING, DataClassification.RESTRICTED)).toBe(false);
  });

  it('should allow any role to view PUBLIC', () => {
    expect(privacyService.canViewField(UserRole.FRONT_DESK, DataClassification.PUBLIC)).toBe(true);
    expect(privacyService.canViewField(UserRole.HOUSEKEEPING, DataClassification.PUBLIC)).toBe(true);
    expect(privacyService.canViewField(UserRole.MAINTENANCE, DataClassification.PUBLIC)).toBe(true);
  });

  it('should allow front_desk to view INTERNAL', () => {
    expect(privacyService.canViewField(UserRole.FRONT_DESK, DataClassification.INTERNAL)).toBe(true);
  });
});

describe('privacyService — classifyField', () => {
  it('should classify documentId as RESTRICTED', () => {
    expect(privacyService.classifyField('documentId')).toBe(DataClassification.RESTRICTED);
  });

  it('should classify phone as SENSITIVE', () => {
    expect(privacyService.classifyField('phone')).toBe(DataClassification.SENSITIVE);
  });

  it('should classify email as SENSITIVE', () => {
    expect(privacyService.classifyField('email')).toBe(DataClassification.SENSITIVE);
  });

  it('should classify name as INTERNAL', () => {
    expect(privacyService.classifyField('name')).toBe(DataClassification.INTERNAL);
  });

  it('should default to INTERNAL for unknown fields', () => {
    expect(privacyService.classifyField('favoriteColor')).toBe(DataClassification.INTERNAL);
  });
});
