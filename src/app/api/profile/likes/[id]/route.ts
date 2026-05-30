import type { ProfileDeleteResponse } from '@/types/profile';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  const response: ProfileDeleteResponse = { deletedId: id };
  return Response.json(response);
}
