import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { isAllowedOrigin } from './config/env.js';
import { attachUser } from './middleware/auth.js';
import { originGuard, securityHeaders } from './middleware/security.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { HttpError } from './utils/http.js';
import routes from './routes/index.js';

const app = express();

app.disable('x-powered-by');

app.use(cors({
  origin(origin, callback) {
    // Non-browser tools send no Origin header; dev builds allow any localhost/LAN origin.
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(new HttpError(403, 'Origin not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  optionsSuccessStatus: 204,
}));

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(securityHeaders);
app.use(originGuard);

// Attaches req.user when a valid JWT cookie or bearer token is present.
app.use('/api', attachUser);

app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
