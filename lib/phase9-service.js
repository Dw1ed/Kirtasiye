import { supabase } from "./supabase";

function failure(error) {
  return { status: "error", message: error?.message || "Faz 9 veritabani islemi tamamlanamadi." };
}

function mapTrial(row) {
  return {
    id: row.id,
    institutionId: row.institution_id,
    title: row.title,
    grade: row.grade || "",
    examDate: row.exam_date,
    preparationDeadline: row.preparation_deadline,
    quantity: row.quantity,
    status: row.status,
    autoCreateOperation: row.auto_create_operation,
    operationId: row.operation_id || "",
    notes: row.notes || "",
  };
}

function mapBookOrder(row) {
  return {
    id: row.id,
    institutionId: row.institution_id,
    orderNo: row.order_no,
    title: row.title,
    publisher: row.publisher || "",
    quantity: row.quantity,
    requestedDate: row.requested_date,
    deadline: row.deadline || "",
    status: row.status,
    owner: row.owner || "",
    operationId: row.operation_id || "",
    notes: row.notes || "",
  };
}

export async function loadPhase9Data() {
  const [trials, orders] = await Promise.all([
    supabase.from("trial_calendar_entries").select("*").order("exam_date"),
    supabase.from("book_orders").select("*").order("created_at", { ascending: false }),
  ]);
  const error = trials.error || orders.error;
  if (error) return { ...failure(error), data: null };
  return {
    status: "ready",
    data: {
      trialSchedules: trials.data.map(mapTrial),
      bookOrders: orders.data.map(mapBookOrder),
    },
  };
}

export async function createTrialSchedule(schedule) {
  const { data, error } = await supabase
    .from("trial_calendar_entries")
    .insert({
      institution_id: schedule.institutionId,
      title: schedule.title,
      grade: schedule.grade || null,
      exam_date: schedule.examDate,
      preparation_deadline: schedule.preparationDeadline,
      quantity: Number(schedule.quantity || 0),
      status: schedule.status || "Planlandi",
      auto_create_operation: Boolean(schedule.autoCreateOperation),
      operation_id: schedule.operationId || null,
      notes: schedule.notes || null,
    })
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapTrial(data) };
}

export async function updateTrialSchedule(schedule) {
  const { data, error } = await supabase
    .from("trial_calendar_entries")
    .update({
      status: schedule.status,
      operation_id: schedule.operationId || null,
      quantity: Number(schedule.quantity || 0),
      notes: schedule.notes || null,
    })
    .eq("id", schedule.id)
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapTrial(data) };
}

export async function createBookOrder(order) {
  const { data, error } = await supabase
    .from("book_orders")
    .insert({
      institution_id: order.institutionId,
      order_no: order.orderNo,
      title: order.title,
      publisher: order.publisher || null,
      quantity: Number(order.quantity || 0),
      requested_date: order.requestedDate,
      deadline: order.deadline || null,
      status: order.status || "Talep alindi",
      owner: order.owner || null,
      operation_id: order.operationId || null,
      notes: order.notes || null,
    })
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapBookOrder(data) };
}

export async function updateBookOrder(order) {
  const { data, error } = await supabase
    .from("book_orders")
    .update({
      status: order.status,
      owner: order.owner || null,
      operation_id: order.operationId || null,
      deadline: order.deadline || null,
      notes: order.notes || null,
    })
    .eq("id", order.id)
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapBookOrder(data) };
}
