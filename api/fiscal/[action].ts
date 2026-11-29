import type { IncomingMessage, ServerResponse } from "http";
import {
  handleCancelNfe,
  handleConsultNfe,
  handleDownloadXml,
  handleEmitNfe,
  handleFiscalExport,
  handleFiscalWebhook,
  handleTestFocusToken,
} from "../../fiscalServiceBackend";

type VercelLikeReq = IncomingMessage & {
  url?: string;
  body?: any;
  query?: Record<string, string | string[] | undefined>;
  readableEnded?: boolean;
};

const sendJson = (res: ServerResponse, status: number, payload: Record<string, any>) => {
  if (res.headersSent) return;
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
};

const readJsonBody = async (req: VercelLikeReq): Promise<any> => {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") {
      try {
        return req.body.trim() ? JSON.parse(req.body) : {};
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString("utf8").trim();
      try {
        return text ? JSON.parse(text) : {};
      } catch {
        return {};
      }
    }
    if (typeof req.body === "object") {
      return req.body;
    }
  }

  if (req.readableEnded) return {};

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let settled = false;
    const finish = (value: any) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };

    const timer = setTimeout(() => finish({}), 3000);

    req.on("data", (chunk: any) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) return finish({});
      try {
        finish(JSON.parse(raw));
      } catch {
        finish({});
      }
    });
    req.on("error", () => finish({}));
  });
};

export default async function handler(req: VercelLikeReq, res: ServerResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-webhook-token");

  if (req.method === "OPTIONS") {
    res.statusCode = 200;
    res.end("ok");
    return;
  }

  try {
    const parsedUrl = new URL(req.url || "/", "http://localhost");
    const rawQueryAction = Array.isArray(req.query?.action)
      ? req.query?.action[0]
      : req.query?.action;
    const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
    const action = String(rawQueryAction || pathSegments[pathSegments.length - 1] || "").trim();

    if (action === "test-focus-token" && req.method === "POST") {
      const body = await readJsonBody(req);
      const result = await handleTestFocusToken(body);
      return sendJson(res, result.status, result.body);
    }

    if (action === "emit-nfe" && req.method === "POST") {
      const body = await readJsonBody(req);
      const result = await handleEmitNfe(body);
      return sendJson(res, result.status, result.body);
    }

    if (action === "consult-nfe" && req.method === "POST") {
      const body = await readJsonBody(req);
      const result = await handleConsultNfe(body);
      return sendJson(res, result.status, result.body);
    }

    if (action === "cancel-nfe" && req.method === "POST") {
      const body = await readJsonBody(req);
      const result = await handleCancelNfe(body);
      return sendJson(res, result.status, result.body);
    }

    if (action === "download-xml" && req.method === "GET") {
      const orderId =
        parsedUrl.searchParams.get("orderId") ||
        (typeof req.query?.orderId === "string" ? req.query.orderId : "");
      const result = await handleDownloadXml(orderId);
      if (result.xmlBody !== undefined) {
        if (!res.headersSent) {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/xml; charset=utf-8");
          res.setHeader("Content-Disposition", `attachment; filename="${result.fileName}"`);
          res.end(result.xmlBody);
        }
        return;
      }
      return sendJson(res, result.status, result.jsonBody || { error: "Erro ao obter XML." });
    }

    if (action === "webhook" && req.method === "POST") {
      const body = await readJsonBody(req);
      const tokenQuery =
        parsedUrl.searchParams.get("token") ||
        (typeof req.query?.token === "string" ? req.query.token : undefined);
      const tokenHeader = typeof req.headers["x-webhook-token"] === "string"
        ? req.headers["x-webhook-token"]
        : undefined;
      const result = await handleFiscalWebhook({ tokenQuery, tokenHeader, body });
      return sendJson(res, result.status, result.body);
    }

    if (action === "export" && req.method === "GET") {
      const restaurantId =
        parsedUrl.searchParams.get("restaurantId") ||
        (typeof req.query?.restaurantId === "string" ? req.query.restaurantId : undefined);
      const startDate =
        parsedUrl.searchParams.get("startDate") ||
        (typeof req.query?.startDate === "string" ? req.query.startDate : undefined);
      const endDate =
        parsedUrl.searchParams.get("endDate") ||
        (typeof req.query?.endDate === "string" ? req.query.endDate : undefined);
      const result = await handleFiscalExport({ restaurantId, startDate, endDate });
      return sendJson(res, result.status, result.body);
    }

    return sendJson(res, 404, {
      success: false,
      error: `Endpoint fiscal não encontrado ou método inválido: ${req.method} /api/fiscal/${action}`,
    });
  } catch (err: any) {
    console.error("[Vercel Fiscal Action Error]:", err);
    return sendJson(res, 500, {
      success: false,
      error: err?.message || "Erro interno no endpoint fiscal.",
    });
  }
}
