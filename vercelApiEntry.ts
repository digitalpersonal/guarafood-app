import type { IncomingMessage, ServerResponse } from "http";
import { createApiApp } from "./apiApp";

let cachedApp: ReturnType<typeof createApiApp> | null = null;

async function handler(
  req: IncomingMessage & { url?: string; originalUrl?: string; query?: Record<string, any> },
  res: ServerResponse
) {
  try {
    const parsedUrl = new URL(req.url || "/", "http://localhost");
    const apiPathParam =
      parsedUrl.searchParams.get("__api_path") ??
      (typeof req.query?.__api_path === "string" ? req.query.__api_path : undefined);

    if (apiPathParam !== undefined && apiPathParam !== null) {
      parsedUrl.searchParams.delete("__api_path");
      const remainingQs = parsedUrl.searchParams.toString();
      const normalizedPath = `/api/${String(apiPathParam).replace(/^\/+/, "")}`;
      const nextUrl = remainingQs ? `${normalizedPath}?${remainingQs}` : normalizedPath;
      req.url = nextUrl;
      req.originalUrl = nextUrl;
    }

    if (!cachedApp) {
      cachedApp = createApiApp();
    }

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const done = (err?: any) => {
        if (settled) return;
        settled = true;
        if (err) reject(err);
        else resolve();
      };
      res.once("finish", () => done());
      res.once("close", () => done());
      (cachedApp as any)(req, res, (err?: any) => {
        done(err);
      });
    });
  } catch (err: any) {
    console.error("[Vercel API Handler Error]:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ success: false, error: err?.message || "Erro interno na API." }));
    }
  }
}

export default handler;
