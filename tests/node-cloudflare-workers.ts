const testDatabaseUrl = process.env.TEST_DATABASE_URL;

export const env = {
  TEST_DATABASE_URL: testDatabaseUrl,
  HYPERDRIVE: testDatabaseUrl
    ? { connectionString: testDatabaseUrl }
    : undefined,
};