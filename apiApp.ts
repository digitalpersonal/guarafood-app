import express from "express";
import path from "path";
import multer from "multer";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import {
  handleCancelNfe,
  handleConsultNfe,
  handleDownloadXml,
  handleEmitNfe,
  handleFiscalExport,
  handleFiscalWebhook,
  handleTestFocusToken,
} from "./fiscalServiceBackend";

dotenv.config({ override: true });

// Use memory storage for quick and safe processing without disk IO bottlenecks
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 30 * 1024 * 1024, // 30MB per file
    files: 30, // up to 30 files
  },
});

// Helper to consolidate and deduplicate menu items across batches/files
function consolidateMenuCategories(rawCategories: any[]): any[] {
  const categoryMap = new Map<
    string,
    { name: string; items: Map<string, { name: string; description: string; price: number }> }
  >();

  for (const cat of rawCategories) {
    if (!cat || typeof cat !== "object") continue;
    const catName = typeof cat.name === "string" ? cat.name.trim() : "";
    if (!catName) continue;

    const catKey = catName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");

    if (!categoryMap.has(catKey)) {
      categoryMap.set(catKey, {
        name: catName,
        items: new Map(),
      });
    }

    const targetCat = categoryMap.get(catKey)!;
    const rawItems = Array.isArray(cat.items) ? cat.items : [];

    for (const item of rawItems) {
      if (!item || typeof item !== "object") continue;
      const itemName = typeof item.name === "string" ? item.name.trim() : "";
      if (!itemName) continue;

      const itemKey = itemName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, "");

      let price = 0;
      if (typeof item.price === "number") {
        price = item.price;
      } else if (typeof item.price === "string") {
        const cleanedPrice = item.price.replace(/[^\d.,]/g, "").replace(",", ".");
        price = parseFloat(cleanedPrice) || 0;
      }

      const description = typeof item.description === "string" ? item.description.trim() : "";

      if (!targetCat.items.has(itemKey)) {
        targetCat.items.set(itemKey, {
          name: itemName,
          description,
          price: Math.max(0, price),
        });
      } else {
        const existing = targetCat.items.get(itemKey)!;
        if (!existing.description && description) {
          existing.description = description;
        }
        if (existing.price === 0 && price > 0) {
          existing.price = price;
        }
      }
    }
  }

  return Array.from(categoryMap.values())
    .map((cat) => ({
      name: cat.name,
      items: Array.from(cat.items.values()),
    }))
    .filter((cat) => cat.items.length > 0);
}

