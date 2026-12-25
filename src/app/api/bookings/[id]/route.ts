import { z } from 'zod';
import { bookingService } from '@/lib/bookings/runtime';
import { databaseUnavailableResponse, isDatabaseUnavailable } from '@/lib/db-errors';

const idSchema = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return new Response(null, { status: 404 });
  }

  try {
    const deleted = await bookingService.delete(parsedId.data);
    return new Response(null, { status: deleted ? 204 : 404 });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailableResponse();
    throw error;
  }
}
