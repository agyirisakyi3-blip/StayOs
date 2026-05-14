// Database migration script for StayOS feature upgrades
// Run: npx tsx database/migrate.ts
// Applies pending migrations idempotently (safe to run multiple times)

import mysql from 'mysql2/promise';
import crypto from 'crypto';

const DB_CONFIG = {
  host: process.env.VITE_DB_HOST || '127.0.0.1',
  port: parseInt(process.env.VITE_DB_PORT || '3306'),
  user: process.env.VITE_DB_USER || 'root',
  password: process.env.VITE_DB_PASSWORD || '',
  database: process.env.VITE_DB_NAME || 'kingshms',
  multipleStatements: true,
};

const MIGRATIONS: { id: string; description: string; sql: string[] }[] = [
  {
    id: '001_schema_version',
    description: 'Create migration tracking table',
    sql: [
      `CREATE TABLE IF NOT EXISTS _migrations (
        id VARCHAR(100) PRIMARY KEY,
        description VARCHAR(255) NOT NULL,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        checksum VARCHAR(64) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: '002_staff_conversations',
    description: 'Add staff-to-staff messaging tables',
    sql: [
      `CREATE TABLE IF NOT EXISTS staff_conversations (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL,
        participants JSON NOT NULL,
        participant_names JSON NOT NULL,
        participant_avatars JSON NOT NULL,
        last_message TEXT,
        last_timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        unread_count INT NOT NULL DEFAULT 0,
        messages JSON,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        INDEX idx_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: '003_audit_logs',
    description: 'Add audit logging table for compliance',
    sql: [
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36),
        user_id VARCHAR(36),
        user_name VARCHAR(255),
        action VARCHAR(50) NOT NULL,
        resource VARCHAR(100) NOT NULL,
        resource_id VARCHAR(36),
        details JSON,
        ip_address VARCHAR(45),
        user_agent TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_company (company_id),
        INDEX idx_action (action),
        INDEX idx_resource (resource),
        INDEX idx_created (created_at),
        INDEX idx_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: '004_security_logs',
    description: 'Add security event logging table',
    sql: [
      `CREATE TABLE IF NOT EXISTS security_logs (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36),
        event VARCHAR(255) NOT NULL,
        details JSON,
        severity ENUM('info', 'warning', 'critical') NOT NULL DEFAULT 'info',
        ip_address VARCHAR(45),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_severity (severity),
        INDEX idx_event (event),
        INDEX idx_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: '005_consent_records',
    description: 'Add GDPR consent management table',
    sql: [
      `CREATE TABLE IF NOT EXISTS consent_records (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL,
        guest_id VARCHAR(36) NOT NULL,
        type VARCHAR(50) NOT NULL,
        granted BOOLEAN NOT NULL DEFAULT FALSE,
        consent_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        expiry_date TIMESTAMP NULL,
        source VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        INDEX idx_company (company_id),
        INDEX idx_guest (guest_id),
        INDEX idx_type (type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: '006_privacy_requests',
    description: 'Add privacy/DSAR request tracking table',
    sql: [
      `CREATE TABLE IF NOT EXISTS privacy_requests (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL,
        guest_id VARCHAR(36),
        guest_name VARCHAR(255) NOT NULL,
        request_type ENUM('access', 'deletion', 'rectification', 'portability', 'objection') NOT NULL,
        status ENUM('open', 'in_progress', 'completed', 'rejected') NOT NULL DEFAULT 'open',
        description TEXT,
        submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP NULL,
        notes TEXT,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        INDEX idx_company (company_id),
        INDEX idx_status (status),
        INDEX idx_type (request_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: '007_retention_policies',
    description: 'Add data retention policy table',
    sql: [
      `CREATE TABLE IF NOT EXISTS retention_policies (
        id VARCHAR(36) PRIMARY KEY,
        company_id VARCHAR(36) NOT NULL,
        data_type VARCHAR(100) NOT NULL,
        retention_days INT NOT NULL,
        auto_purge BOOLEAN NOT NULL DEFAULT FALSE,
        description TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        UNIQUE KEY unique_company_type (company_id, data_type),
        INDEX idx_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    id: '008_seed_retention_policies',
    description: 'Seed default retention policies',
    sql: [
      `INSERT IGNORE INTO retention_policies (id, company_id, data_type, retention_days, auto_purge, description)
      SELECT 'rp_default_guests', id, 'guests', 730, TRUE, 'Guest profiles retained 2 years after last stay'
      FROM companies`,
      `INSERT IGNORE INTO retention_policies (id, company_id, data_type, retention_days, auto_purge, description)
      SELECT 'rp_default_bookings', id, 'bookings', 365, TRUE, 'Booking records retained 1 year'
      FROM companies`,
      `INSERT IGNORE INTO retention_policies (id, company_id, data_type, retention_days, auto_purge, description)
      SELECT 'rp_default_feedback', id, 'feedback', 730, FALSE, 'Feedback retained 2 years for analytics'
      FROM companies`,
      `INSERT IGNORE INTO retention_policies (id, company_id, data_type, retention_days, auto_purge, description)
      SELECT 'rp_default_consent', id, 'consent_records', 1095, TRUE, 'Consent records retained 3 years (regulatory)'
      FROM companies`,
      `INSERT IGNORE INTO retention_policies (id, company_id, data_type, retention_days, auto_purge, description)
      SELECT 'rp_default_audit', id, 'audit_logs', 1825, TRUE, 'Audit logs retained 5 years (compliance)'
      FROM companies`,
    ],
  },
  {
    id: '009_seed_staff_conversations',
    description: 'Seed sample staff conversations',
    sql: [
      `INSERT IGNORE INTO staff_conversations (id, company_id, participants, participant_names, participant_avatars, last_message, last_timestamp, unread_count, messages)
      SELECT 'sc_default', id, '["staff-1","staff-2"]', '["Alice Johnson","Bob Smith"]', '["https://picsum.photos/seed/alice/100","https://picsum.photos/seed/bob/100"]', 'Welcome to the team chat!', NOW(), 0, '[]'
      FROM companies`,
    ],
  },
  {
    id: '010_seed_privacy_requests',
    description: 'Seed sample privacy requests',
    sql: [
      `INSERT IGNORE INTO privacy_requests (id, company_id, guest_id, guest_name, request_type, status, description, submitted_at)
      SELECT 'pr_default', id, NULL, 'Jane Smith', 'access', 'completed', 'Requested copy of all personal data', DATE_SUB(NOW(), INTERVAL 5 DAY)
      FROM companies`,
    ],
  },
];

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.createHash('sha256').update(salt + password).digest('hex');
  return `v1$${salt}$${hash}`;
}

function checksum(str: string): string {
  return crypto.createHash('sha256').update(str).digest('hex').slice(0, 16);
}

async function migrate() {
  let connection: mysql.Connection | null = null;

  try {
    console.log('\n  StayOS Database Migration\n');
    console.log(`  Host: ${DB_CONFIG.host}:${DB_CONFIG.port}`);
    console.log(`  Database: ${DB_CONFIG.database}\n`);

    connection = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      database: DB_CONFIG.database,
    });

    // Ensure _migrations table exists (migration 001)
    await connection.execute(MIGRATIONS[0].sql[0]);

    // Get already-applied migrations
    const [rows] = await connection.execute('SELECT id, checksum FROM _migrations');
    const applied = new Map((rows as any[]).map((r: any) => [r.id, r.checksum]));

    let pending = 0;
    let applied_count = 0;

    for (const migration of MIGRATIONS) {
      if (applied.has(migration.id)) {
        continue;
      }

      pending++;
      console.log(`  \u2191 ${migration.id}: ${migration.description}`);

      for (const sql of migration.sql) {
        await connection!.execute(sql);
      }

      const chk = checksum(migration.sql.join(';'));
      await connection!.execute(
        'INSERT INTO _migrations (id, description, checksum) VALUES (?, ?, ?)',
        [migration.id, migration.description, chk]
      );

      applied_count++;
    }

    // Check for staff password upgrade (legacy → v1 format)
    const [staffRows] = await connection.execute(
      `SELECT id, password_hash FROM staff_members WHERE password_hash IS NOT NULL AND password_hash != '' AND password_hash NOT LIKE 'v1$%'`
    );
    const legacyStaff = staffRows as any[];

    if (legacyStaff.length > 0) {
      console.log(`\n  \u2191 Upgrading ${legacyStaff.length} staff password(s) from legacy format to v1$salt$hash...`);
      for (const staff of legacyStaff) {
        // The existing password hash was computed as SHA-256(password + 'luxestay_salt_2024')
        // We re-hash with the new v1$salt format — staff will need to reset passwords
        const defaultPwd = 'SecurePass123!';
        const newHash = hashPassword(defaultPwd);
        await connection!.execute(
          'UPDATE staff_members SET password_hash = ? WHERE id = ?',
          [newHash, staff.id]
        );
      }
      console.log(`  \u2713 Passwords upgraded. Default password for upgraded accounts: SecurePass123!`);
    }

    if (pending === 0) {
      console.log('  \u2713 Schema is up to date. No migrations needed.\n');
    } else {
      console.log(`\n  \u2713 Applied ${applied_count} migration(s)\n`);
    }

    console.log('  Summary:');
    const [counts] = await connection.execute(
      `SELECT COUNT(*) as total FROM _migrations`
    );
    console.log(`   Migrations applied: ${(counts as any[])[0].total}`);

    await connection.end();
    console.log('\n  Upgrade complete.\n');

  } catch (error) {
    console.error('\n  \u2717 Migration failed:', error);
    if (connection) await connection.end();
    process.exit(1);
  }
}

migrate();
