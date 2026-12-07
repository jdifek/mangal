import { execSync } from 'node:child_process';
import {
  mkdirSync,
  existsSync,
  writeFileSync,
  readFileSync,
  readdirSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { createServer } from 'vite';

const DIST = 'dist';

async function main() {
  console.log('1/3 Building client bundle...');
  execSync('npx vite build', { stdio: 'inherit' });

  const assetFiles = readdirSync(join(DIST, 'assets'));

  const jsFile = assetFiles.find(
    (file) => file.startsWith('index-') && file.endsWith('.js')
  );

  const cssFiles = assetFiles.filter(
    (file) => file.startsWith('index-') && file.endsWith('.css')
  );

  if (!jsFile) {
    throw new Error('Production JS bundle not found in dist/assets');
  }

  const assets = {
    js: `assets/${jsFile}`,
    css: cssFiles.map((file) => `assets/${file}`),
  };

  console.log('2/3 Rendering routes to static HTML...');

  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });

  const { buildRoutes } = await server.ssrLoadModule('/src/ssm/routes.ts');
  const { renderRoute } = await server.ssrLoadModule('/scripts/render.ts');

  const routes = buildRoutes();

  try {
    for (const route of routes) {
      const html = await renderRoute(server, route, assets);
      const file = join(DIST, route.path, 'index.html');

      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, html);

      console.log('  +', route.path);
    }

    const base = routes.find((route) => route.path === '/uk/') || routes[0];

    const notFoundHtml = await renderRoute(server, {
      ...base,
      path: '/uk/404/',
      title: 'Сторінку не знайдено — 404 — BORO',
      description: 'Такої сторінки не існує. Перейдіть на головну сторінку BORO.',
      jsonLd: [],
    }, assets);

    writeFileSync(join(DIST, '404.html'), notFoundHtml);
  } finally {
    await server.close();
  }

  console.log('3/3 Writing robots.txt and sitemap.xml...');

  writeFileSync(join(DIST, 'robots.txt'), buildRobots());
  writeFileSync(join(DIST, 'sitemap.xml'), buildSitemap(routes));

  console.log(`Done: ${routes.length} pages generated.`);
}

function buildRobots() {
  return `User-agent: *
Allow: /

Sitemap: https://mangal-burzhuyka.com.ua/sitemap.xml
`;
}

function buildSitemap(routes) {
  const urls = routes
    .map((route) => `  <url><loc>https://mangal-burzhuyka.com.ua${route.path}</loc></url>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
