import { supabase } from "./supabase";

export const shippingStatuses = [
  "Kayit olusturuldu",
  "Kargoya verildi",
  "Transfer merkezinde",
  "Dagitimda",
  "Teslim edildi",
  "Teslim edilemedi",
  "Iade surecinde",
  "Iade edildi",
  "Iptal",
];

export const localShippingProviders = [
  { id: "manual", name: "Manuel takip", adapterKey: "manual", trackingUrlTemplate: "" },
  { id: "yurtici", name: "Yurtici Kargo", adapterKey: "yurtici", trackingUrlTemplate: "" },
  { id: "aras", name: "Aras Kargo", adapterKey: "aras", trackingUrlTemplate: "" },
  { id: "mng", name: "MNG Kargo", adapterKey: "mng", trackingUrlTemplate: "" },
  { id: "surat", name: "Surat Kargo", adapterKey: "surat", trackingUrlTemplate: "" },
];

function failure(error) {
  return { status: "error", message: error?.message || "Kargo takip islemi tamamlanamadi." };
}

function mapProvider(row) {
  return {
    id: row.id,
    name: row.name,
    adapterKey: row.adapter_key,
    trackingUrlTemplate: row.tracking_url_template || "",
    isActive: row.is_active,
  };
}

function mapShipment(row) {
  return {
    id: row.id,
    bookOrderId: row.book_order_id,
    institutionId: row.institution_id,
    providerId: row.provider_id,
    trackingNumber: row.tracking_number,
    status: row.status,
    recipientName: row.recipient_name || "",
    recipientCity: row.recipient_city || "",
    shippedAt: row.shipped_at || "",
    estimatedDeliveryAt: row.estimated_delivery_at || "",
    deliveredAt: row.delivered_at || "",
    lastEventAt: row.last_event_at || "",
    lastEventDescription: row.last_event_description || "",
    lastSyncedAt: row.last_synced_at || "",
    syncStatus: row.sync_status,
    syncError: row.sync_error || "",
  };
}

function mapEvent(row) {
  return {
    id: row.id,
    shipmentId: row.shipment_id,
    externalEventId: row.external_event_id || "",
    status: row.status,
    description: row.description,
    location: row.location || "",
    eventAt: row.event_at,
  };
}

export async function loadShippingData() {
  if (!supabase) return { status: "local_only", data: null };
  const [providers, shipments, events] = await Promise.all([
    supabase.from("shipping_providers").select("*").eq("is_active", true).order("name"),
    supabase.from("shipments").select("*").order("created_at", { ascending: false }),
    supabase.from("shipment_events").select("*").order("event_at", { ascending: false }),
  ]);
  const error = providers.error || shipments.error || events.error;
  if (error) return { ...failure(error), data: null };
  return {
    status: "ready",
    data: {
      providers: providers.data.map(mapProvider),
      shipments: shipments.data.map(mapShipment),
      events: events.data.map(mapEvent),
    },
  };
}

export async function createShipment(shipment) {
  const { data, error } = await supabase
    .from("shipments")
    .insert({
      book_order_id: shipment.bookOrderId,
      institution_id: shipment.institutionId,
      provider_id: shipment.providerId,
      tracking_number: shipment.trackingNumber,
      status: shipment.status,
      recipient_name: shipment.recipientName || null,
      recipient_city: shipment.recipientCity || null,
      shipped_at: shipment.shippedAt || null,
      estimated_delivery_at: shipment.estimatedDeliveryAt || null,
      last_event_at: shipment.lastEventAt || null,
      last_event_description: shipment.lastEventDescription || null,
      sync_status: shipment.syncStatus || "Bekliyor",
    })
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapShipment(data) };
}

export async function updateShipment(shipment) {
  const deliveredAt = shipment.status === "Teslim edildi" ? shipment.deliveredAt || new Date().toISOString() : null;
  const { data, error } = await supabase
    .from("shipments")
    .update({
      status: shipment.status,
      delivered_at: deliveredAt,
      last_event_at: shipment.lastEventAt || new Date().toISOString(),
      last_event_description: shipment.lastEventDescription || null,
      last_synced_at: shipment.lastSyncedAt || null,
      sync_status: shipment.syncStatus || "Bekliyor",
      sync_error: shipment.syncError || null,
    })
    .eq("id", shipment.id)
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapShipment(data) };
}

export async function createShipmentEvent(event) {
  const { data, error } = await supabase
    .from("shipment_events")
    .insert({
      shipment_id: event.shipmentId,
      external_event_id: event.externalEventId || null,
      status: event.status,
      description: event.description,
      location: event.location || null,
      event_at: event.eventAt,
    })
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapEvent(data) };
}

async function authorizationHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function loadShippingProviderStates() {
  const response = await fetch("/api/shipping/track", {
    headers: await authorizationHeaders(),
    cache: "no-store",
  });
  const payload = await response.json();
  return response.ok
    ? { status: "ready", data: payload.providers }
    : { status: "error", message: payload.message || "Kargo baglanti durumu alinamadi." };
}

export async function syncShipmentWithProvider(shipment) {
  const response = await fetch("/api/shipping/track", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(await authorizationHeaders()),
    },
    body: JSON.stringify({
      providerId: shipment.providerId,
      trackingNumber: shipment.trackingNumber,
    }),
  });
  const payload = await response.json();
  return response.ok ? payload : { ...payload, status: payload.status || "error" };
}
