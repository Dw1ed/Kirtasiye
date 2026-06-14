import { supabase } from "./supabase";

function failure(error) {
  return { status: "error", message: error?.message || "Faz 4-7 veritabani islemi tamamlanamadi." };
}

const financeFromDb = (row) => ({
  id: row.id,
  operationId: row.operation_id,
  institutionId: row.institution_id,
  unitPrice: Number(row.unit_price),
  costPrice: Number(row.cost_price),
  quantity: row.quantity,
  invoiceNo: row.invoice_no || "",
  paymentStatus: row.payment_status,
  paidAmount: Number(row.paid_amount),
  dueDate: row.due_date || "",
  notes: row.notes || "",
});

const stockFromDb = (row) => ({
  id: row.id,
  name: row.name,
  template: row.template,
  onHand: row.on_hand,
  minimumLevel: row.minimum_level,
});

const qualityFromDb = (row) => ({
  id: row.id,
  operationId: row.operation_id,
  checkKey: row.check_key,
  label: row.label,
  completed: row.completed,
  completedBy: row.completed_by || "",
  completedAt: row.completed_at || "",
  note: row.note || "",
});

const notificationFromDb = (row) => ({
  id: row.id,
  operationId: row.operation_id || "",
  recipient: row.recipient,
  audience: row.audience,
  channel: row.channel,
  title: row.title,
  description: row.description || "",
  priority: row.priority,
  status: row.status,
  sentAt: row.sent_at || "",
});

const syncRunFromDb = (row) => ({
  id: row.id,
  direction: row.direction,
  status: row.status,
  recordCount: row.record_count,
  message: row.message || "",
  actorName: row.actor_name || "",
  createdAt: row.created_at,
});

export async function loadPhase4To7Data() {
  const [finance, stock, quality, notifications, syncRuns] = await Promise.all([
    supabase.from("finance_records").select("*").order("created_at", { ascending: false }),
    supabase.from("stock_items").select("*").order("name"),
    supabase.from("quality_checks").select("*").order("created_at"),
    supabase.from("notification_records").select("*").order("created_at", { ascending: false }),
    supabase.from("sync_runs").select("*").order("created_at", { ascending: false }).limit(20),
  ]);
  const error = finance.error || stock.error || quality.error || notifications.error || syncRuns.error;
  if (error) return { ...failure(error), data: null };
  return {
    status: "ready",
    data: {
      financeRecords: finance.data.map(financeFromDb),
      stockItems: stock.data.map(stockFromDb),
      qualityChecks: quality.data.map(qualityFromDb),
      notificationRecords: notifications.data.map(notificationFromDb),
      syncRuns: syncRuns.data.map(syncRunFromDb),
    },
  };
}

export async function saveFinanceRecord(record) {
  const { data, error } = await supabase.from("finance_records").upsert({
    operation_id: record.operationId,
    institution_id: record.institutionId,
    unit_price: Number(record.unitPrice || 0),
    cost_price: Number(record.costPrice || 0),
    quantity: Number(record.quantity || 0),
    invoice_no: record.invoiceNo || null,
    payment_status: record.paymentStatus,
    paid_amount: Number(record.paidAmount || 0),
    due_date: record.dueDate || null,
    notes: record.notes || null,
  }, { onConflict: "operation_id" }).select().single();
  return error ? failure(error) : { status: "ready", data: financeFromDb(data) };
}

export async function saveStockItem(item, movement = null) {
  const { data, error } = await supabase.from("stock_items").upsert({
    id: item.id,
    name: item.name,
    template: item.template,
    on_hand: Number(item.onHand || 0),
    minimum_level: Number(item.minimumLevel || 0),
  }, { onConflict: "id" }).select().single();
  if (error) return failure(error);
  if (movement) {
    const movementResult = await supabase.from("stock_movements").insert({
      stock_item_id: item.id,
      movement_type: movement.type,
      quantity: Number(movement.quantity),
      description: movement.description || null,
      actor_name: movement.actorName || null,
    });
    if (movementResult.error) return failure(movementResult.error);
  }
  return { status: "ready", data: stockFromDb(data) };
}

export async function saveQualityCheck(check) {
  const { data, error } = await supabase.from("quality_checks").upsert({
    operation_id: check.operationId,
    check_key: check.checkKey,
    label: check.label,
    completed: check.completed,
    completed_by: check.completedBy || null,
    completed_at: check.completedAt || null,
    note: check.note || null,
  }, { onConflict: "operation_id,check_key" }).select().single();
  return error ? failure(error) : { status: "ready", data: qualityFromDb(data) };
}

export async function saveNotificationRecord(notification) {
  const { data, error } = await supabase.from("notification_records").upsert({
    id: notification.id,
    operation_id: notification.operationId || null,
    recipient: notification.recipient,
    audience: notification.audience,
    channel: notification.channel,
    title: notification.title,
    description: notification.description || null,
    priority: notification.priority,
    status: notification.status,
    sent_at: notification.sentAt || null,
  }, { onConflict: "id" }).select().single();
  return error ? failure(error) : { status: "ready", data: notificationFromDb(data) };
}

export async function createSyncRun(run) {
  const { data, error } = await supabase.from("sync_runs").insert({
    direction: run.direction,
    status: run.status,
    record_count: Number(run.recordCount || 0),
    message: run.message || null,
    actor_name: run.actorName || null,
  }).select().single();
  return error ? failure(error) : { status: "ready", data: syncRunFromDb(data) };
}
