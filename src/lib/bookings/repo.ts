import type { Pool } from 'pg';

export interface Booking {
  id: number;
  resource: string;
  start: string;
  end: string;
  owner: string;
  createdAt: string;
}

export interface NewBooking {
  resource: string;
  start: string;
  end: string;
  owner: string;
}

export interface BookingRepository {
  create(input: NewBooking): Promise<Booking>;
  findOverlaps(resource: string, start: string, end: string): Promise<Booking[]>;
  listByResource(resource: string): Promise<Booking[]>;
  delete(id: number): Promise<boolean>;
}

interface BookingRow {
  id: number;
  resource: string;
  start: Date | string;
  end: Date | string;
  owner: string;
  createdAt: Date | string;
}

const BOOKING_COLUMNS = `
  id,
  resource,
  lower(during) AS start,
  upper(during) AS end,
  owner,
  created_at AS "createdAt"
`;

function mapBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    resource: row.resource,
    start: new Date(row.start).toISOString(),
    end: new Date(row.end).toISOString(),
    owner: row.owner,
    createdAt: new Date(row.createdAt).toISOString(),
  };
}

export class PgBookingRepository implements BookingRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: NewBooking): Promise<Booking> {
    const result = await this.pool.query<BookingRow>(
      `INSERT INTO bookings (resource, during, owner)
       VALUES ($1, tstzrange($2::timestamptz, $3::timestamptz, '[)'), $4)
       RETURNING ${BOOKING_COLUMNS}`,
      [input.resource, input.start, input.end, input.owner],
    );
    const row = result.rows[0];
    if (!row) throw new Error('Booking insert returned no row');
    return mapBooking(row);
  }

  async findOverlaps(resource: string, start: string, end: string): Promise<Booking[]> {
    const result = await this.pool.query<BookingRow>(
      `SELECT ${BOOKING_COLUMNS}
       FROM bookings
       WHERE resource = $1
         AND during && tstzrange($2::timestamptz, $3::timestamptz, '[)')
       ORDER BY lower(during), id`,
      [resource, start, end],
    );
    return result.rows.map(mapBooking);
  }

  async listByResource(resource: string): Promise<Booking[]> {
    const result = await this.pool.query<BookingRow>(
      `SELECT ${BOOKING_COLUMNS}
       FROM bookings
       WHERE resource = $1
       ORDER BY lower(during), id`,
      [resource],
    );
    return result.rows.map(mapBooking);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM bookings WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