export function createApiApp(): express.Express {
  const app = express();

  app.use(cors());

  // Compatibilidade com runtimes serverless (ex.: Vercel) onde req.body JSON já pode vir pré-parseado
  app.use((req, _res, next) => {
    if (
      req.body !== undefined &&
      req.body !== null &&
      typeof req.body === "object" &&
      !Buffer.isBuffer(req.body)
    ) {
      (req as any)._body = true;
    } else if (
      typeof req.body === "string" &&
      String(req.headers["content-type"] || "").toLowerCase().includes("application/json")
    ) {
      try {
        req.body = req.body ? JSON.parse(req.body) : {};
      } catch {
        req.body = {};
      }
      (req as any)._body = true;
    }
    next();
  });

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // Rotas fiscais Focus NFe (NFC-e v2) delegadas ao módulo compartilhado
  app.post("/api/fiscal/test-focus-token", async (req, res) => {
    const result = await handleTestFocusToken(req.body);
    return res.status(result.status).json(result.body);
  });

  app.post("/api/fiscal/emit-nfe", async (req, res) => {
    const result = await handleEmitNfe(req.body);
    return res.status(result.status).json(result.body);
  });

  app.post("/api/fiscal/consult-nfe", async (req, res) => {
    const result = await handleConsultNfe(req.body);
    return res.status(result.status).json(result.body);
  });

  app.post("/api/fiscal/cancel-nfe", async (req, res) => {
    const result = await handleCancelNfe(req.body);
    return res.status(result.status).json(result.body);
  });

  app.get("/api/fiscal/download-xml", async (req, res) => {
    const result = await handleDownloadXml(String(req.query.orderId || ""));
    if (result.xmlBody !== undefined) {
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${result.fileName}"`);
      return res.send(result.xmlBody);
    }
    return res.status(result.status).json(result.jsonBody || { error: "Erro ao obter XML." });
  });

  app.post("/api/fiscal/webhook", async (req, res) => {
    const result = await handleFiscalWebhook({
      tokenQuery: typeof req.query.token === "string" ? req.query.token : undefined,
      tokenHeader: typeof req.headers["x-webhook-token"] === "string" ? req.headers["x-webhook-token"] : undefined,
      body: req.body,
    });
    return res.status(result.status).json(result.body);
  });

  app.get("/api/fiscal/export", async (req, res) => {
    const result = await handleFiscalExport({
      restaurantId: typeof req.query.restaurantId === "string" ? req.query.restaurantId : undefined,
      startDate: typeof req.query.startDate === "string" ? req.query.startDate : undefined,
      endDate: typeof req.query.endDate === "string" ? req.query.endDate : undefined,
    });
    return res.status(result.status).json(result.body);
  });

  app.post("/api/import-menu", upload.array("files"), async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res
          .status(400)
          .json({ error: "Nenhum arquivo enviado. Selecione imagens ou PDFs do cardápio." });
      }

      const apiKey = process.env.GEMINI_API_KEY || process.env.Gemini_api_key || "";
      if (!apiKey) {
        console.error("GEMINI_API_KEY is not defined in environment.");
        return res.status(500).json({
          error:
            "Chave GEMINI_API_KEY não configurada no servidor. Por favor, configure a chave nas configurações do projeto.",
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const validParts: { originalname: string; part: any }[] = [];
      const failedFiles: string[] = [];

      for (const file of files) {
        try {
          let mimeType = file.mimetype;
          if (!mimeType || mimeType === "application/octet-stream") {
            const ext = path.extname(file.originalname).toLowerCase();
            if (ext === ".pdf") mimeType = "application/pdf";
            else if (ext === ".png") mimeType = "image/png";
            else if (ext === ".webp") mimeType = "image/webp";
            else mimeType = "image/jpeg";
          }

          validParts.push({
            originalname: file.originalname,
            part: {
              inlineData: {
                mimeType,
                data: file.buffer.toString("base64"),
              },
            },
          });
        } catch (err) {
          console.error(`Failed to process buffer for file ${file.originalname}:`, err);
          failedFiles.push(file.originalname);
        }
      }

      if (validParts.length === 0) {
        return res.status(400).json({ error: "Nenhum dos arquivos enviados pôde ser lido." });
      }

      const BATCH_SIZE = 2;
      const batches: (typeof validParts)[] = [];
      for (let i = 0; i < validParts.length; i += BATCH_SIZE) {
        batches.push(validParts.slice(i, i + BATCH_SIZE));
      }

      const prompt = `Extraia itens e categorias deste cardápio em JSON.
Regras:
1. Identifique categorias (ex: Lanches, Pizzas, Bebidas).
2. Para cada item: "name", "description" (se houver) e "price" (número em reais).
3. Não invente produtos.`;

      const candidateModels = [
        "gemini-3.5-flash",
        "gemini-3.5-flash-lite",
        "gemini-3.8-flash",
        "gemini-flash-latest",
      ];

      const callGeminiWithRetry = async (batchParts: any[], maxAttempts = 3) => {
        let lastErr: any = null;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          const modelName = candidateModels[attempt % candidateModels.length];
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents: [...batchParts, prompt],
              config: {
                responseMimeType: "application/json",
                responseSchema: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: {
                        type: Type.STRING,
                        description: "Nome da categoria",
                      },
                      items: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            name: {
                              type: Type.STRING,
                              description: "Nome do item",
                            },
                            description: {
                              type: Type.STRING,
                              description: "Descrição",
                            },
                            price: {
                              type: Type.NUMBER,
                              description: "Preço numérico",
                            },
                          },
                          required: ["name", "price"],
                        },
                      },
                    },
                    required: ["name", "items"],
                  },
                },
              },
            });

            return response;
          } catch (err: any) {
            lastErr = err;
            console.warn(`Attempt ${attempt + 1} with model ${modelName} failed:`, err?.message || err);
            const errMsg = String(err?.message || "");
            if (
              errMsg.includes("CONSUMER_SUSPENDED") ||
              errMsg.includes("PERMISSION_DENIED") ||
              errMsg.includes("API_KEY_INVALID") ||
              err?.status === 403
            ) {
              throw err;
            }
            if (attempt < maxAttempts - 1) {
              await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
            }
          }
        }
        throw lastErr || new Error("Falha ao gerar conteúdo após múltiplas tentativas.");
      };

      let fatalKeyError: string | null = null;
      const batchPromises = batches.map(async (currentBatch) => {
        const batchParts = currentBatch.map((b) => b.part);
        try {
          const response = await callGeminiWithRetry(batchParts);
          const responseText = response.text;
          if (responseText) {
            const parsed = JSON.parse(responseText);
            if (Array.isArray(parsed)) {
              return { success: true, data: parsed, files: currentBatch.map((b) => b.originalname) };
            }
          }
          return { success: false, data: [], files: currentBatch.map((b) => b.originalname) };
        } catch (batchErr: any) {
          const errMsg = String(batchErr?.message || "");
          if (
            errMsg.includes("CONSUMER_SUSPENDED") ||
            errMsg.includes("PERMISSION_DENIED") ||
            errMsg.includes("API_KEY_INVALID") ||
            batchErr?.status === 403
          ) {
            fatalKeyError =
              "A chave do Google Gemini (GEMINI_API_KEY) está suspensa ou sem permissões válidas no Google Cloud. Por favor, adicione uma chave ativa no arquivo .env ou nos Secrets do projeto para liberar a captura automática.";
          }
          console.error("Batch extraction error:", batchErr);
          return { success: false, data: [], files: currentBatch.map((b) => b.originalname) };
        }
      });

      const results = await Promise.all(batchPromises);

      if (fatalKeyError) {
        return res.status(403).json({
          error: fatalKeyError,
          failedFiles: files.map((f) => f.originalname),
        });
      }

      const allExtractedData: any[] = [];

      for (const batchResult of results) {
        if (batchResult.success && batchResult.data.length > 0) {
          allExtractedData.push(...batchResult.data);
        } else {
          failedFiles.push(...batchResult.files);
        }
      }

      const finalConsolidatedMenu = consolidateMenuCategories(allExtractedData);

      if (finalConsolidatedMenu.length === 0 && failedFiles.length > 0) {
        return res.status(400).json({
          error:
            "Não foi possível extrair itens dos arquivos enviados. Verifique se o arquivo está nítido ou se o formato é suportado (PNG, JPG, PDF).",
          failedFiles,
        });
      }

      return res.json({
        categories: finalConsolidatedMenu,
        failedFiles,
      });
    } catch (error: any) {
      console.error("Critical error in /api/import-menu:", error);
      return res.status(500).json({
        error: error.message || "Ocorreu um erro interno ao processar os arquivos do cardápio.",
      });
    }
  });

  // API endpoint for smart AI product suggestions
  app.post("/api/product-suggestions", async (req, res) => {
    try {
      const { itemName, itemDescription } = req.body || {};
      if (!itemName) {
        return res.status(400).json({ error: "itemName é obrigatório." });
      }

      const apiKey = process.env.GEMINI_API_KEY || process.env.Gemini_api_key || "";
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY não configurada." });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const prompt = `Com base no item de cardápio "${itemName}" (descrição: "${
        itemDescription || "N/A"
      }"), sugira 2 ou 3 itens complementares perfeitos para acompanhar (como bebidas, sobremesas ou acompanhamentos). Retorne um array JSON com objetos contendo:
1. "name": Nome do item sugerido (ex: "Coca-Cola 2L", "Pudim de Leite").
2. "description": Breve descrição apetitosa.
3. "price": Preço médio estimado em reais (número).
4. "category": Categoria (ex: "Bebidas", "Sobremesas", "Acompanhamentos").`;

      const candidateModels = [
        "gemini-3.5-flash",
        "gemini-3.5-flash-lite",
        "gemini-3.8-flash",
        "gemini-flash-latest",
      ];
      let responseText = "";

      for (let attempt = 0; attempt < candidateModels.length; attempt++) {
        const modelName = candidateModels[attempt];
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: [prompt],
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    price: { type: Type.NUMBER },
                    category: { type: Type.STRING },
                  },
                  required: ["name", "price", "category"],
                },
              },
            },
          });
          responseText = response.text || "";
          if (responseText) break;
        } catch (err: any) {
          console.warn(
            `Attempt ${attempt + 1} with model ${modelName} failed for suggestions:`,
            err?.message || err
          );
        }
      }

      if (!responseText) {
        return res.json({
          suggestions: [
            {
              name: "Coca-Cola 2L",
              description: "Refrigerante gelado",
              price: 14.0,
              category: "Bebidas",
            },
            {
              name: "Pudim de Leite",
              description: "Sobremesa caseira",
              price: 10.0,
              category: "Sobremesas",
            },
          ],
        });
      }

      const parsed = JSON.parse(responseText);
      return res.json({ suggestions: Array.isArray(parsed) ? parsed : [] });
    } catch (error: any) {
      console.error("Error in /api/product-suggestions:", error);
      return res.status(500).json({ error: error.message || "Erro ao gerar sugestões." });
    }
  });

  // ==========================================
  // WhatsApp & Typebot Evolution API Integration
  // ==========================================
  const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL || "https://app.api.guarafood.com.br";
  const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY || "token_secreto_guara_2026";
  const TYPEBOT_URL = process.env.TYPEBOT_URL || "https://typebot.co";
  const TYPEBOT_NAME = process.env.TYPEBOT_NAME || "guarafood";

  app.get("/api/whatsapp/status/:restaurantId", async (req, res) => {
    try {
      const { restaurantId } = req.params;
      if (!restaurantId || restaurantId === "undefined" || restaurantId === "null") {
        return res
          .status(400)
          .json({ connected: false, state: "disconnected", error: "ID do restaurante inválido" });
      }
      const instanceName = `restaurante_${restaurantId}`;

      const checkRes = await fetch(
        `${EVOLUTION_API_URL}/instance/connectionState/${instanceName}`,
        {
          headers: { apikey: EVOLUTION_API_KEY },
          signal: AbortSignal.timeout(6000),
        }
      );

      if (!checkRes.ok) {
        return res.json({ connected: false, state: "disconnected", instanceName });
      }

      const checkData = await checkRes.json();
      const state = checkData?.instance?.state || "disconnected";
      const isConnected = state === "open";

      let profile = null;
      if (isConnected) {
        try {
          const instRes = await fetch(
            `${EVOLUTION_API_URL}/instance/fetchInstances?instanceName=${instanceName}`,
            {
              headers: { apikey: EVOLUTION_API_KEY },
              signal: AbortSignal.timeout(6000),
            }
          );
          if (instRes.ok) {
            const instList = await instRes.json();
            const found = Array.isArray(instList)
              ? instList.find((i: any) => i.name === instanceName)
              : null;
            if (found) {
              profile = {
                profileName: found.profileName || "",
                profilePicUrl: found.profilePicUrl || "",
                ownerJid: found.ownerJid || "",
              };
            }
          }
        } catch (_) {}
      }

      return res.json({
        connected: isConnected,
        state,
        instanceName,
        profile,
      });
    } catch (err: any) {
      console.error("Error in /api/whatsapp/status:", err);
      return res.json({ connected: false, state: "disconnected", error: err.message });
    }
  });

  app.post("/api/whatsapp/connect/:restaurantId", async (req, res) => {
    try {
      const { restaurantId } = req.params;
      if (!restaurantId || restaurantId === "undefined" || restaurantId === "null") {
        return res
          .status(400)
          .json({ error: "ID de restaurante inválido ou não autenticado" });
      }
      const instanceName = `restaurante_${restaurantId}`;

      const fetchRes = await fetch(`${EVOLUTION_API_URL}/instance/fetchInstances`, {
        headers: { apikey: EVOLUTION_API_KEY },
        signal: AbortSignal.timeout(8000),
      });
      const instances = fetchRes.ok ? await fetchRes.json() : [];
      const existing = Array.isArray(instances)
        ? instances.find((i: any) => i.name === instanceName)
        : null;

      let qrCodeBase64: string | null = null;
      let pairingCode: string | null = null;
      let state = "connecting";

      if (!existing) {
        const createRes = await fetch(`${EVOLUTION_API_URL}/instance/create`, {
          method: "POST",
          headers: {
            apikey: EVOLUTION_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            instanceName,
            qrcode: true,
            integration: "WHATSAPP-BAILEYS",
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (!createRes.ok) {
          const errData = await createRes.json().catch(() => ({}));
          console.error("Error creating Evolution instance:", errData);
          return res
            .status(400)
            .json({ error: "Falha ao criar instância no WhatsApp", details: errData });
        }

        const createData = await createRes.json();
        qrCodeBase64 = createData?.qrcode?.base64 || createData?.base64 || null;
        pairingCode = createData?.qrcode?.pairingCode || createData?.pairingCode || null;
      } else {
        if (existing.connectionStatus === "open") {
          return res.json({
            connected: true,
            state: "open",
            instanceName,
            profile: {
              profileName: existing.profileName,
              profilePicUrl: existing.profilePicUrl,
              ownerJid: existing.ownerJid,
            },
          });
        }

        const connectRes = await fetch(`${EVOLUTION_API_URL}/instance/connect/${instanceName}`, {
          headers: { apikey: EVOLUTION_API_KEY },
          signal: AbortSignal.timeout(10000),
        });
        if (connectRes.ok) {
          const connData = await connectRes.json();
          qrCodeBase64 = connData?.base64 || connData?.qrcode?.base64 || null;
          pairingCode = connData?.pairingCode || connData?.qrcode?.pairingCode || null;
          state = connData?.instance?.state || "connecting";
          if (state === "open") {
            return res.json({ connected: true, state: "open", instanceName });
          }
        }

        if (!qrCodeBase64) {
          try {
            const restartRes = await fetch(`${EVOLUTION_API_URL}/instance/restart/${instanceName}`, {
              method: "POST",
              headers: { apikey: EVOLUTION_API_KEY },
              signal: AbortSignal.timeout(10000),
            });
            if (restartRes.ok) {
              const restData = await restartRes.json();
              qrCodeBase64 = restData?.base64 || restData?.qrcode?.base64 || null;
              pairingCode = restData?.pairingCode || restData?.qrcode?.pairingCode || null;
            }
          } catch (_) {}
        }
      }

      setTimeout(async () => {
        try {
          await fetch(`${EVOLUTION_API_URL}/typebot/create/${instanceName}`, {
            method: "POST",
            headers: {
              apikey: EVOLUTION_API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              url: TYPEBOT_URL,
              typebot: TYPEBOT_NAME,
              enabled: true,
              triggerType: "all",
              expire: 20,
              keywordFinish: "atendente",
              delayMessage: 1000,
              unknownMessage: "",
              listeningFromMe: false,
            }),
          });
        } catch (_) {}
      }, 500);

      return res.json({
        connected: false,
        state,
        instanceName,
        qrcode: qrCodeBase64,
        pairingCode,
      });
    } catch (err: any) {
      console.error("Error in /api/whatsapp/connect:", err);
      return res
        .status(500)
        .json({ error: err.message || "Erro ao conectar com servidor WhatsApp." });
    }
  });

  app.post("/api/whatsapp/restart/:restaurantId", async (req, res) => {
    try {
      const { restaurantId } = req.params;
      if (!restaurantId || restaurantId === "undefined" || restaurantId === "null") {
        return res.status(400).json({ error: "ID de restaurante inválido" });
      }
      const instanceName = `restaurante_${restaurantId}`;

      const restartRes = await fetch(`${EVOLUTION_API_URL}/instance/restart/${instanceName}`, {
        method: "POST",
        headers: { apikey: EVOLUTION_API_KEY },
        signal: AbortSignal.timeout(10000),
      });

      if (restartRes.ok) {
        const restData = await restartRes.json();
        return res.json({
          connected: false,
          state: "connecting",
          instanceName,
          qrcode: restData?.base64 || restData?.qrcode?.base64 || null,
          pairingCode: restData?.pairingCode || restData?.qrcode?.pairingCode || null,
        });
      }

      return res.status(400).json({ error: "Não foi possível reiniciar a instância." });
    } catch (err: any) {
      console.error("Error in /api/whatsapp/restart:", err);
      return res.status(500).json({ error: err.message || "Erro ao reiniciar instância." });
    }
  });

  app.post("/api/whatsapp/disconnect/:restaurantId", async (req, res) => {
    try {
      const { restaurantId } = req.params;
      if (!restaurantId || restaurantId === "undefined" || restaurantId === "null") {
        return res.status(400).json({ error: "ID de restaurante inválido" });
      }
      const instanceName = `restaurante_${restaurantId}`;

      await fetch(`${EVOLUTION_API_URL}/instance/logout/${instanceName}`, {
        method: "DELETE",
        headers: { apikey: EVOLUTION_API_KEY },
        signal: AbortSignal.timeout(8000),
      });

      return res.json({ success: true, instanceName });
    } catch (err: any) {
      console.error("Error in /api/whatsapp/disconnect:", err);
      return res.status(500).json({ error: err.message || "Erro ao desconectar WhatsApp." });
    }
  });

  // Garante que rotas /api/* desconhecidas retornem JSON 404 (nunca HTML ou 405 estático)
  app.use("/api", (req, res) => {
    return res.status(404).json({
      success: false,
      error: `Rota de API não encontrada: ${req.method} ${req.originalUrl}`,
    });
  });

  return app;
}
