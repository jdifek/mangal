/*
Static site generation (SSG):
1. `vite build` produces the client bundle in dist/assets.
2. This script renders every route from src/ssm/routes.ts to a real
   dist/<path>/index.html with the full HTML inside.
3. robots.txt and sitemap.xml are written into dist/.

Vercel then serves each URL as a real static file — HTTP 200, full text
in the initial HTML, no JS required for Google to read the content.
*/
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createServer } from 'vite';

const DIST = 'dist';

async function main() {
  console.log('1/3 Building client bundle...');
  execSync('npx vite build', { stdio: 'inherit' });

  const assets = existsSync(join(DIST, 'assets'))
    ? readdirSync(join(DIST, 'assets')).filter((f) => f.startsWith('index'))
    : [];

  console.log('2/3 Rendering routes to static HTML...');
  const { buildRoutes } = await import('../src/ssm/routes');
  const { renderRoute } = await import('./render');

  const routes = buildRoutes();
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });

  for (const route of routes) {
    const html = await renderRoute(server, route, assets);
    const file = join(DIST, route.path, 'index.html');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
    console.log('  +', route.path);
  }

  await server.close();

  console.log('3/3 Writing robots.txt and sitemap.xml...');
  writeFileSync(join(DIST, 'robots.txt'), buildRobots());
  writeFileSync(join(DIST, 'sitemap.xml'), buildSitemap(routes));
  // Vercel serves 404.html for unknown paths when configured in vercel.json
  writeFileSync(join(DIST, '404.html'), await renderNotFound(server, assets));

  console.log(`Done: ${routes.length} pages generated.`);
}

async function renderNotFound(server: Awaited<ReturnType<typeof createServer>>, assets: string[]): Promise<string> {
  const { renderRoute } = await import('./render');
  const { buildRoutes } = await import('../src/ssm/routes');
  const base = buildRoutes()[0];
  return renderRoute(server, {
    ...base,
    path: '/404',
    title: 'Сторінку не знайдено — 404 — BORO',
    description: 'Такої сторінки не існує. Перейдіть на головну, щоб переглянути каталог мангалів та буржуєк.',
    jsonLd: [],
  }, assets);
}

function buildRobots(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: https://mangal-burzhuyka.com.ua/sitemap.xml\n`;
}

function buildSitemap(routes: { path: string }[]): string {
  const urls = routes
    .map((r) => `  <url><loc>https://mangal-burzhuyka.com.ua${r.path}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
