import { pool } from '@/lib/db';
import { PgBookingRepository } from './repo';
import { createBookingService } from './service';

export const bookingService = createBookingService(new PgBookingRepository(pool));
