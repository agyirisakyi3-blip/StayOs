import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
dotenv.config({ path: '.env.local' });
import { dbService } from '../services/mysqlDbService.js';
import { emailService } from '../services/emailService.js';
import { smsService } from '../services/smsService.js';
import { v4 as uuidv4 } from 'uuid';
import { authenticateRequest, validateTableName, refreshSessionToken } from './middleware/authMiddleware.js';

// --- Environment Validation ---
const REQUIRED_ENV = ['VITE_DB_HOST', 'VITE_DB_USER', 'VITE_DB_NAME'];
const missingEnv = REQUIRED_ENV.filter(env => !process.env[env]);
if (missingEnv.length > 0) {
    console.error(`Missing required environment variables: ${missingEnv.join(', ')}`);
    process.exit(1);
}

const app = express();
const server = http.createServer(app);
const port = 3001;

// --- Security Middleware ---
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "https://cdn.tailwindcss.com", "'unsafe-inline'"],
            styleSrc: ["'self'", "https://fonts.googleapis.com", "'unsafe-inline'"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https://picsum.photos", "https://images.unsplash.com"],
            connectSrc: ["'self'", "http://localhost:3001"],
            frameSrc: ["'none'"],
            objectSrc: ["'none'"],
        },
    },
    crossOriginEmbedderPolicy: false,
}));

app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Session-Token', 'X-CSRF-Token'],
    credentials: true,
}));

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// --- Socket.IO (Real-time Staff Messaging) ---
const io = new SocketIOServer(server, {
    cors: {
        origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
        methods: ['GET', 'POST'],
        credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
});

const SESSION_TIMEOUT = 8 * 60 * 60 * 1000;

io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
        return next(new Error('Authentication required'));
    }
    try {
        const decoded = JSON.parse(atob(token));
        if (!decoded.userId || !decoded.role || !decoded.timestamp) {
            return next(new Error('Invalid session token'));
        }
        if (Date.now() - decoded.timestamp > SESSION_TIMEOUT) {
            return next(new Error('Session expired'));
        }
        (socket as any).session = decoded;
        next();
    } catch {
        next(new Error('Malformed session token'));
    }
});

io.on('connection', (socket) => {
    const session = (socket as any).session;
    console.log(`[Socket] ${session.userName} connected`);

    socket.on('join:conversation', ({ conversationId }: { conversationId: string }) => {
        if (!conversationId) return;
        socket.join(`conv:${conversationId}`);
        socket.to(`conv:${conversationId}`).emit('presence:update', {
            conversationId,
            userId: session.userId,
            online: true,
        });
    });

    socket.on('leave:conversation', ({ conversationId }: { conversationId: string }) => {
        if (!conversationId) return;
        socket.leave(`conv:${conversationId}`);
        socket.to(`conv:${conversationId}`).emit('presence:update', {
            conversationId,
            userId: session.userId,
            online: false,
        });
    });

    socket.on('message:send', async ({ conversationId, message }: { conversationId: string; message: any }) => {
        if (!conversationId || !message) return;

        const enriched = {
            ...message,
            id: message.id || uuidv4(),
            timestamp: message.timestamp || new Date().toISOString(),
        };

        io.to(`conv:${conversationId}`).emit('message:new', {
            conversationId,
            message: enriched,
        });

        try {
            const existing = await dbService.getAll('staff_conversations');
            const conv = (existing as any[]).find((c: any) => c.id === conversationId);
            if (conv) {
                const updatedConv = {
                    ...conv,
                    messages: [...(conv.messages || []), enriched],
                    lastMessage: enriched.text,
                    lastTimestamp: enriched.timestamp,
                };
                await dbService.update('staff_conversations', conversationId, updatedConv);
            }
        } catch {
            // silent — persistence failure shouldn't break real-time delivery
        }
    });

    socket.on('disconnect', () => {
        console.log(`[Socket] ${session.userName} disconnected`);
    });
});

// --- Rate Limiting ---
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many login attempts. Please try again later.' }
});

app.use('/api/', globalLimiter);

// --- Security Event Logging ---
const logSecurityEvent = async (event: string, details: any) => {
    try {
        await fetch('http://localhost:3001/api/security_logs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: uuidv4(),
                event,
                details: JSON.stringify(details),
                timestamp: new Date().toISOString(),
                severity: details.severity || 'info',
            }),
        });
    } catch {
        // silent fail — security logging should never crash the app
    }
};

// --- Error Handling Utility ---
class APIError extends Error {
    constructor(public message: string, public statusCode: number = 500) {
        super(message);
    }
}

const getSingleQueryParam = (val: unknown): string | undefined => {
  if (typeof val === 'string') return val;
  if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'string') return val[0];
  return undefined;
};

