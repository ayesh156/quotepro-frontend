import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined>; cwd: () => string };

/**
 * Vite plugin for Demo Mode subpath handling:
 * 1. Redirects `/` and `/demo/quote-pro` (without trailing slash) to `/demo/quote-pro/`
 *    before Vite's base middleware runs so no base-URL warning screen appears locally.
 * 2. Rewrites `<title>` in `index.html` to the Sentinel Vision / QuotePro Live Demo title.
 */
function demoSubpathPlugin(isDemo: boolean, demoBase: string): Plugin {
  const noSlash = demoBase.replace(/\/+$/, '');

  const attachRedirect = (middlewares: Connect.Server) => {
    if (!isDemo) return;
    middlewares.use((req, res, next) => {
      const reqUrl = (req as { url?: string }).url;
      const url = reqUrl?.split('?')[0];
      if (url === '/' || url === noSlash) {
        const qs = reqUrl && reqUrl.includes('?') ? reqUrl.slice(reqUrl.indexOf('?')) : '';
        res.statusCode = 302;
        res.setHeader('Location', `${demoBase}${qs}`);
        res.end();
        return;
      }
      next();
    });
  };

  return {
    name: 'quotepro-demo-subpath',
    configureServer(server) {
      attachRedirect(server.middlewares);
    },
    configurePreviewServer(server) {
      attachRedirect(server.middlewares);
    },
    transformIndexHtml(html) {
      if (!isDemo) return html;
      return html.replace(
        /<title>[\s\S]*?<\/title>/i,
        '<title>Sentinel Vision — CCTV &amp; Security Solutions | QuotePro Live Demo</title>',
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isDemo = (env.VITE_DEMO_MODE ?? process.env.VITE_DEMO_MODE) === 'true';
  const rawSubpath = (env.VITE_DEMO_SUBPATH ?? process.env.VITE_DEMO_SUBPATH ?? '/demo/quote-pro').trim() || '/demo/quote-pro';
  const demoBase = `/${rawSubpath.replace(/^\/+|\/+$/g, '')}/`;
  const base = isDemo ? demoBase : '/';

  return {
    base,
    plugins: [react(), demoSubpathPlugin(isDemo, demoBase)],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/react-router-dom/') ||
              id.includes('/node_modules/react-router/') ||
              id.includes('/node_modules/@remix-run/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('/node_modules/lucide-react/')) {
              return 'icons-vendor';
            }
            return undefined;
          },
        },
      },
    },
  };
});
