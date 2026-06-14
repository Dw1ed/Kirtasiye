import { isSupabaseConfigured, supabase } from "./supabase";

function classifyError(error) {
  if (!error) return null;

  if (error.code === "PGRST205" || error.code === "42P01" || error.status === 404) {
    return "setup_required";
  }

  if (error.status === 401 || error.status === 403 || error.code === "42501") {
    return "auth_required";
  }

  return "error";
}

export async function checkDatabaseStatus() {
  if (!isSupabaseConfigured || !supabase) {
    return { status: "not_configured", message: "Supabase ortam degiskenleri eksik." };
  }

  const { error } = await supabase.from("institutions").select("id").limit(1);
  const classified = classifyError(error);

  if (classified === "setup_required") {
    return {
      status: "setup_required",
      message: "Supabase baglantisi kuruldu, Faz 7 tablolari henuz olusturulmadi.",
    };
  }

  if (error) {
    return { status: classified, message: error.message };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return {
      status: "auth_required",
      message: "Veritabani hazir. Bulut senkronizasyonu icin Supabase Auth oturumu gerekli.",
    };
  }

  return {
    status: "ready",
    message: "Supabase veritabani ve kullanici oturumu hazir.",
    user: session.user,
  };
}

function mapInstitutionToDb(institution) {
  return {
    id: institution.id,
    name: institution.name,
    city: institution.city || null,
    contact: institution.contact || null,
    team: institution.team || null,
    capacity: Number(institution.capacity || 0),
  };
}

function mapOperationToDb(operation) {
  return {
    id: operation.id,
    institution_id: operation.institutionId,
    template: operation.template,
    status: operation.status,
    owner: operation.owner,
    planned_date: operation.plannedDate || null,
    deadline: operation.deadline || null,
    auto_quantity: Number(operation.autoQuantity || 0),
    manual_quantity:
      operation.manualQuantity === "" || operation.manualQuantity === null
        ? null
        : Number(operation.manualQuantity),
    notes: operation.notes || null,
    created_at: operation.createdAt || new Date().toISOString(),
  };
}

function mapResultToDb(result) {
  return {
    id: result.id,
    operation_id: result.operationId,
    institution_id: result.institutionId,
    title: result.title,
    status: result.status,
    record_count: Number(result.recordCount || 0),
    verified_by: result.verifiedBy || null,
    ready_at: result.readyAt || null,
    note: result.note || null,
  };
}

function mapUploadToDb(upload) {
  return {
    id: upload.id,
    operation_id: upload.operationId || null,
    institution_id: upload.institutionId,
    file_name: upload.fileName,
    file_type: upload.type,
    status: upload.status,
    uploaded_at: upload.uploadedAt || null,
    verified_at: upload.verifiedAt || null,
    note: upload.note || null,
  };
}

function mapActivityToDb(log) {
  return {
    id: log.id,
    operation_id: log.operationId || null,
    actor_id: null,
    actor_name: log.actor || "Sistem",
    log_type: log.type,
    title: log.title,
    description: log.description || null,
    created_at: log.createdAt || new Date().toISOString(),
  };
}

function mapInstitutionFromDb(row) {
  return {
    id: row.id,
    name: row.name,
    city: row.city || "",
    contact: row.contact || "",
    team: row.team || "",
    capacity: row.capacity,
    open: 0,
  };
}

function mapOperationFromDb(row) {
  return {
    id: row.id,
    institutionId: row.institution_id,
    template: row.template,
    status: row.status,
    owner: row.owner,
    plannedDate: row.planned_date || "",
    deadline: row.deadline || "",
    autoQuantity: row.auto_quantity,
    manualQuantity: row.manual_quantity ?? "",
    notes: row.notes || "",
    createdAt: row.created_at?.slice(0, 10) || "",
  };
}

function mapResultFromDb(row) {
  return {
    id: row.id,
    operationId: row.operation_id,
    institutionId: row.institution_id,
    title: row.title,
    status: row.status,
    recordCount: row.record_count,
    verifiedBy: row.verified_by || "",
    readyAt: row.ready_at || "",
    note: row.note || "",
  };
}

function mapUploadFromDb(row) {
  return {
    id: row.id,
    operationId: row.operation_id || "",
    institutionId: row.institution_id,
    fileName: row.file_name,
    type: row.file_type,
    status: row.status,
    uploadedAt: row.uploaded_at || "",
    verifiedAt: row.verified_at || "",
    note: row.note || "",
  };
}

function mapActivityFromDb(row) {
  return {
    id: row.id,
    operationId: row.operation_id || "",
    actor: row.actor_name,
    type: row.log_type,
    title: row.title,
    description: row.description || "",
    createdAt: row.created_at?.slice(0, 10) || "",
  };
}

export async function loadSupabaseData() {
  const status = await checkDatabaseStatus();
  if (status.status !== "ready") return { ...status, data: null };

  const [institutions, operations, results, uploads, activityLogs] = await Promise.all([
    supabase.from("institutions").select("*").order("name"),
    supabase.from("operations").select("*").order("created_at", { ascending: false }),
    supabase.from("operation_results").select("*").order("created_at", { ascending: false }),
    supabase.from("operation_uploads").select("*").order("created_at", { ascending: false }),
    supabase.from("activity_logs").select("*").order("created_at", { ascending: false }),
  ]);

  const firstError = [institutions, operations, results, uploads, activityLogs].find((result) => result.error)?.error;
  if (firstError) {
    return { status: classifyError(firstError), message: firstError.message, data: null };
  }

  return {
    status: "ready",
    message: "Supabase verileri yuklendi.",
    data: {
      institutions: institutions.data.map(mapInstitutionFromDb),
      operations: operations.data.map(mapOperationFromDb),
      results: results.data.map(mapResultFromDb),
      uploads: uploads.data.map(mapUploadFromDb),
      activityLogs: activityLogs.data.map(mapActivityFromDb),
    },
  };
}

export async function syncLocalDataToSupabase({
  institutions,
  operations,
  results,
  uploads,
  activityLogs,
}) {
  const status = await checkDatabaseStatus();
  if (status.status !== "ready") return status;

  const steps = [
    ["institutions", institutions.map(mapInstitutionToDb)],
    ["operations", operations.map(mapOperationToDb)],
    ["operation_results", results.map(mapResultToDb)],
    ["operation_uploads", uploads.map(mapUploadToDb)],
    ["activity_logs", activityLogs.map(mapActivityToDb)],
  ];

  for (const [table, rows] of steps) {
    if (rows.length === 0) continue;
    const { error } = await supabase.from(table).upsert(rows, { onConflict: "id" });
    if (error) {
      return { status: classifyError(error), message: `${table}: ${error.message}` };
    }
  }

  return {
    status: "ready",
    message: `${operations.length} operasyon ve bagli kayitlar Supabase'e aktarildi.`,
  };
}

export async function saveOperationToSupabase(operation) {
  const status = await checkDatabaseStatus();
  if (status.status !== "ready") return status;
  const { error } = await supabase
    .from("operations")
    .upsert(mapOperationToDb(operation), { onConflict: "id" });
  return error
    ? { status: classifyError(error), message: error.message }
    : { status: "ready", message: "Operasyon Supabase'e kaydedildi." };
}
