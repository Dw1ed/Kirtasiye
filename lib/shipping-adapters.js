const providerConfig = {
  yurtici: {
    name: "Yurtici Kargo",
    url: process.env.YURTICI_CARGO_TRACKING_URL,
    apiKey: process.env.YURTICI_CARGO_API_KEY,
    username: process.env.YURTICI_CARGO_USERNAME,
    password: process.env.YURTICI_CARGO_PASSWORD,
  },
  aras: {
    name: "Aras Kargo",
    url: process.env.ARAS_CARGO_TRACKING_URL,
    apiKey: process.env.ARAS_CARGO_API_KEY,
    username: process.env.ARAS_CARGO_USERNAME,
    password: process.env.ARAS_CARGO_PASSWORD,
  },
  mng: {
    name: "MNG Kargo",
    url: process.env.MNG_CARGO_TRACKING_URL,
    apiKey: process.env.MNG_CARGO_API_KEY,
    username: process.env.MNG_CARGO_USERNAME,
    password: process.env.MNG_CARGO_PASSWORD,
  },
  surat: {
    name: "Surat Kargo",
    url: process.env.SURAT_CARGO_TRACKING_URL,
    apiKey: process.env.SURAT_CARGO_API_KEY,
    username: process.env.SURAT_CARGO_USERNAME,
    password: process.env.SURAT_CARGO_PASSWORD,
  },
};

const statusAliases = [
  [["teslim edildi", "delivered"], "Teslim edildi"],
  [["dagitimda", "dağıtımda", "out for delivery"], "Dagitimda"],
  [["teslim edilemedi", "failed delivery", "undelivered"], "Teslim edilemedi"],
  [["iade edildi", "returned"], "Iade edildi"],
  [["iade", "return"], "Iade surecinde"],
  [["transfer", "aktarma", "in transit"], "Transfer merkezinde"],
  [["kargoya verildi", "kabul edildi", "shipped", "accepted"], "Kargoya verildi"],
];

function normalizedStatus(value) {
  const text = String(value || "").toLocaleLowerCase("tr");
  return statusAliases.find(([aliases]) => aliases.some((alias) => text.includes(alias)))?.[1] || "Kargoya verildi";
}

function firstValue(source, keys) {
  if (!source || typeof source !== "object") return "";
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) return source[key];
  }
  return "";
}

function normalizePayload(payload) {
  const root = payload?.data || payload?.result || payload?.shipment || payload;
  const rawStatus = firstValue(root, ["status", "shipmentStatus", "cargoStatus", "state", "durum"]);
  const description = firstValue(root, [
    "description",
    "statusDescription",
    "lastEventDescription",
    "message",
    "aciklama",
  ]);
  const location = firstValue(root, ["location", "branch", "city", "lastLocation", "konum", "sube"]);
  const eventAt = firstValue(root, ["eventAt", "eventDate", "updatedAt", "date", "tarih"]);
  const rawEvents = firstValue(root, ["events", "movements", "history", "hareketler"]);

  return {
    status: normalizedStatus(rawStatus || description),
    description: String(description || rawStatus || "Kargo durumu guncellendi."),
    location: String(location || ""),
    eventAt: eventAt ? new Date(eventAt).toISOString() : new Date().toISOString(),
    events: Array.isArray(rawEvents)
      ? rawEvents.map((event, index) => {
          const eventStatus = firstValue(event, ["status", "state", "durum", "description", "aciklama"]);
          const eventDescription = firstValue(event, ["description", "message", "aciklama", "status"]);
          const eventLocation = firstValue(event, ["location", "branch", "city", "konum", "sube"]);
          const eventDate = firstValue(event, ["eventAt", "eventDate", "date", "tarih"]);
          return {
            externalEventId: String(firstValue(event, ["id", "eventId", "code"]) || index),
            status: normalizedStatus(eventStatus),
            description: String(eventDescription || eventStatus || "Kargo hareketi"),
            location: String(eventLocation || ""),
            eventAt: eventDate ? new Date(eventDate).toISOString() : new Date().toISOString(),
          };
        })
      : [],
  };
}

function requestHeaders(config) {
  const headers = { Accept: "application/json" };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  if (!config.apiKey && config.username && config.password) {
    headers.Authorization = `Basic ${Buffer.from(`${config.username}:${config.password}`).toString("base64")}`;
  }
  return headers;
}

export function shippingProviderState(providerId) {
  if (providerId === "manual") return { configured: true, mode: "manual", name: "Manuel takip" };
  const config = providerConfig[providerId];
  return {
    configured: Boolean(config?.url && (config.apiKey || (config.username && config.password))),
    mode: "api",
    name: config?.name || providerId,
  };
}

export async function trackWithProvider(providerId, trackingNumber) {
  if (providerId === "manual") {
    return { status: "manual", message: "Bu gonderi manuel takip modunda." };
  }

  const config = providerConfig[providerId];
  if (!config) return { status: "error", message: "Desteklenmeyen kargo firmasi." };
  if (!config.url || (!config.apiKey && !(config.username && config.password))) {
    return {
      status: "configuration_required",
      message: `${config.name} kurumsal API adresi ve erisim bilgileri tanimlanmamis.`,
    };
  }

  const url = config.url.replace("{trackingNumber}", encodeURIComponent(trackingNumber));
  const response = await fetch(url, {
    method: "GET",
    headers: requestHeaders(config),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    return {
      status: "error",
      responseCode: response.status,
      message: `${config.name} takip servisi ${response.status} yaniti verdi.`,
    };
  }

  if (typeof payload !== "object") {
    return {
      status: "error",
      responseCode: response.status,
      message: `${config.name} JSON olmayan bir cevap verdi; firma adaptor eslemesi gerekiyor.`,
    };
  }

  return {
    status: "ready",
    responseCode: response.status,
    data: normalizePayload(payload),
  };
}