const asyncHandler = (fn: any) => (req: express.Request, res: express.Response, next: express.NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

// --- Login Endpoint (No auth required, but rate limited) ---
app.post('/api/auth/login', authLimiter, asyncHandler(async (req: express.Request, res: express.Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
        throw new APIError('Email and password required', 400);
    }

    const sanitizedEmail = (email as string).trim().toLowerCase().replace(/[<>'"&]/g, '');
    if (!sanitizedEmail) {
        throw new APIError('Invalid email format', 400);
    }

    try {
        const staff = await dbService.getAll('staff');
        const user = (staff as any[]).find((s: any) => s.email?.toLowerCase() === sanitizedEmail);

        if (!user) {
            await logSecurityEvent('LOGIN_FAILED', { email: sanitizedEmail, reason: 'user_not_found', ip: req.ip, severity: 'warning' });
            throw new APIError('Invalid credentials', 401);
        }

        const sessionPayload = {
            userId: user.id,
            userName: user.name,
            role: user.permissionRole || user.role,
            timestamp: Date.now(),
        };

        const token = Buffer.from(JSON.stringify(sessionPayload)).toString('base64');

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                permissionRole: user.permissionRole,
                department: user.department,
                avatar: user.avatar,
                phone: user.phone,
            },
        });
    } catch (error) {
        if (error instanceof APIError) throw error;
        throw new APIError('Authentication service unavailable', 503);
    }
}));

// --- Protected API Routes ---
const v1Router = express.Router();

v1Router.use(authenticateRequest);
v1Router.use(validateTableName);
v1Router.use(refreshSessionToken);

// GET All
v1Router.get('/:table', asyncHandler(async (req: express.Request, res: express.Response) => {
    const table = req.params.table as any;
    const companyId = getSingleQueryParam(req.query.companyId);
    const results = await dbService.getAll(table, companyId);
    res.json(results);
}));

// GET By ID
v1Router.get('/:table/:id', asyncHandler(async (req: express.Request, res: express.Response) => {
    const table = req.params.table as any;
    const id = req.params.id as string;
    const companyId = getSingleQueryParam(req.query.companyId);

    const result = await dbService.getById(table, id, companyId);
    if (!result) {
        throw new APIError('Item not found', 404);
    }
    res.json(result);
}));

// CREATE
v1Router.post('/:table', asyncHandler(async (req: express.Request, res: express.Response) => {
    const table = req.params.table as any;
    const item = req.body;
    const companyId = getSingleQueryParam(req.query.companyId);

    const result = await dbService.create(table, item, companyId);
    res.status(201).json(result);
}));

// UPDATE
v1Router.put('/:table/:id', asyncHandler(async (req: express.Request, res: express.Response) => {
    const table = req.params.table as any;
    const id = req.params.id as string;
    const updates = req.body;
    const companyId = getSingleQueryParam(req.query.companyId);

    const result = await dbService.update(table, id, updates, companyId);
    res.json(result);
}));

// DELETE
v1Router.delete('/:table/:id', asyncHandler(async (req: express.Request, res: express.Response) => {
    const table = req.params.table as any;
    const id = req.params.id as string;

    await dbService.delete(table, id);
    res.json({ success: true });
}));

// --- Sync & Queued Data Endpoints ---
v1Router.post('/sync/bookings', asyncHandler(async (req: express.Request, res: express.Response) => {
    const booking = req.body;
    const companyId = getSingleQueryParam(req.query.companyId);

    if (!booking.roomId || !booking.checkIn || !booking.checkOut) {
        throw new APIError('Missing required booking fields', 400);
    }

    const hasConflict = await dbService.checkConflict(booking.roomId, booking.checkIn, booking.checkOut);
    if (hasConflict) {
        return res.status(409).json({
            error: 'Double booking detected',
            conflict: true,
            message: 'The selected room is already booked for these dates.'
        });
    }

    if (!booking.status) {
        booking.status = 'queued';
    }

    const result = await dbService.create('bookings', booking, companyId);
    res.status(201).json(result);
}));

v1Router.post('/sync/bookings/:id/confirm', asyncHandler(async (req: express.Request, res: express.Response) => {
    const id = req.params.id as string;

    try {
        const result = await dbService.confirmBooking(id);
        res.json({ success: true, message: 'Booking confirmed successfully', booking: result });
    } catch (error: any) {
        throw new APIError(error.message, 400);
    }
}));

v1Router.post('/sync/payments', asyncHandler(async (req: express.Request, res: express.Response) => {
    const payment = req.body;

    if (!payment.bookingId || !payment.amount) {
        throw new APIError('Missing required payment fields', 400);
    }

    try {
        const result = await dbService.processQueuedPayment(payment);
        res.status(201).json(result);
    } catch (error: any) {
        throw new APIError(error.message, 400);
    }
}));

