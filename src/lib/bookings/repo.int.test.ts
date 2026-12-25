import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { PgBookingRepository } from './repo';
import type { BookingRepository } from './repo';

let container: StartedPostgreSqlContainer;
let pool: Pool;
let repository: BookingRepository;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine')
    .withDatabase('app')
    .withUsername('app')
    .withPassword('app')
    .start();
  pool = new Pool({ connectionString: container.getConnectionUri() });
  const migration = await readFile(join(process.cwd(), 'migrations', '001_bookings.sql'), 'utf8');
  await pool.query(migration);
  repository = new PgBookingRepository(pool);
});

afterEach(async () => {
  await pool.query('TRUNCATE bookings RESTART IDENTITY');
});

afterAll(async () => {
  await pool?.end();
  await container?.stop();
});

describe('PgBookingRepository', () => {
  it('creates bookings and lists them by resource', async () => {
    const created = await repository.create({
      resource: 'vehicle-1',
      start: '2026-10-30T10:00:00.000Z',
      end: '2026-10-30T11:00:00.000Z',
      owner: 'operator-a',
    });

    expect(created).toMatchObject({
      id: 1,
      resource: 'vehicle-1',
      start: '2026-10-30T10:00:00.000Z',
      end: '2026-10-30T11:00:00.000Z',
      owner: 'operator-a',
    });
    expect(await repository.listByResource('vehicle-1')).toEqual([created]);
    expect(await repository.listByResource('vehicle-2')).toEqual([]);
  });

  it('finds overlapping bookings but allows ranges that only touch at an endpoint', async () => {
    await repository.create({
      resource: 'vehicle-1',
      start: '2026-10-30T10:00:00.000Z',
      end: '2026-10-30T11:00:00.000Z',
      owner: 'operator-a',
    });

    expect(await repository.findOverlaps(
      'vehicle-1',
      '2026-10-30T10:30:00.000Z',
      '2026-10-30T11:30:00.000Z',
    )).toHaveLength(1);
    expect(await repository.findOverlaps(
      'vehicle-1',
      '2026-10-30T11:00:00.000Z',
      '2026-10-30T12:00:00.000Z',
    )).toEqual([]);
    await expect(repository.create({
      resource: 'vehicle-1',
      start: '2026-10-30T11:00:00.000Z',
      end: '2026-10-30T12:00:00.000Z',
      owner: 'operator-b',
    })).resolves.toMatchObject({ id: 2 });
  });

  it('deletes a booking and reports whether a row was removed', async () => {
    const booking = await repository.create({
      resource: 'vehicle-1',
      start: '2026-10-30T10:00:00.000Z',
      end: '2026-10-30T11:00:00.000Z',
      owner: 'operator-a',
    });

    await expect(repository.delete(booking.id)).resolves.toBe(true);
    await expect(repository.delete(booking.id)).resolves.toBe(false);
  });
});
