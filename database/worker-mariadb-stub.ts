function unsupportedMariaDBDriver(): never {
  throw new Error("MariaDB is not configured for this Worker.");
}

export const createConnection = unsupportedMariaDBDriver;
export default { createConnection };