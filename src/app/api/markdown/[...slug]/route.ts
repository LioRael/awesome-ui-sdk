import { resourceDocs } from '../../../../lib/resource-docs';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const view = await resourceDocs.forRequest(request);
  try {
    const body = await view.getMarkdown((await params).slug);
    return body === undefined
      ? new Response('Not found', { status: 404 })
      : new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
  } finally {
    view.dispose();
  }
}
