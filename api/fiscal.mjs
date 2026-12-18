import { Buffer } from "node:buffer";

const FALLBACK_SUPABASE_URL = "https://xfousvlrhinlvrpryscy.supabase.co";
const FALLBACK_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhmb3VzdmxyaGlubHZycHJ5c2N5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI2MTg0NDYsImV4cCI6MjA3ODE5NDQ0Nn0.ah4qi9NtkUAyxrcOMPQi9T6pmgEW6ZMHcjhA9tNI8s0";

const getEnv = (key) => {
  if (typeof process !== "undefined" && process.env && process.env[key]) {
    return String(process.env[key]).trim();
  }
  return "";
};

const getSupabaseConfig = () => {
  const url = (getEnv("SUPABASE_URL") || getEnv("VITE_SUPABASE_URL") || FALLBACK_SUPABASE_URL).replace(/\/+$/, "");
  const key =
    getEnv("SUPABASE_SERVICE_ROLE_KEY") ||
    getEnv("SERVICE_ROLE_KEY") ||
    getEnv("SUPABASE_ANON_KEY") ||
    getEnv("VITE_SUPABASE_ANON_KEY") ||
    FALLBACK_SUPABASE_ANON_KEY;
  return { url, key };
};

const fetchWithTimeout = async (url, init = {}, timeoutMs = 6500) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const supabaseRest = async (path, options = {}) => {
  const { url, key } = getSupabaseConfig();
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: "application/json",
    ...(options.headers || {}),
  };
  const res = await fetchWithTimeout(`${url}/rest/v1/${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body,
  }, options.timeoutMs || 4000);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { ok: res.ok, status: res.status, data: json, raw: text };
};

const round2 = (val) => Math.round((Number(val) || 0) * 100) / 100;

const formatBrazilIsoDate = () => {
  try {
    const parts = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type)?.value || "00";
    return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}-03:00`;
  } catch {
    const brDate = new Date(Date.now() - 3 * 60 * 60 * 1000);
    return `${brDate.toISOString().slice(0, 19)}-03:00`;
  }
};

const isValidCpfDigits = (digits) => {
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(digits[i], 10) * (10 - i);
  let rev = 11 - (sum % 11);
  if (rev >= 10) rev = 0;
  if (rev !== parseInt(digits[9], 10)) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(digits[i], 10) * (11 - i);
  rev = 11 - (sum % 11);
  if (rev >= 10) rev = 0;
  return rev === parseInt(digits[10], 10);
};

const isValidCnpjDigits = (digits) => {
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;
  const calc = (len) => {
    let sum = 0;
    let pos = len - 7;
    for (let i = len; i >= 1; i--) {
      sum += parseInt(digits[len - i], 10) * pos--;
      if (pos < 2) pos = 9;
    }
    const res = sum % 11;
    return res < 2 ? 0 : 11 - res;
  };
  return calc(12) === parseInt(digits[12], 10) && calc(13) === parseInt(digits[13], 10);
};

