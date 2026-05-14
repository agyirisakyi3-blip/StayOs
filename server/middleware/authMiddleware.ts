import { Request, Response, NextFunction } from 'express';

interface SessionPayload {
  userId: string;
  userName: string;
  role: string;
  timestamp: number;
}

const SESSION_TIMEOUT = 8 * 60 * 60 * 1000;

const ALLOWED_TABLES = new Set([
  'companies', 'rooms', 'bookings', 'guests', 'categories',
  'tasks', 'templates', 'staff', 'feedback', 'emails',
  'notifications', 'conversations', 'menu', 'audit_logs',
  'security_logs',
  'staff_conversations', 'consent_records', 'privacy_requests',
  'retention_policies',
]);

export const authenticateRequest = (req: Request, res: Response, next: NextFunction): void => {
  const sessionHeader = req.headers['x-session-token'] as string | undefined;

  if (!sessionHeader) {
    res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
    return;
  }

  try {
    const decoded = JSON.parse(atob(sessionHeader)) as SessionPayload;

    if (!decoded.userId || !decoded.role || !decoded.timestamp) {
      res.status(401).json({ error: 'Invalid session token', code: 'INVALID_TOKEN' });
      return;
    }

    if (Date.now() - decoded.timestamp > SESSION_TIMEOUT) {
      res.status(401).json({ error: 'Session expired', code: 'SESSION_EXPIRED' });
      return;
    }

    (req as any).session = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Malformed session token', code: 'INVALID_TOKEN' });
  }
};

export const validateTableName = (req: Request, res: Response, next: NextFunction): void => {
  const table = req.params.table as string;
  if (!table || !ALLOWED_TABLES.has(table)) {
    res.status(400).json({ error: `Invalid table: ${table}`, code: 'INVALID_TABLE' });
    return;
  }
  next();
};

export const restrictToRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const session = (req as any).session as SessionPayload;
    if (!session || !roles.includes(session.role)) {
      res.status(403).json({ error: 'Insufficient permissions', code: 'FORBIDDEN' });
      return;
    }
    next();
  };
};

export const refreshSessionToken = (req: Request, res: Response, next: NextFunction): void => {
  const session = (req as any).session as SessionPayload | undefined;
  if (session) {
    const refreshedPayload = {
      ...session,
      timestamp: Date.now(),
    };
    const newToken = Buffer.from(JSON.stringify(refreshedPayload)).toString('base64');
    res.setHeader('X-New-Session-Token', newToken);
  }
  next();
};
