import tailwindcss from '@tailwindcss/postcss';
import vinext from 'vinext';
import { defineConfig } from 'vite';
import { sites } from './scripts/vite/sites-vite-plugin';

const LOCAL_DATABASE_ID = '00000000-0000-4000-8000-000000000000';

const localBindingConfig = {
  main: 'vinext/server/fetch-handler',
  compatibility_flags: ['nodejs_compat'],
  d1_databases: [
    {
      binding: 'DB',
      database_name: 'kinetic-youth-local',
      database_id: LOCAL_DATABASE_ID,
    },
  ],
};

export default defineConfig(async () => {
  process.env.WRANGLER_WRITE_LOGS ??= 'false';
  process.env.WRANGLER_LOG_PATH ??= '.wrangler/logs';
  process.env.MINIFLARE_REGISTRY_PATH ??= '.wrangler/registry';

  const { cloudflare } = await import('@cloudflare/vite-plugin');
  const standalone = process.env.KY_DEPLOY_TARGET === 'standalone';

  return {
    // Export-only workbook APIs use ExcelJS's browser bundle. This keeps file
    // system / S3 ZIP readers out of the Worker while preserving XLSX output.
    resolve: {
      alias: [
        { find: /^exceljs$/, replacement: 'exceljs/dist/exceljs.min.js' },
      ],
    },
    css: { postcss: { plugins: [tailwindcss()] } },
    plugins: [
      vinext(),
      ...(!standalone ? [sites()] : []),
      cloudflare({
        viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
        ...(standalone
          ? { configPath: 'wrangler.production.jsonc' }
          : { config: localBindingConfig }),
      }),
    ],
  };
});
