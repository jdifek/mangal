/*
Renders a single route on the server using the Vite dev server's SSR module
loader, producing a full HTML document with real content inside (no client JS
required to read the text). The same SPA then hydrates in the browser.
*/
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { ViteDevServer } from 'vite';
import type { SiteRoute } from '../src/ssm/routes';

const SITE = 'https://mangal-burzhuyka.com.ua';

export async function renderRoute(server: ViteDevServer, route: SiteRoute, assets: string[]): Promise<string> {
  const { render } = (await server.ssrLoadModule('/src/entry-server.tsx')) as {
    render: (path: string) => { html: string };
  };
  const { html } = render(route.path);

  const ogImage = route.image || `${SITE}/favicon.svg`;
  const jsonLd = route.jsonLd.map((d) => `<script type="application/ld+json">${JSON.stringify(d)}</script>`).join('\n    ');
  const assetTags = assets
    .map((a) => (a.endsWith('.css') ? `<link rel="stylesheet" href="/${a}" />` : ''))
    .filter(Boolean)
    .join('\n    ');

  return `<!doctype html>
<html lang="uk">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(route.title)}</title>
    <meta name="description" content="${escapeHtml(route.description)}" />
    <link rel="canonical" href="${SITE}${route.path}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Mangal BORO" />
    <meta property="og:title" content="${escapeHtml(route.title)}" />
    <meta property="og:description" content="${escapeHtml(route.description)}" />
    <meta property="og:url" content="${SITE}${route.path}" />
    <meta property="og:image" content="${ogImage}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
    ${jsonLd}
${assetTags}
    <script type="module" src="/src/main.tsx"></script>
  </head>
  <body>
    <div id="root">${html}</div>
  </body>
</html>
`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
