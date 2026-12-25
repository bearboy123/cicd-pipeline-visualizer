import { z } from 'zod';
import { bookingService } from '@/lib/bookings/runtime';
import { databaseUnavailableResponse, isDatabaseUnavailable } from '@/lib/db-errors';

const createBookingSchema = z.object({
  resource: z.string().trim().min(1).max(200),
  start: z.string().min(1),
  end: z.string().min(1),
  owner: z.string().trim().min(1).max(200),
});
const resourceSchema = z.string().trim().min(1).max(200);

export async function GET(request: Request): Promise<Response> {
  const resource = resourceSchema.safeParse(new URL(request.url).searchParams.get('resource'));
  if (!resource.success) {
    return Response.json({ error: 'A valid resource query is required.' }, { status: 400 });
  }

  try {
    return Response.json(await bookingService.listByResource(resource.data));
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailableResponse();
    throw error;
  }
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const input = createBookingSchema.safeParse(body);
  if (!input.success) {
    return Response.json({ error: 'Invalid booking data.' }, { status: 400 });
  }

  let result: Awaited<ReturnType<typeof bookingService.reserve>>;
  try {
    result = await bookingService.reserve(
      input.data.resource,
      input.data.start,
      input.data.end,
      input.data.owner,
    );
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailableResponse();
    throw error;
  }
  if (!result.ok) {
    return Response.json(
      { error: result.message },
      { status: result.reason === 'overlap' ? 409 : 400 },
    );
  }

  return Response.json(result.booking, { status: 201 });
}