const mapPaymentMethodToSefaz = (method) => {
  const m = String(method || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (m.includes("dinheiro") || m.includes("cash") || m.includes("especie")) return "01";
  if (m.includes("cheque")) return "02";
  if (m.includes("credito") || m.includes("credit")) return "03";
  if (m.includes("debito") || m.includes("debit")) return "04";
  if (m.includes("vale") || m.includes("alimenta") || m.includes("refeica")) return "10";
  if (m.includes("pix")) return "17";
  if (m.includes("transfer")) return "18";
  if (m.includes("cartao") || m.includes("card")) return "03";
  return "99";
};

const normalizeFocusUrl = (host, rawUrl) => {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  return `${host}${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;
};

const extractFocusErrorMessage = (data, fallback) => {
  const parts = [];
  if (data?.mensagem_sefaz) parts.push(String(data.mensagem_sefaz));
  if (data?.status_sefaz) parts.push(`SEFAZ ${data.status_sefaz}`);
  if (data?.mensagem && data.mensagem !== data?.mensagem_sefaz) parts.push(String(data.mensagem));
  if (Array.isArray(data?.erros) && data.erros.length > 0) {
    const errMsgs = data.erros
      .map((e) => (e?.campo ? `${e.campo}: ${e.mensagem || ""}` : e?.mensagem || ""))
      .filter(Boolean)
      .join(" | ");
    if (errMsgs) parts.push(errMsgs);
  }
  if (data?.message && parts.length === 0) parts.push(String(data.message));
  return parts.join(" — ") || fallback;
};

const resolveFocusRestaurantCredentials = async (rawRestaurant, explicitRestaurantId) => {
  const restId = Number(explicitRestaurantId || rawRestaurant?.id || 0);
  let dbRest = null;
  if (restId > 0) {
    try {
      const res = await supabaseRest(`restaurants?id=eq.${restId}&select=*&limit=1`);
      if (res.ok && Array.isArray(res.data)) {
        dbRest = res.data[0] || null;
      }
    } catch {
      dbRest = null;
    }
  }

  const ambiente = (dbRest?.fiscal_env || rawRestaurant?.fiscalEnv) === "producao" ? "producao" : "homologacao";
  const prodToken = String(dbRest?.focus_nfe_token_producao || rawRestaurant?.focusNfeTokenProducao || "").trim();
  const homolToken = String(
    dbRest?.focus_nfe_token_homologacao || rawRestaurant?.focusNfeTokenHomologacao || dbRest?.bling_api_key || ""
  ).trim();
  const envFallback = getEnv("FOCUS_NFE_API_KEY");
  const apiKey = ambiente === "producao" ? prodToken || envFallback : homolToken || envFallback;
  const cnpj = String(dbRest?.cnpj || rawRestaurant?.cnpj || "").replace(/\D/g, "");
  const ie = String(dbRest?.ie || rawRestaurant?.ie || "").trim();
  const host = ambiente === "producao" ? "https://api.focusnfe.com.br" : "https://homologacao.focusnfe.com.br";

  return {
    restaurantId: restId,
    ambiente,
    host,
    apiKey,
    cnpj,
    ie,
    name: String(dbRest?.name || rawRestaurant?.name || ""),
  };
};

const syncOrderFiscalToSupabase = async (orderId, host, focusData, fallbackMessage) => {
  if (!orderId) return;
  try {
    const rawStatus = String(focusData?.status || "").toLowerCase();
    let mappedStatus = "processando";
    if (rawStatus === "autorizado") mappedStatus = "autorizado";
    else if (rawStatus === "cancelado") mappedStatus = "cancelado";
    else if (rawStatus === "erro_autorizacao" || rawStatus === "rejeitado" || rawStatus === "denegado") {
      mappedStatus = rawStatus === "rejeitado" ? "rejeitado" : "erro_autorizacao";
    } else if (rawStatus === "processando_autorizacao" || rawStatus === "processando") {
      mappedStatus = "processando";
    }

    const danfeUrl = normalizeFocusUrl(host, focusData?.caminho_danfe) || null;
    const xmlUrl = normalizeFocusUrl(host, focusData?.caminho_xml_nota_fiscal || focusData?.caminho_xml) || null;
    const qrCodeUrl = normalizeFocusUrl(host, focusData?.qrcode_url) || null;
    const consultUrl = normalizeFocusUrl(host, focusData?.url_consulta_nf) || null;
    const message =
      focusData?.mensagem_sefaz ||
      focusData?.mensagem ||
      fallbackMessage ||
      (mappedStatus === "autorizado" ? "NFC-e autorizada pela SEFAZ via Focus NFe." : "Processando retorno SEFAZ.");

    let prevDetails = {};
    const existingRes = await supabaseRest(
      `orders?id=eq.${encodeURIComponent(orderId)}&select=payment_details&limit=1`
    );
    if (existingRes.ok && Array.isArray(existingRes.data) && existingRes.data[0]?.payment_details) {
      if (typeof existingRes.data[0].payment_details === "object") {
        prevDetails = existingRes.data[0].payment_details;
      }
    }

    const mergedDetails = {
      ...prevDetails,
      fiscal: {
        ...(prevDetails.fiscal || {}),
        status: mappedStatus,
        chave: focusData?.chave_nfe || prevDetails.fiscal?.chave || null,
        numero: focusData?.numero ? String(focusData.numero) : prevDetails.fiscal?.numero || null,
        serie: focusData?.serie ? String(focusData.serie) : prevDetails.fiscal?.serie || null,
        protocolo: focusData?.protocolo ? String(focusData.protocolo) : prevDetails.fiscal?.protocolo || null,
        danfe_url: danfeUrl || prevDetails.fiscal?.danfe_url || null,
        xml_url: xmlUrl || prevDetails.fiscal?.xml_url || null,
        qrcode_url: qrCodeUrl || prevDetails.fiscal?.qrcode_url || null,
        url_consulta_nf: consultUrl || prevDetails.fiscal?.url_consulta_nf || null,
        mensagem: message,
        simulated: false,
        updated_at: new Date().toISOString(),
      },
    };

    const updatePayload = {
      payment_details: mergedDetails,
      fiscal_status: mappedStatus,
      fiscal_message: message,
    };
    if (focusData?.chave_nfe) updatePayload.fiscal_key = focusData.chave_nfe;
    if (focusData?.numero) updatePayload.fiscal_number = String(focusData.numero);
    if (focusData?.protocolo) updatePayload.fiscal_protocol = String(focusData.protocolo);
    if (danfeUrl) updatePayload.fiscal_danfe_url = danfeUrl;
    if (xmlUrl) updatePayload.fiscal_xml_url = xmlUrl;
    if (mappedStatus === "autorizado" || mappedStatus === "processando") {
      updatePayload.fiscalExport = true;
    } else if (mappedStatus === "erro_autorizacao" || mappedStatus === "rejeitado") {
      updatePayload.fiscal_error = message;
    }

    const patchRes = await supabaseRest(`orders?id=eq.${encodeURIComponent(orderId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(updatePayload),
    });

    if (!patchRes.ok) {
      await supabaseRest(`orders?id=eq.${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ payment_details: mergedDetails }),
      });
    }
  } catch (err) {
    console.warn("[Fiscal] Falha não-bloqueante ao sincronizar pedido no Supabase:", err);
  }
};

async function handleTestFocusToken(rawBody) {
  try {
    const { apiKey, ambiente, cnpj } = rawBody || {};
    const cleanKey = String(apiKey || "").trim();
    if (!cleanKey) {
      return {
        status: 400,
        body: { success: false, error: "Informe o Token da Focus NFe antes de testar." },
      };
    }

    const envMode = ambiente === "producao" ? "producao" : "homologacao";
    const host = envMode === "producao" ? "https://api.focusnfe.com.br" : "https://homologacao.focusnfe.com.br";
    const authHeader = `Basic ${Buffer.from(`${cleanKey}:`).toString("base64")}`;

    const checkRes = await fetchWithTimeout(
      `${host}/v2/nfce/verificacao-conexao-000`,
      { method: "GET", headers: { Authorization: authHeader } },
      6500
    );

    const rawText = await checkRes.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = { mensagem: rawText };
    }

    if (checkRes.status === 404 || checkRes.ok) {
      const cleanCnpj = String(cnpj || "").replace(/\D/g, "");
      let companyInfo = null;
      if (cleanCnpj.length === 14) {
        try {
          const empRes = await fetchWithTimeout(
            `${host}/v2/empresas/${cleanCnpj}`,
            { method: "GET", headers: { Authorization: authHeader } },
            2800
          );
          if (empRes.ok) {
            const empData = await empRes.json().catch(() => null);
            if (empData) {
              const habilitaNfce = empData.habilita_nfce
                ? "NFC-e habilitada"
                : "NFC-e NÃO habilitada no painel Focus";
              const hasCert = empData.certificado_valido_ate
                ? `Certificado A1 válido até ${empData.certificado_valido_ate}`
                : "Verifique Certificado A1 no painel Focus";
              companyInfo = `Empresa encontrada (${empData.nome || cleanCnpj}): ${habilitaNfce} • ${hasCert}.`;
            }
          }
        } catch {
          // Token de empresa específica pode não ter permissão em /v2/empresas
        }
      }

      return {
        status: 200,
        body: {
          success: true,
          ambiente: envMode,
          message: `Token da Focus NFe válido e autenticado em ${
            envMode === "producao" ? "PRODUÇÃO" : "HOMOLOGAÇÃO"
          }!${companyInfo ? ` ${companyInfo}` : ""}`,
        },
      };
    }

    if (checkRes.status === 401 || checkRes.status === 403) {
      return {
        status: 401,
        body: {
          success: false,
          ambiente: envMode,
          error: `Token recusado pela Focus NFe em ${
            envMode === "producao" ? "PRODUÇÃO" : "HOMOLOGAÇÃO"
          }. Verifique se você não colou o token de Homologação no ambiente de Produção (ou vice-versa).`,
          details: data,
        },
      };
    }

    return {
      status: checkRes.status >= 400 ? checkRes.status : 502,
      body: {
        success: false,
        ambiente: envMode,
        error: data?.mensagem || `Retorno HTTP ${checkRes.status} da Focus NFe.`,
        details: data,
      },
    };
  } catch (err) {
    const isAbort = err?.name === "AbortError" || String(err?.message || "").includes("abort");
    return {
      status: isAbort ? 504 : 500,
      body: {
        success: false,
        error: isAbort
          ? "Tempo limite excedido ao conectar com a Focus NFe. Tente novamente."
          : err?.message || "Erro ao conectar com a Focus NFe.",
      },
    };
  }
}

async function handleEmitNfe(rawBody) {
  const startedAt = Date.now();
  try {
    const { restaurant, order } = rawBody || {};
    if (!restaurant || !order) {
      return {
        status: 400,
        body: { success: false, error: "Dados do restaurante e do pedido são obrigatórios." },
      };
    }

    const creds = await resolveFocusRestaurantCredentials(restaurant, restaurant.id);
    const { ambiente, host, apiKey, cnpj: cleanCnpj } = creds;

    if (!apiKey) {
      return {
        status: 400,
        body: {
          success: false,
          error:
            ambiente === "producao"
              ? "Token de Produção da Focus NFe não configurado na Administração GuaraFood (Configuração Fiscal)."
              : "Token de Homologação da Focus NFe não configurado na Administração GuaraFood (Configuração Fiscal).",
        },
      };
    }

    if (cleanCnpj.length !== 14 || !isValidCnpjDigits(cleanCnpj)) {
      return {
        status: 400,
        body: {
          success: false,
          error: "CNPJ do estabelecimento inválido ou não informado na Configuração Fiscal do GuaraFood.",
        },
      };
    }

    const cleanCustomerDoc = String(order.customerDocument || "").replace(/\D/g, "");
    if (cleanCustomerDoc.length > 0) {
      if (cleanCustomerDoc.length === 11 && !isValidCpfDigits(cleanCustomerDoc)) {
        return {
          status: 400,
          body: { success: false, error: "CPF do consumidor inválido. Corrija os dígitos ou envie sem CPF." },
        };
      }
      if (cleanCustomerDoc.length === 14 && !isValidCnpjDigits(cleanCustomerDoc)) {
        return {
          status: 400,
          body: { success: false, error: "CNPJ do consumidor inválido. Corrija os dígitos ou envie sem documento." },
        };
      }
      if (cleanCustomerDoc.length !== 11 && cleanCustomerDoc.length !== 14) {
        return {
          status: 400,
          body: { success: false, error: "Documento do consumidor deve ter 11 dígitos (CPF) ou 14 dígitos (CNPJ)." },
        };
      }
    }

    const baseUrl = `${host}/v2/nfce`;
    const ref = String(order.id || `ord-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, "_");

    const rawItems =
      Array.isArray(order.items) && order.items.length > 0
        ? order.items
        : [{ id: "1", name: "Refeição", quantity: 1, price: Number(order.totalPrice) || 0.01 }];

    const focusItems = rawItems.map((item, index) => {
      const qty = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
      const rawUnit = Number(item.price ?? item.basePrice ?? 0);
      const unitPrice = round2(rawUnit > 0 ? rawUnit : 0.01);
      const valorBruto = round2(unitPrice * qty);
      const unitAccurate = Number((valorBruto / qty).toFixed(6));
      const rawNcm = String(item.ncm || "21069090").replace(/\D/g, "");
      const ncm = rawNcm.length === 8 ? rawNcm : "21069090";
      const rawCfop = String(item.cfop || "5102").replace(/\D/g, "");
      const cfop = rawCfop.length === 4 ? rawCfop : "5102";
      const desc = String(item.name || `Item ${index + 1}`).trim().slice(0, 120) || `Item ${index + 1}`;
      const unitCode = item.isKiloItem && item.weight ? "KG" : "UN";

      return {
        numero_item: index + 1,
        codigo_produto: String(item.id || index + 1).slice(0, 60),
        descricao: desc,
        codigo_ncm: ncm,
        cfop,
        unidade_comercial: unitCode,
        quantidade_comercial: qty,
        valor_unitario_comercial: unitAccurate,
        valor_bruto: valorBruto,
        unidade_tributavel: unitCode,
        quantidade_tributavel: qty,
        valor_unitario_tributavel: unitAccurate,
        icms_origem: "0",
        icms_situacao_tributaria: "102",
        pis_situacao_tributaria: "07",
        cofins_situacao_tributaria: "07",
      };
    });

    const itemsTotal = round2(focusItems.reduce((acc, it) => acc + it.valor_bruto, 0));
    const targetTotal = round2(Number(order.totalPrice) > 0 ? Number(order.totalPrice) : itemsTotal);
    const diff = round2(targetTotal - itemsTotal);

    if (diff > 0.01) {
      focusItems.push({
        numero_item: focusItems.length + 1,
        codigo_produto: "TAXA-ENTREGA",
        descricao: "Taxa de Entrega / Serviço",
        codigo_ncm: "21069090",
        cfop: "5102",
        unidade_comercial: "UN",
        quantidade_comercial: 1,
        valor_unitario_comercial: diff,
        valor_bruto: diff,
        unidade_tributavel: "UN",
        quantidade_tributavel: 1,
        valor_unitario_tributavel: diff,
        icms_origem: "0",
        icms_situacao_tributaria: "102",
        pis_situacao_tributaria: "07",
        cofins_situacao_tributaria: "07",
      });
    } else if (diff < -0.01) {
      let remainingDiscount = round2(Math.abs(diff));
      for (const it of focusItems) {
        if (remainingDiscount <= 0) break;
        const maxDisc = round2(Math.max(0, it.valor_bruto - 0.01));
        const apply = Math.min(remainingDiscount, maxDisc);
        if (apply > 0) {
          it.valor_desconto = round2(apply);
          remainingDiscount = round2(remainingDiscount - apply);
        }
      }
    }

    const finalPayTotal = round2(
      focusItems.reduce((acc, it) => acc + it.valor_bruto - (it.valor_desconto || 0), 0)
    );

    const buildPaymentEntry = (code, amount, rawLabel) => {
      const entry = {
        forma_pagamento: code,
        valor_pagamento: round2(amount),
      };
      if (["03", "04", "10", "11", "17", "20"].includes(code)) {
        entry.tipo_integracao = "2";
      }
      if (code === "99") {
        entry.descricao_pagamento = String(rawLabel || "Outros").slice(0, 60);
      }
      return entry;
    };

    let formasPagamento = [];
    if (Array.isArray(order.paymentHistory) && order.paymentHistory.length > 0) {
      const mappedHistory = order.paymentHistory
        .filter((p) => Number(p.amount) > 0)
        .map((p) => buildPaymentEntry(mapPaymentMethodToSefaz(p.method), Number(p.amount), p.method));
      const histSum = round2(mappedHistory.reduce((s, p) => s + p.valor_pagamento, 0));
      if (mappedHistory.length > 0 && Math.abs(histSum - finalPayTotal) <= 0.05) {
        const delta = round2(finalPayTotal - histSum);
        mappedHistory[mappedHistory.length - 1].valor_pagamento = round2(
          mappedHistory[mappedHistory.length - 1].valor_pagamento + delta
        );
        formasPagamento = mappedHistory;
      }
    }

    if (formasPagamento.length === 0) {
      const payCode = mapPaymentMethodToSefaz(order.paymentMethod);
      formasPagamento = [buildPaymentEntry(payCode, finalPayTotal, order.paymentMethod)];
    }

    const payload = {
      natureza_operacao: "VENDA AO CONSUMIDOR",
      data_emissao: formatBrazilIsoDate(),
      tipo_documento: "1",
      finalidade_emissao: "1",
      local_destino: "1",
      presenca_comprador: "1",
      consumidor_final: "1",
      modalidade_frete: "9",
      cnpj_emitente: cleanCnpj,
      items: focusItems,
      formas_pagamento: formasPagamento,
    };

    if (cleanCustomerDoc.length === 11) {
      payload.cpf_destinatario = cleanCustomerDoc;
      if (order.customerName) payload.nome_destinatario = String(order.customerName).trim().slice(0, 60);
    } else if (cleanCustomerDoc.length === 14) {
      payload.cnpj_destinatario = cleanCustomerDoc;
      if (order.customerName) payload.nome_destinatario = String(order.customerName).trim().slice(0, 60);
    }

    if (cleanCustomerDoc.length === 11 || cleanCustomerDoc.length === 14) {
      const fiscalAddr = order.customerFiscalAddress || order.payment_details?.fiscal?.address || null;
      if (fiscalAddr && typeof fiscalAddr === "object") {
        const street = String(fiscalAddr.street || "").trim();
        const number = String(fiscalAddr.number || "").trim();
        const complement = String(fiscalAddr.complement || "").trim();
        const neighborhood = String(fiscalAddr.neighborhood || "").trim();
        const city = String(fiscalAddr.city || "").trim();
        const state = String(fiscalAddr.state || "").trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2);
        const zip = String(fiscalAddr.zipCode || "").replace(/\D/g, "").slice(0, 8);

        if (street) payload.logradouro_destinatario = street.slice(0, 60);
        if (number) payload.numero_destinatario = number.slice(0, 60);
        if (complement) payload.complemento_destinatario = complement.slice(0, 60);
        if (neighborhood) payload.bairro_destinatario = neighborhood.slice(0, 60);
        if (city) payload.municipio_destinatario = city.slice(0, 60);
        if (state.length === 2) payload.uf_destinatario = state;
        if (zip.length === 8) payload.cep_destinatario = zip;
      }
    }

    const authHeader = `Basic ${Buffer.from(`${apiKey}:`).toString("base64")}`;
    const response = await fetchWithTimeout(
      `${baseUrl}?ref=${encodeURIComponent(ref)}`,
      {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
      6500
    );

    const rawText = await response.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = { mensagem: rawText };
    }

    if (
      response.status === 422 &&
      (data?.codigo === "ja_autorizada" ||
        data?.codigo === "em_processamento" ||
        String(data?.mensagem || "").toLowerCase().includes("autorizada") ||
        String(data?.mensagem || "").toLowerCase().includes("processamento"))
    ) {
      try {
        const consultRes = await fetchWithTimeout(
          `${baseUrl}/${encodeURIComponent(ref)}`,
          { method: "GET", headers: { Authorization: authHeader } },
          2500
        );
        if (consultRes.ok) {
          const consultData = await consultRes.json().catch(() => null);
          if (consultData) data = consultData;
        }
      } catch {
        // segue com resposta original
      }
    }

    if (String(data?.status || "").toLowerCase() === "processando_autorizacao" && Date.now() - startedAt < 5000) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      try {
        const pollRes = await fetchWithTimeout(
          `${baseUrl}/${encodeURIComponent(ref)}`,
          { method: "GET", headers: { Authorization: authHeader } },
          2500
        );
        if (pollRes.ok) {
          const pollData = await pollRes.json().catch(() => null);
          if (pollData) data = pollData;
        }
      } catch {
        // mantém processando_autorizacao
      }
    }

    const rawFocusStatus = String(data?.status || "").toLowerCase();

    if (!response.ok && rawFocusStatus !== "autorizado" && rawFocusStatus !== "processando_autorizacao") {
      const focusErrMsg = extractFocusErrorMessage(data, `Erro HTTP ${response.status} na Focus NFe`);
      if (order.id) {
        await syncOrderFiscalToSupabase(order.id, host, { ...data, status: "erro_autorizacao" }, focusErrMsg);
      }
      return {
        status: response.status >= 400 && response.status < 500 ? response.status : 502,
        body: { success: false, error: focusErrMsg, data },
      };
    }

    if (rawFocusStatus === "erro_autorizacao" || rawFocusStatus === "rejeitado" || rawFocusStatus === "denegado") {
      const sefazMsg = extractFocusErrorMessage(data, "Rejeição na SEFAZ");
      if (order.id) {
        await syncOrderFiscalToSupabase(order.id, host, data, sefazMsg);
      }
      return {
        status: 422,
        body: { success: false, error: sefazMsg, data },
      };
    }

    const normalizedData = {
      ...data,
      caminho_danfe: normalizeFocusUrl(host, data?.caminho_danfe),
      caminho_xml_nota_fiscal: normalizeFocusUrl(host, data?.caminho_xml_nota_fiscal || data?.caminho_xml),
      qrcode_url: normalizeFocusUrl(host, data?.qrcode_url),
      url_consulta_nf: normalizeFocusUrl(host, data?.url_consulta_nf),
    };

    if (order.id) {
      await syncOrderFiscalToSupabase(order.id, host, normalizedData);
    }

    return {
      status: 200,
      body: { success: true, simulated: false, data: normalizedData },
    };
  } catch (err) {
    console.error("Error in handleEmitNfe:", err);
    const isAbort = err?.name === "AbortError" || String(err?.message || "").includes("abort");
    return {
      status: isAbort ? 504 : 500,
      body: {
        success: false,
        error: isAbort
          ? "A Focus NFe/SEFAZ demorou para responder (timeout). Aguarde alguns segundos e clique em Consultar Nota."
          : `Falha de comunicação com Focus NFe/SEFAZ: ${err?.message || "Erro desconhecido"}`,
      },
    };
  }
}

