import { Guest, ConsentRecord, PrivacyRequest, DataClassification, UserRole, ConsentType, AuditLog, AuditAction, DataRetentionPolicy, RetentionReport, PrivacyMetrics } from '../types';
import { dbService } from './dbService';

const SENSITIVE_FIELDS: Record<string, DataClassification> = {
  documentId: DataClassification.RESTRICTED,
  phone: DataClassification.SENSITIVE,
  email: DataClassification.SENSITIVE,
  name: DataClassification.INTERNAL,
  nationality: DataClassification.INTERNAL,
  location: DataClassification.SENSITIVE,
  password: DataClassification.RESTRICTED
};

export const privacyService = {

  maskValue(value: string, classification: DataClassification, userRole: UserRole): string {
    const roleHierarchy: Record<UserRole, number> = {
      [UserRole.FRONT_DESK]: 1,
      [UserRole.HOUSEKEEPING]: 1,
      [UserRole.MAINTENANCE]: 1,
      [UserRole.MANAGEMENT]: 2,
      [UserRole.ADMIN]: 3,
    };

    const userLevel = roleHierarchy[userRole] || 0;

    const requiredLevel: Record<DataClassification, number> = {
      [DataClassification.PUBLIC]: 0,
      [DataClassification.INTERNAL]: 1,
      [DataClassification.SENSITIVE]: 2,
      [DataClassification.RESTRICTED]: 3,
    };

    if (userLevel >= requiredLevel[classification]) {
      return value;
    }

    if (!value || value.length < 4) return '***';
    return value[0] + '***' + value.slice(-1);
  },

  classifyField(fieldName: string): DataClassification {
    return SENSITIVE_FIELDS[fieldName] || DataClassification.INTERNAL;
  },

  maskGuest(guest: Guest, userRole: UserRole): Guest {
    return {
      id: guest.id,
      companyId: guest.companyId,
      name: this.maskValue(guest.name, DataClassification.INTERNAL, userRole),
      email: this.maskValue(guest.email, DataClassification.SENSITIVE, userRole),
      phone: this.maskValue(guest.phone, DataClassification.SENSITIVE, userRole),
      location: this.maskValue(guest.location, DataClassification.SENSITIVE, userRole),
      documentId: this.maskValue(guest.documentId, DataClassification.RESTRICTED, userRole),
      nationality: this.maskValue(guest.nationality, DataClassification.INTERNAL, userRole),
      ageGroup: guest.ageGroup,
    };
  },

  canViewField(userRole: UserRole, classification: DataClassification): boolean {
    const roleLevel: Record<UserRole, number> = {
      [UserRole.FRONT_DESK]: 1,
      [UserRole.HOUSEKEEPING]: 1,
      [UserRole.MAINTENANCE]: 1,
      [UserRole.MANAGEMENT]: 2,
      [UserRole.ADMIN]: 3,
    };
    const requiredLevel: Record<DataClassification, number> = {
      [DataClassification.PUBLIC]: 0,
      [DataClassification.INTERNAL]: 1,
      [DataClassification.SENSITIVE]: 2,
      [DataClassification.RESTRICTED]: 3,
    };
    return (roleLevel[userRole] || 0) >= requiredLevel[classification];
  },

  async anonymizeGuest(guestId: string, companyId: string, userId: string, userName: string): Promise<Guest | null> {
    const guests = await dbService.getAll<Guest>('guests', companyId);
    const guest = guests.find(g => g.id === guestId);
    if (!guest) return null;

    const anonymized: Guest = {
      ...guest,
      name: `Guest ${guest.id.slice(0, 6)}`,
      email: `redacted-${guest.id}@anonymized.local`,
      phone: `+00000000000`,
      location: 'Redacted',
      documentId: `ANON-${guest.id.slice(0, 8)}`,
      nationality: 'Unknown',
    };

    await dbService.update<Guest>('guests', guestId, anonymized, companyId);
    await dbService.addAuditLog({
      userId,
      userName,
      companyId,
      action: AuditAction.ANONYMIZE,
      resource: 'guests',
      resourceId: guestId,
      details: JSON.stringify({ originalName: guest.name, anonymizedAt: new Date().toISOString() }),
    });

    return anonymized;
  },

  async getConsentForGuest(guestId: string, companyId: string): Promise<ConsentRecord[]> {
    const allConsents = await dbService.getAll<ConsentRecord>('consent_records', companyId);
    return allConsents.filter(c => c.guestId === guestId);
  },

  async setConsent(record: Omit<ConsentRecord, 'id'>, companyId: string, userId: string, userName: string): Promise<ConsentRecord> {
    const created = await dbService.create<ConsentRecord>('consent_records', record, companyId);
    await dbService.addAuditLog({
      userId,
      userName,
      companyId,
      action: AuditAction.CONSENT_CHANGE,
      resource: 'consent_records',
      resourceId: created.id,
      details: JSON.stringify({ guestId: record.guestId, type: record.type, granted: record.granted }),
    });
    return created;
  },

  async getPrivacyRequests(companyId: string): Promise<PrivacyRequest[]> {
    return dbService.getAll<PrivacyRequest>('privacy_requests', companyId);
  },

  async createPrivacyRequest(request: Omit<PrivacyRequest, 'id'>, companyId: string): Promise<PrivacyRequest> {
    return dbService.create<PrivacyRequest>('privacy_requests', request, companyId);
  },

  async updatePrivacyRequest(requestId: string, updates: Partial<PrivacyRequest>, companyId: string): Promise<PrivacyRequest | undefined> {
    return dbService.update<PrivacyRequest>('privacy_requests', requestId, updates, companyId);
  },

  async getRetentionReport(companyId: string): Promise<RetentionReport[]> {
    const guests = await dbService.getAll<Guest>('guests', companyId);
    const bookings = await dbService.getAll<any>('bookings', companyId);
    const feedback = await dbService.getAll<any>('feedback', companyId);

    const policies = await this.getRetentionPolicies(companyId);

    return policies.map(policy => {
      let records: any[] = [];
      if (policy.dataType === 'guests') records = guests;
      else if (policy.dataType === 'bookings') records = bookings;
      else if (policy.dataType === 'feedback') records = feedback;

      const now = Date.now();
      const cutoff = now - policy.retentionDays * 86400000;

      const expiringSoon = records.filter(r => {
        const created = new Date(r.createdAt || r.checkIn || '').getTime();
        return created < cutoff + 7 * 86400000 && created >= cutoff;
      }).length;

      const pastRetention = records.filter(r => {
        const created = new Date(r.createdAt || r.checkIn || '').getTime();
        return created < cutoff;
      }).length;

      return {
        dataType: policy.dataType,
        totalRecords: records.length,
        expiringSoon,
        pastRetention,
        retentionDays: policy.retentionDays,
      };
    });
  },

  async getRetentionPolicies(companyId: string): Promise<DataRetentionPolicy[]> {
    const policies = await dbService.getAll<DataRetentionPolicy>('retention_policies', companyId);
    if (policies.length === 0) {
      return [
        { id: 'rp1', dataType: 'guests', retentionDays: 730, autoPurge: true, description: 'Guest profiles retained 2 years after last stay' },
        { id: 'rp2', dataType: 'bookings', retentionDays: 365, autoPurge: true, description: 'Booking records retained 1 year' },
        { id: 'rp3', dataType: 'feedback', retentionDays: 730, autoPurge: false, description: 'Feedback retained 2 years for analytics' },
        { id: 'rp4', dataType: 'consent_records', retentionDays: 1095, autoPurge: true, description: 'Consent records retained 3 years (regulatory)' },
        { id: 'rp5', dataType: 'audit_logs', retentionDays: 1825, autoPurge: true, description: 'Audit logs retained 5 years (compliance)' },
      ];
    }
    return policies;
  },

  async updateRetentionPolicy(policyId: string, updates: Partial<DataRetentionPolicy>, companyId: string): Promise<DataRetentionPolicy | undefined> {
    return dbService.update<DataRetentionPolicy>('retention_policies', policyId, updates, companyId);
  },

  async getMetrics(companyId: string): Promise<PrivacyMetrics> {
    const guests = await dbService.getAll<Guest>('guests', companyId);
    const consents = await dbService.getAll<ConsentRecord>('consent_records', companyId);
    const requests = await dbService.getAll<PrivacyRequest>('privacy_requests', companyId);
    const report = await this.getRetentionReport(companyId);

    const totalConsented = consents.filter(c => c.granted).length;
    const totalConsentable = consents.length || 1;

    return {
      totalGuests: guests.length,
      consentRate: Math.round((totalConsented / totalConsentable) * 100),
      openRequests: requests.filter(r => r.status === 'open' || r.status === 'in_progress').length,
      expiringRecords: report.reduce((sum, r) => sum + r.expiringSoon, 0),
      pastRetention: report.reduce((sum, r) => sum + r.pastRetention, 0),
    };
  },

  async exportGuestData(guestId: string, companyId: string): Promise<Record<string, any>> {
    const guests = await dbService.getAll<Guest>('guests', companyId);
    const bookings = await dbService.getAll<any>('bookings', companyId);
    const feedback = await dbService.getAll<any>('feedback', companyId);
    const consents = await dbService.getAll<ConsentRecord>('consent_records', companyId);

    return {
      exportedAt: new Date().toISOString(),
      guest: guests.find(g => g.id === guestId),
      bookings: bookings.filter(b => b.guestId === guestId),
      feedback: feedback.filter(f => f.guestId === guestId),
      consents: consents.filter(c => c.guestId === guestId),
    };
  },

  async logDataAccess(resource: string, resourceId: string | undefined, userId: string, userName: string, companyId: string): Promise<void> {
    await dbService.addAuditLog({
      userId,
      userName,
      companyId,
      action: AuditAction.ACCESS,
      resource,
      resourceId,
      details: JSON.stringify({ accessedAt: new Date().toISOString() }),
    });
  }
};

export default privacyService;
