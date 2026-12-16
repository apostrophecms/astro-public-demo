// Settings shared by the smoke test's servers and the test itself.
//
// SMOKE_DB_URI picks the database. It is emptied on every run, so never point
// it at a database you care about. The default is a MongoDB database of its
// own; sqlite:// and postgres:// URIs work too.

const dbUri = process.env.SMOKE_DB_URI ||
  'mongodb://localhost:27017/astro-public-demo-smoke';
const frontKey = 'smoke-test';

// The servers get none of the shell's APOS_* settings, such as a developer's
// own database or external front key, only the ones the smoke test sets
function cleanEnv(extra) {
  return {
    ...Object.fromEntries(
      Object.entries(process.env).filter(([ name ]) => !name.startsWith('APOS_'))
    ),
    ...extra
  };
}

export const env = {
  username: 'smoke-admin',
  password: 'smoke-test-password',
  backend: cleanEnv({
    APOS_DB_URI: dbUri,
    APOS_EXTERNAL_FRONT_KEY: frontKey,
    APOS_BASE_URL: 'http://localhost:4321',
    // Rebuild the admin UI on every run, so it always matches the
    // apostrophe package installed or linked right now
    APOS_DEV: '1'
  }),
  frontend: cleanEnv({
    APOS_EXTERNAL_FRONT_KEY: frontKey
  })
};