async function handleConsultNfe(rawBody) {
  try {
    const { orderId, restaurantId } = rawBody || {};
    if (!orderId || !restaurantId) {
      return { status: 400, body: { success: false, error: "orderId e restaurantId são obrigatórios." } };
    }

    const creds = await resolveFocusRestaurantCredentials({ id: restaurantId }, Number(restaurantId));
    if (!creds.apiKey) {
      return {
        status: 400,
        body: { success: false, error: "Token da Focus NFe não configurado para este restaurante." },
      };
    }

    const ref = String(orderId).replace(/[^a-zA-Z0-9_-]/g, "_");
    const authHeader = `Basic ${Buffer.from(`${creds.apiKey}:`).toString("base64")}`;
    const consultRes = await fetchWithTimeout(
      `${creds.host}/v2/nfce/${encodeURIComponent(ref)}`,
      { method: "GET", headers: { Authorization: authHeader } },
      6500
    );

    const rawText = await consultRes.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = { mensagem: rawText };
    }

    if (!consultRes.ok) {
      return {
        status: consultRes.status >= 400 ? consultRes.status : 502,
        body: {
          success: false,
          error: extractFocusErrorMessage(data, `NFC-e não encontrada na Focus NFe (${consultRes.status}).`),
          data,
        },
      };
    }

    const normalizedData = {
      ...data,
      caminho_danfe: normalizeFocusUrl(creds.host, data?.caminho_danfe),
      caminho_xml_nota_fiscal: normalizeFocusUrl(creds.host, data?.caminho_xml_nota_fiscal || data?.caminho_xml),
      qrcode_url: normalizeFocusUrl(creds.host, data?.qrcode_url),
      url_consulta_nf: normalizeFocusUrl(creds.host, data?.url_consulta_nf),
    };

    await syncOrderFiscalToSupabase(String(orderId), creds.host, normalizedData);
    return { status: 200, body: { success: true, data: normalizedData } };
  } catch (err) {
    console.error("Error in handleConsultNfe:", err);
    return {
      status: 500,
      body: { success: false, error: err?.message || "Erro ao consultar NFC-e na Focus NFe." },
    };
  }
}

