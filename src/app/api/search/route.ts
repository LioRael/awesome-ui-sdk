import { resourceDocs } from '../../../lib/resource-docs';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (!query || query.length > 200) return Response.json([]);
  const view = await resourceDocs.forRequest(request);
  try {
    return Response.json(await view.search(query, { limit: 12 }));
  } finally {
    view.dispose();
  }
}
