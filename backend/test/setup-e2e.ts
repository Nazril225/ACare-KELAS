import 'dotenv/config';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('E2E tests require DATABASE_URL to be set explicitly');
}

let database: string;
try {
  database = decodeURIComponent(new URL(connectionString).pathname.replace(/^\//, ''));
} catch {
  throw new Error('E2E tests require DATABASE_URL to be a valid PostgreSQL URL');
}

if (database !== 'acare_test') {
  throw new Error(
    `E2E tests refuse to run against database "${database}". Only acare_test is allowed.`,
  );
}