async function handleCancelNfe(rawBody) {
  try {
    const { orderId, restaurantId, justificativa } = rawBody || {};
    const cleanReason = String(justificativa || "").trim();
    if (!orderId || !restaurantId) {
      return { status: 400, body: { success: false, error: "orderId e restaurantId são obrigatórios." } };
    }
    if (cleanReason.length < 15) {
      return {
        status: 400,
        body: {
          success: false,
          error: "A justificativa de cancelamento na SEFAZ deve ter no mínimo 15 caracteres.",
        },
      };
    }

    const creds = await resolveFocusRestaurantCredentials({ id: restaurantId }, Number(restaurantId));
    if (!creds.apiKey) {
      return {
        status: 400,
        body: { success: false, error: "Token da Focus NFe não configurado para este restaurante." },
      };
    }

    const ref = String(orderId).replace(/[^a-zA-Z0-9_-]/g, "_");
    const authHeader = `Basic ${Buffer.from(`${creds.apiKey}:`).toString("base64")}`;
    const cancelRes = await fetchWithTimeout(
      `${creds.host}/v2/nfce/${encodeURIComponent(ref)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ justificativa: cleanReason }),
      },
      7500
    );

    const rawText = await cancelRes.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = { mensagem: rawText };
    }

    if (!cancelRes.ok) {
      return {
        status: cancelRes.status >= 400 ? cancelRes.status : 502,
        body: {
          success: false,
          error: extractFocusErrorMessage(data, `Falha ao cancelar NFC-e na Focus NFe (${cancelRes.status}).`),
          data,
        },
      };
    }

    await syncOrderFiscalToSupabase(String(orderId), creds.host, {
      ...data,
      status: data?.status || "cancelado",
      mensagem_sefaz: data?.mensagem_sefaz || "NFC-e cancelada na SEFAZ.",
    });

    return { status: 200, body: { success: true, data } };
  } catch (err) {
    console.error("Error in handleCancelNfe:", err);
    return {
      status: 500,
      body: { success: false, error: err?.message || "Erro ao cancelar NFC-e na Focus NFe." },
    };
  }
}

async function handleDownloadXml(orderIdRaw) {
  try {
    const orderId = String(orderIdRaw || "").trim();
    if (!orderId) {
      return { status: 400, jsonBody: { error: "orderId é obrigatório." } };
    }

    const orderRes = await supabaseRest(
      `orders?id=eq.${encodeURIComponent(orderId)}&select=id,fiscal_xml_url,fiscal_key,payment_details&limit=1`
    );
    const orderRow = orderRes.ok && Array.isArray(orderRes.data) ? orderRes.data[0] : null;
    if (!orderRow) {
      return { status: 404, jsonBody: { error: "Pedido não encontrado." } };
    }

    const xmlUrl = String(orderRow.fiscal_xml_url || orderRow.payment_details?.fiscal?.xml_url || "").trim();
    if (!xmlUrl) {
      return {
        status: 404,
        jsonBody: { error: "URL do XML oficial da Focus NFe ainda não disponível para este pedido." },
      };
    }

    let parsed;
    try {
      parsed = new URL(xmlUrl);
    } catch {
      return { status: 400, jsonBody: { error: "URL de XML inválida." } };
    }

    const isAllowedHost =
      parsed.protocol === "https:" &&
      (parsed.hostname.endsWith(".focusnfe.com.br") ||
        parsed.hostname === "focusnfe.com.br" ||
        parsed.hostname.endsWith(".amazonaws.com"));

    if (!isAllowedHost) {
      return { status: 403, jsonBody: { error: "Domínio de XML não autorizado." } };
    }

    const xmlResp = await fetchWithTimeout(parsed.toString(), {}, 6500);
    if (!xmlResp.ok) {
      return {
        status: 502,
        jsonBody: { error: `Erro ao baixar XML da Focus NFe (HTTP ${xmlResp.status}).` },
      };
    }

    const xmlBody = await xmlResp.text();
    const fileName = `NFe${orderRow.fiscal_key || orderId}.xml`;
    return { status: 200, xmlBody, fileName };
  } catch (err) {
    console.error("Error in handleDownloadXml:", err);
    return { status: 500, jsonBody: { error: "Erro ao obter XML oficial da Focus NFe." } };
  }
}

async function handleFiscalWebhook(params) {
  try {
    const configuredSecret = getEnv("FISCAL_WEBHOOK_SECRET");
    if (configuredSecret) {
      const provided = params.tokenQuery || params.tokenHeader;
      if (provided !== configuredSecret) {
        return { status: 401, body: { error: "Unauthorized" } };
      }
    }

    const payload = params.body || {};
    const orderRef = String(payload.referencia || payload.ref || "").trim();
    if (!orderRef) {
      return { status: 400, body: { error: "Referência (order_id) ausente no webhook." } };
    }

    let webhookHost = "https://api.focusnfe.com.br";
    const ordRes = await supabaseRest(
      `orders?id=eq.${encodeURIComponent(orderRef)}&select=restaurant_id&limit=1`
    );
    const ordRow = ordRes.ok && Array.isArray(ordRes.data) ? ordRes.data[0] : null;

    if (ordRow?.restaurant_id) {
      const restRes = await supabaseRest(
        `restaurants?id=eq.${Number(ordRow.restaurant_id)}&select=fiscal_env&limit=1`
      );
      const restRow = restRes.ok && Array.isArray(restRes.data) ? restRes.data[0] : null;
      if (restRow?.fiscal_env !== "producao") {
        webhookHost = "https://homologacao.focusnfe.com.br";
      }
    }

    await syncOrderFiscalToSupabase(orderRef, webhookHost, payload);
    return { status: 200, body: { success: true } };
  } catch (err) {
    console.error("Error in handleFiscalWebhook:", err);
    return { status: 500, body: { error: "Erro interno processando webhook." } };
  }
}

async function handleFiscalExport(query) {
  try {
    const { restaurantId, startDate, endDate } = query;
    if (!restaurantId || !startDate || !endDate) {
      return { status: 400, body: { error: "Parâmetros inválidos." } };
    }

    const res = await supabaseRest(
      `orders?restaurant_id=eq.${Number(restaurantId)}&fiscal_status=eq.autorizado&timestamp=gte.${encodeURIComponent(
        startDate
      )}&timestamp=lte.${encodeURIComponent(
        endDate
      )}&select=id,fiscal_xml_url,fiscal_danfe_url,order_number,fiscal_key`
    );

    if (!res.ok) {
      return { status: 500, body: { error: "Erro ao buscar arquivos fiscais." } };
    }

    return { status: 200, body: { success: true, files: res.data || [] } };
  } catch (err) {
    console.error("Error in handleFiscalExport:", err);
    return { status: 500, body: { error: "Erro ao buscar arquivos fiscais." } };
  }
}

const sendJson = (res, status, payload) => {
  if (res.headersSent) return;
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
};

const readJsonBody = async (req) => {
  if (req?.body !== undefined && req?.body !== null) {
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

  if (!req || req.readableEnded || typeof req.on !== "function") return {};

  return new Promise((resolve) => {
    const chunks = [];
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };

    const timer = setTimeout(() => finish({}), 3000);

    req.on("data", (chunk) => {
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

export default async function handler(req, res) {
  try {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-webhook-token");

    if (req.method === "OPTIONS") {
      res.statusCode = 200;
      res.end("ok");
      return;
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(req.url || "/", "http://localhost");
    } catch {
      parsedUrl = new URL("/", "http://localhost");
    }

    const rawQueryAction = Array.isArray(req.query?.action) ? req.query.action[0] : req.query?.action;
    const urlAction = parsedUrl.searchParams.get("action");
    const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
    const lastSeg = pathSegments[pathSegments.length - 1] || "";
    const pathAction = lastSeg !== "fiscal" && lastSeg !== "fiscal.mjs" ? lastSeg : "";
    const action = String(rawQueryAction || urlAction || pathAction || "")
      .replace(/^\/+|\/+$/g, "")
      .trim();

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
      const tokenHeader =
        typeof req.headers?.["x-webhook-token"] === "string" ? req.headers["x-webhook-token"] : undefined;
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
  } catch (err) {
    console.error("[Vercel Fiscal Action Error]:", err);
    return sendJson(res, 500, {
      success: false,
      error: err?.message || "Erro interno no endpoint fiscal.",
    });
  }
}
