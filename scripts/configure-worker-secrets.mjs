import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
const configuration = process.argv[2];
if (!configuration) throw new Error('Provide the Worker configuration path.');
if (process.stdin.isTTY) process.stdin.setRawMode(true);
process.stdin.setEncoding('utf8');
process.stdout.write('Ready for runtime configuration JSON on hidden stdin.\n');
let input = '';
process.stdin.on('data', (chunk) => {
  input += chunk;
  if (!input.includes('\n')) return;
  process.stdin.removeAllListeners('data');
  process.stdin.pause();
  let values;
  try {
    values = JSON.parse(input.trim());
  } catch {
    process.stderr.write('Invalid runtime configuration.\n');
    process.exit(1);
  }
  if (
    !values ||
    typeof values !== 'object' ||
    Array.isArray(values) ||
    !Object.values(values).every((value) => typeof value === 'string')
  )
    throw new Error('Provide string values.');
  const command = spawn(
    process.execPath,
    [
      resolve('node_modules/wrangler/bin/wrangler.js'),
      'secret',
      'bulk',
      '--config',
      configuration,
    ],
    {
      stdio: ['pipe', 'inherit', 'inherit'],
      env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
    },
  );
  command.stdin.end(JSON.stringify(values));
  input = '';
  values = null;
  command.on('close', (code) => process.exit(code ?? 1));
});