// --- Email Endpoints ---
v1Router.post('/email/booking-confirmation', asyncHandler(async (req: express.Request, res: express.Response) => {
  const { booking, guest, room, category } = req.body;

  if (!booking || !guest || !room || !category) {
    throw new APIError('Missing required email data', 400);
  }

  try {
    const emailOptions = emailService.generateBookingConfirmationEmail(booking, guest, room, category);
    const success = await emailService.sendEmail(emailOptions);
    if (success) {
      res.json({ success: true, message: 'Confirmation email sent successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to send confirmation email' });
    }
  } catch (error) {
    console.error('Email sending error:', error);
    res.status(500).json({ success: false, message: 'Email service error' });
  }
}));

v1Router.post('/email/food-order-confirmation', asyncHandler(async (req: express.Request, res: express.Response) => {
  const { order, guest, room } = req.body;

  if (!order || !guest || !room) {
    throw new APIError('Missing required email data', 400);
  }

  try {
    const emailOptions = emailService.generateFoodOrderConfirmationEmail(order, guest, room);
    const success = await emailService.sendEmail(emailOptions);
    if (success) {
      res.json({ success: true, message: 'Food order confirmation email sent successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to send food order confirmation email' });
    }
  } catch (error) {
    console.error('Email sending error:', error);
    res.status(500).json({ success: false, message: 'Email service error' });
  }
}));

// --- SMS Endpoints ---
v1Router.post('/sms/booking-confirmation', asyncHandler(async (req: express.Request, res: express.Response) => {
  const { booking, guest, room, category } = req.body;
  if (!booking || !guest || !room || !category) throw new APIError('Missing required SMS data', 400);

  try {
    const smsOptions = smsService.generateBookingConfirmationSMS(booking, guest, room);
    const success = await smsService.sendSMS(smsOptions);
    if (success) {
      res.json({ success: true, message: 'Booking confirmation SMS sent successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to send booking confirmation SMS' });
    }
  } catch (error) {
    console.error('SMS sending error:', error);
    res.status(500).json({ success: false, message: 'SMS service error' });
  }
}));

v1Router.post('/sms/food-order-confirmation', asyncHandler(async (req: express.Request, res: express.Response) => {
  const { order, guest, room } = req.body;
  if (!order || !guest || !room) throw new APIError('Missing required SMS data', 400);

  try {
    const smsOptions = smsService.generateFoodOrderConfirmationSMS(order, guest, room);
    const success = await smsService.sendSMS(smsOptions);
    if (success) {
      res.json({ success: true, message: 'Food order confirmation SMS sent successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to send food order confirmation SMS' });
    }
  } catch (error) {
    console.error('SMS sending error:', error);
    res.status(500).json({ success: false, message: 'SMS service error' });
  }
}));

v1Router.post('/sms/room-ready', asyncHandler(async (req: express.Request, res: express.Response) => {
  const { booking, guest, room } = req.body;
  if (!booking || !guest || !room) throw new APIError('Missing required SMS data', 400);

  try {
    const smsOptions = smsService.generateRoomReadySMS(booking, guest, room);
    const success = await smsService.sendSMS(smsOptions);
    if (success) {
      res.json({ success: true, message: 'Room ready SMS sent successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to send room ready SMS' });
    }
  } catch (error) {
    console.error('SMS sending error:', error);
    res.status(500).json({ success: false, message: 'SMS service error' });
  }
}));

v1Router.post('/sms/checkout-reminder', asyncHandler(async (req: express.Request, res: express.Response) => {
  const { booking, guest, room } = req.body;
  if (!booking || !guest || !room) throw new APIError('Missing required SMS data', 400);

  try {
    const smsOptions = smsService.generateCheckoutReminderSMS(booking, guest, room);
    const success = await smsService.sendSMS(smsOptions);
    if (success) {
      res.json({ success: true, message: 'Checkout reminder SMS sent successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to send checkout reminder SMS' });
    }
  } catch (error) {
    console.error('SMS sending error:', error);
    res.status(500).json({ success: false, message: 'SMS service error' });
  }
}));

// Mount API Versions
app.use('/api/v1', v1Router);
app.use('/api', v1Router);

// --- Serve React App (Production only) ---
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
  });
}

// --- Centralized Error Handling ---
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(`[Error] ${err.message}`);
    const statusCode = err instanceof APIError ? err.statusCode : 500;
    const message = statusCode === 500 ? 'Internal Server Error' : err.message;

    if (statusCode === 401 || statusCode === 403) {
        logSecurityEvent('API_ACCESS_DENIED', {
            path: req.path,
            method: req.method,
            ip: req.ip,
            statusCode,
            severity: 'warning',
        });
    }

    res.status(statusCode).json({
        error: message,
        ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
    });
});

// Start Server
server.listen(port, () => {
    console.log(`API Server running on port ${port}`);
});
