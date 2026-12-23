// Starts the ApostropheCMS backend for the smoke test on its own database:
// empties that database, creates an admin user, then runs the server until
// Playwright stops it. Run by playwright.config.mjs, not by hand.

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { env } from './env.mjs';

const backend = fileURLToPath(new URL('../../backend/', import.meta.url));

function run(args, { input } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [ 'app', ...args ], {
      cwd: backend,
      env: env.backend,
      stdio: [ input ? 'pipe' : 'ignore', 'inherit', 'inherit' ]
    });
    if (input) {
      child.stdin.end(input);
    }
    child.on('error', reject);
    child.on('exit', code => (code === 0)
      ? resolve()
      : reject(new Error(`node app ${args.join(' ')} exited with ${code}`)));
  });
}

await run([ '@apostrophecms/db:reset' ]);
await run(
  [ '@apostrophecms/user:add', env.username, 'admin' ],
  { input: `${env.password}\n` }
);

const server = spawn(process.execPath, [ 'app' ], {
  cwd: backend,
  env: env.backend,
  stdio: 'inherit'
});
for (const signal of [ 'SIGINT', 'SIGTERM' ]) {
  process.on(signal, () => server.kill(signal));
}
server.on('exit', code => process.exit(code ?? 0));
