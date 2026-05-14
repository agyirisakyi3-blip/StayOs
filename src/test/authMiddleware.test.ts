import { authenticateRequest, validateTableName, restrictToRoles } from '../../server/middleware/authMiddleware';
import { Request, Response, NextFunction } from 'express';

function createValidToken(payload?: Partial<{ userId: string; userName: string; role: string; timestamp: number }>): string {
  const data = {
    userId: 'staff-1',
    userName: 'Test User',
    role: 'admin',
    timestamp: Date.now(),
    ...payload,
  };
  return Buffer.from(JSON.stringify(data)).toString('base64');
}

function createMockReqRes() {
  const req = { headers: {}, params: {}, path: '/api/v1/rooms' } as unknown as Request;
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response;
  const next = vi.fn() as NextFunction;
  return { req, res, next };
}

describe('authMiddleware — authenticateRequest', () => {
  it('should return 401 when no token is provided', () => {
    const { req, res, next } = createMockReqRes();
    authenticateRequest(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'AUTH_REQUIRED' }));
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 for malformed token', () => {
    const { req, res, next } = createMockReqRes();
    req.headers['x-session-token'] = 'not-valid-base64!!!';
    authenticateRequest(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_TOKEN' }));
  });

  it('should return 401 for token missing required fields', () => {
    const { req, res, next } = createMockReqRes();
    const token = Buffer.from(JSON.stringify({ foo: 'bar' })).toString('base64');
    req.headers['x-session-token'] = token;
    authenticateRequest(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_TOKEN' }));
  });

  it('should return 401 for expired token', () => {
    const { req, res, next } = createMockReqRes();
    const expiredToken = createValidToken({ timestamp: Date.now() - 9 * 60 * 60 * 1000 });
    req.headers['x-session-token'] = expiredToken;
    authenticateRequest(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'SESSION_EXPIRED' }));
  });

  it('should call next for valid token', () => {
    const { req, res, next } = createMockReqRes();
    const validToken = createValidToken();
    req.headers['x-session-token'] = validToken;
    authenticateRequest(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  it('should attach decoded session to request', () => {
    const { req, res, next } = createMockReqRes();
    const validToken = createValidToken({ userId: 'staff-42', role: 'management' });
    req.headers['x-session-token'] = validToken;
    authenticateRequest(req, res, next);
    expect((req as any).session).toBeDefined();
    expect((req as any).session.userId).toBe('staff-42');
    expect((req as any).session.role).toBe('management');
  });
});

describe('authMiddleware — validateTableName', () => {
  it('should return 400 for invalid table name', () => {
    const { req, res, next } = createMockReqRes();
    req.params = { table: 'hackers_table' };
    validateTableName(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'INVALID_TABLE' }));
  });

  it('should return 400 for empty table name', () => {
    const { req, res, next } = createMockReqRes();
    req.params = { table: '' };
    validateTableName(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('should call next for valid table name', () => {
    const { req, res, next } = createMockReqRes();
    req.params = { table: 'rooms' };
    validateTableName(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  it('should accept all allowed table names', () => {
    const allowed = ['rooms', 'bookings', 'guests', 'staff', 'staff_conversations', 'audit_logs'];
    allowed.forEach(table => {
      const { req, res, next } = createMockReqRes();
      req.params = { table };
      validateTableName(req, res, next);
      expect(next).toHaveBeenCalled();
      vi.clearAllMocks();
    });
  });
});

describe('authMiddleware — restrictToRoles', () => {
  it('should allow user with matching role', () => {
    const { req, res, next } = createMockReqRes();
    (req as any).session = { userId: 'staff-1', role: 'admin' };
    const middleware = restrictToRoles('admin', 'management');
    middleware(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  it('should return 403 for user without required role', () => {
    const { req, res, next } = createMockReqRes();
    (req as any).session = { userId: 'staff-1', role: 'front_desk' };
    const middleware = restrictToRoles('admin', 'management');
    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'FORBIDDEN' }));
  });

  it('should return 403 when no session exists', () => {
    const { req, res, next } = createMockReqRes();
    const middleware = restrictToRoles('admin');
    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
