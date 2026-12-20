import { appendResourceDetails } from '../../../../lib/resource-markdown';
import { resources } from '../../../../lib/resource-content';
import { resourceDocs } from '../../../../lib/resource-docs';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const view = await resourceDocs.forRequest(request);
  try {
    const { slug } = await params;
    const body = await view.getMarkdown(slug);
    const entry = slug.length === 2 && slug[0] === 'resources'
      ? resources.find(({ id }) => id === slug[1])
      : undefined;
    return body === undefined
      ? new Response('Not found', { status: 404 })
      : new Response(entry ? appendResourceDetails(body, entry) : body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
  } finally {
    view.dispose();
  }
}
