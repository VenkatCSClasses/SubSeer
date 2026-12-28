import { createMiddleware } from "hono/factory";

export type WorkerBindings = {
  ASSETS: {
    fetch(request: Request | URL | string): Promise<Response>;
  };
  DATABASE_URL?: string;
  HYPERDRIVE?: { connectionString: string };
};

export const upgradeHTTPS = (exclude?: Array<string>) =>
  createMiddleware(async (c, next) => {
    const url = new URL(c.req.url);
    if (exclude?.includes(url.hostname) || url.protocol === "https:") {
      await next();
    } else {
      url.protocol = "https:";
      return c.redirect(url.href, 302);
    }
  });

export const addHeadHTML = () =>
  createMiddleware<{ Bindings: WorkerBindings }>(async (c, next) => {
    await next();

    if (c.res.ok) {
      const headResponse = await c.env.ASSETS.fetch(
        new URL("/head.html", c.req.url),
      );
      if (!headResponse.ok) return;

      const headHTMLString = await headResponse.text();
      const originalBody = await c.res.text();
      const transformedBody = originalBody.replace(
        "<!-- INSERT_HEAD_HTML -->",
        headHTMLString,
      );

      // 4. Overwrite the response with the new transformed content
      c.res = new Response(transformedBody, c.res);
    }
  });
