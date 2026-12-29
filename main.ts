import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { logger } from "hono/logger";
import { showRoutes } from "hono/dev";
import { trimTrailingSlash } from "hono/trailing-slash";
import accountRoutes from "./routes/account.ts";
import keychainRoutes from "./routes/keychain.ts";
import { addHeadHTML, upgradeHTTPS, type WorkerBindings } from "./middlewares.ts";
import homepageRoutes from "./routes/homepage.ts";
import { db } from "./database/knex.ts";
import householdStaticRoutes from "./routes/household_static.ts";

async function cleanupExpiredNonces() {
  try {
    await db("may_login_nonce").where("expires_at", "<", db.fn.now()).del();
  } catch (error) {
    console.error("Failed to clean up expired nonces:", error);
  }
}

const app = new Hono<{ Bindings: WorkerBindings }>();

// Various browser security/logging middleware
app.use(secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'sha256-faU7yAF8NxuMTNEwVmBz+VcYeIoBQ2EMHW3WaVxCvnk='"],
    imgSrc: ["'self'", "data:"],
  },
}));

app.use(trimTrailingSlash());

app.use(logger());

// Upgrade to HTTPS (unless on localhost)
app.use(upgradeHTTPS(["0.0.0.0", "127.0.0.1", "localhost"]));

// Very basic template that adds some default <head> tags to all static routes
app.use(addHeadHTML());

// All routes go here =============================================

app.route("/api/account", accountRoutes);
app.route("/household", householdStaticRoutes);
app.route("/api/homepage", homepageRoutes);
app.route("/api/keychain", keychainRoutes);

// End API routes =================================================

app.get("*", (c) => {
  const path = c.req.path;
  const assetPath = path.includes(".")
    ? path
    : path === "/"
    ? "/index.html"
    : `${path}.html`;

  return c.env.ASSETS.fetch(new URL(assetPath, c.req.url));
});

showRoutes(app, {
  verbose: true,
});

export default {
  fetch: app.fetch,
  scheduled(_controller, _env, ctx) {
    ctx.waitUntil(cleanupExpiredNonces());
  },
};
