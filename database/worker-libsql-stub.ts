export default class UnsupportedLibsql {
  constructor() {
    throw new Error("LibSQL is only available in the Deno test runtime.");
  }
}