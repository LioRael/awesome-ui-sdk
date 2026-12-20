import { resourceDocs } from '../../../lib/resource-docs';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (!query || query.length > 200) return Response.json([]);
  const view = await resourceDocs.forRequest(request);
  try {
    const results = await view.search(query, { limit: 16 });
    return Response.json(results.filter(({ route }) => !route.startsWith('/showcase/')).slice(0, 12));
  } finally {
    view.dispose();
  }
}
