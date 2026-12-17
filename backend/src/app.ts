import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { apiRateLimiter } from './middleware/rateLimit.middleware';
import activitiesRoutes from './modules/activities/activities.routes';
import aiRoutes from './modules/ai/ai.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import authRoutes from './modules/auth/auth.routes';
import chatRoutes from './modules/chat/chat.routes';
import emailRoutes from './modules/email/email.routes';
import integrationsRoutes from './modules/integrations/integrations.routes';
import leadsRoutes from './modules/leads/leads.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import organizationsRoutes from './modules/organizations/organizations.routes';
import paymentsRoutes from './modules/payments/payments.routes';
import pipelineRoutes from './modules/pipeline/pipeline.routes';
import subscriptionsRoutes from './modules/subscriptions/subscriptions.routes';
import tasksRoutes from './modules/tasks/tasks.routes';
import usersRoutes from './modules/users/users.routes';
import whatsappRoutes from './modules/whatsapp/whatsapp.routes';
import { sanitizeInput } from './utils/sanitize';

export const createApp = () => {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  if (!env.isTest) {
    app.use(morgan('dev'));
  }

  // Preserve raw body for cryptographic webhook verification (Stripe/Razorpay/Meta)
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as Request).rawBody = buf;
      },
    })
  );

  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  // Sanitize incoming JSON bodies against MongoDB operator injection
  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeInput(req.body);
    }
    next();
  });

  app.use('/api', apiRateLimiter);

  // Serve uploaded logos safely
  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), env.uploadDir))
  );

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: 'LeadFlow AI API is healthy',
      data: {
        status: 'ok',
        environment: env.nodeEnv,
        timestamp: new Date().toISOString(),
      },
    });
  });

  // Swagger / OpenAPI Documentation
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/api-docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  // API v1 Routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/organizations', organizationsRoutes);
  app.use('/api/v1/leads', leadsRoutes);
  app.use('/api/v1/activities', activitiesRoutes);
  app.use('/api/v1/pipeline', pipelineRoutes);
  app.use('/api/v1/tasks', tasksRoutes);
  app.use('/api/v1/ai', aiRoutes);
  app.use('/api/v1/email', emailRoutes);
  app.use('/api/v1/whatsapp', whatsappRoutes);
  app.use('/api/v1/chat', chatRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/subscriptions', subscriptionsRoutes);
  app.use('/api/v1/payments', paymentsRoutes);
  app.use('/api/v1/integrations', integrationsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
