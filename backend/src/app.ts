import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import type { PrismaClient } from '@prisma/client';
import { systemClock, type Clock } from './lib/clock';
import { prisma } from './lib/prisma';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { createBookingsController } from './modules/bookings/bookings.controller';
import { createBookingsRouter } from './modules/bookings/bookings.routes';
import { createBookingsService } from './modules/bookings/bookings.service';
import { createEventsController } from './modules/events/events.controller';
import { createEventsRouter } from './modules/events/events.routes';
import { createEventsService } from './modules/events/events.service';

/**
 * Builds the Express application without binding a port,
 * so tests can drive it in-process with Supertest.
 */
export type AppOptions = {
  /** Browser origins allowed by CORS; defaults to CORS_ORIGIN from the environment. */
  corsOrigins?: string[];
  /** Source of the current time; defaults to the system clock. */
  clock?: Clock;
  /** Database client; defaults to the shared Prisma client. */
  db?: PrismaClient;
};

export function createApp(options: AppOptions = {}) {
  env.assertRequired();
  const app = express();
  app.use(cors({ origin: options.corsOrigins ?? env.corsOrigins }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  // Composition root: the only place concrete dependencies are chosen.
  const deps = { db: options.db ?? prisma, clock: options.clock ?? systemClock };
  app.use('/api/events', createEventsRouter(createEventsController(createEventsService(deps))));
  app.use('/api', createBookingsRouter(createBookingsController(createBookingsService(deps))));

  app.use(errorHandler);
  return app;
}

export const app = createApp();
