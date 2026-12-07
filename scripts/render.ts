import type { ViteDevServer } from 'vite';
import type { SiteRoute } from '../src/ssm/routes';

const SITE = 'https://mangal-burzhuyka.com.ua';

type Assets = {
  js: string;
  css: string[];
};

export async function renderRoute(
  server: ViteDevServer,
  route: SiteRoute,
  assets: Assets,
): Promise<string> {
  const { render } = (await server.ssrLoadModule('/src/entry-server.tsx')) as {
    render: (path: string) => { html: string };
  };

  const { html } = render(route.path);
  const lang = route.path.startsWith('/ru/') ? 'ru' : 'uk';

  const jsonLd = route.jsonLd
    .map((item) => `<script type="application/ld+json">${JSON.stringify(item)}</script>`)
    .join('\n');

  const cssTags = assets.css
    .map((file) => `<link rel="stylesheet" href="/${file}" />`)
    .join('\n');

  const ogImage = route.image || `${SITE}/favicon.svg`;

  return `<!doctype html>
<html lang="${lang}">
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
  ${cssTags}
  <script type="module" crossorigin src="/${assets.js}"></script>
</head>
<body>
  <div id="root">${html}</div>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
