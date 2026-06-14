import { checkDatabaseStatus } from "./supabase-data";
import { supabase } from "./supabase";

function failure(error) {
  return { status: "error", message: error?.message || "CRM veritabani islemi tamamlanamadi." };
}

function mapAccount(row) {
  return {
    id: row.id,
    institutionId: row.institution_id || "",
    name: row.name,
    segment: row.segment,
    status: row.status,
    owner: row.owner || "",
    phone: row.phone || "",
    email: row.email || "",
    city: row.city || "",
    source: row.source || "",
    nextActionDate: row.next_action_date || "",
    notes: row.notes || "",
  };
}

function accountPayload(account) {
  return {
    institution_id: account.institutionId || null,
    name: account.name,
    segment: account.segment || "Okul",
    status: account.status || "Aday",
    owner: account.owner || null,
    phone: account.phone || null,
    email: account.email || null,
    city: account.city || null,
    source: account.source || null,
    next_action_date: account.nextActionDate || null,
    notes: account.notes || null,
  };
}

function mapContact(row) {
  return {
    id: row.id,
    accountId: row.account_id,
    name: row.name,
    title: row.title || "",
    phone: row.phone || "",
    email: row.email || "",
    isPrimary: row.is_primary,
  };
}

function mapInteraction(row) {
  return {
    id: row.id,
    accountId: row.account_id,
    contactId: row.contact_id || "",
    type: row.interaction_type,
    subject: row.subject,
    note: row.note || "",
    interactionAt: row.interaction_at,
    actorName: row.actor_name || "",
  };
}

function mapTask(row) {
  return {
    id: row.id,
    accountId: row.account_id,
    title: row.title,
    status: row.status,
    priority: row.priority,
    assignedTo: row.assigned_to || "",
    dueDate: row.due_date || "",
    note: row.note || "",
  };
}

function mapOpportunity(row) {
  return {
    id: row.id,
    accountId: row.account_id,
    title: row.title,
    stage: row.stage,
    amount: Number(row.amount || 0),
    probability: Number(row.probability || 0),
    expectedCloseDate: row.expected_close_date || "",
    owner: row.owner || "",
    productType: row.product_type || "",
    note: row.note || "",
  };
}

function opportunityPayload(opportunity) {
  return {
    account_id: opportunity.accountId,
    title: opportunity.title,
    stage: opportunity.stage || "Yeni",
    amount: Number(opportunity.amount || 0),
    probability: Number(opportunity.probability || 0),
    expected_close_date: opportunity.expectedCloseDate || null,
    owner: opportunity.owner || null,
    product_type: opportunity.productType || null,
    note: opportunity.note || null,
  };
}

async function databaseReady() {
  const state = await checkDatabaseStatus();
  return state.status === "ready" ? null : state;
}

export async function loadCrmData() {
  const unavailable = await databaseReady();
  if (unavailable) return { ...unavailable, data: null };

  const [accounts, contacts, interactions, tasks, opportunities] = await Promise.all([
    supabase.from("crm_accounts").select("*").order("name"),
    supabase.from("crm_contacts").select("*").order("is_primary", { ascending: false }),
    supabase.from("crm_interactions").select("*").order("interaction_at", { ascending: false }),
    supabase.from("crm_tasks").select("*").order("due_date"),
    supabase.from("crm_opportunities").select("*").order("expected_close_date"),
  ]);
  const error = [accounts, contacts, interactions, tasks, opportunities].find((result) => result.error)?.error;
  if (error) return { ...failure(error), data: null };

  return {
    status: "ready",
    message: "CRM kayitlari Supabase'den yuklendi.",
    data: {
      accounts: accounts.data.map(mapAccount),
      contacts: contacts.data.map(mapContact),
      interactions: interactions.data.map(mapInteraction),
      tasks: tasks.data.map(mapTask),
      opportunities: opportunities.data.map(mapOpportunity),
    },
  };
}

export async function createCrmAccount(account) {
  const { data, error } = await supabase.from("crm_accounts").insert(accountPayload(account)).select().single();
  return error ? failure(error) : { status: "ready", data: mapAccount(data) };
}

export async function updateCrmAccount(account) {
  const { data, error } = await supabase
    .from("crm_accounts")
    .update(accountPayload(account))
    .eq("id", account.id)
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapAccount(data) };
}

export async function deleteCrmAccount(id) {
  const { error } = await supabase.from("crm_accounts").delete().eq("id", id);
  return error ? failure(error) : { status: "ready" };
}

export async function createCrmContact(contact) {
  const { data, error } = await supabase
    .from("crm_contacts")
    .insert({
      account_id: contact.accountId,
      name: contact.name,
      title: contact.title || null,
      phone: contact.phone || null,
      email: contact.email || null,
      is_primary: Boolean(contact.isPrimary),
    })
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapContact(data) };
}

export async function deleteCrmContact(id) {
  const { error } = await supabase.from("crm_contacts").delete().eq("id", id);
  return error ? failure(error) : { status: "ready" };
}

export async function createCrmInteraction(interaction) {
  const { data, error } = await supabase
    .from("crm_interactions")
    .insert({
      account_id: interaction.accountId,
      contact_id: interaction.contactId || null,
      interaction_type: interaction.type,
      subject: interaction.subject,
      note: interaction.note || null,
      interaction_at: interaction.interactionAt || new Date().toISOString(),
      actor_name: interaction.actorName || null,
    })
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapInteraction(data) };
}

export async function createCrmTask(task) {
  const { data, error } = await supabase
    .from("crm_tasks")
    .insert({
      account_id: task.accountId,
      title: task.title,
      status: task.status || "Acik",
      priority: task.priority || "Orta",
      assigned_to: task.assignedTo || null,
      due_date: task.dueDate || null,
      note: task.note || null,
    })
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapTask(data) };
}

export async function updateCrmTask(task) {
  const { data, error } = await supabase
    .from("crm_tasks")
    .update({
      title: task.title,
      status: task.status,
      priority: task.priority,
      assigned_to: task.assignedTo || null,
      due_date: task.dueDate || null,
      note: task.note || null,
    })
    .eq("id", task.id)
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapTask(data) };
}

export async function deleteCrmTask(id) {
  const { error } = await supabase.from("crm_tasks").delete().eq("id", id);
  return error ? failure(error) : { status: "ready" };
}

export async function createCrmOpportunity(opportunity) {
  const { data, error } = await supabase
    .from("crm_opportunities")
    .insert(opportunityPayload(opportunity))
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapOpportunity(data) };
}

export async function updateCrmOpportunity(opportunity) {
  const { data, error } = await supabase
    .from("crm_opportunities")
    .update(opportunityPayload(opportunity))
    .eq("id", opportunity.id)
    .select()
    .single();
  return error ? failure(error) : { status: "ready", data: mapOpportunity(data) };
}

export async function deleteCrmOpportunity(id) {
  const { error } = await supabase.from("crm_opportunities").delete().eq("id", id);
  return error ? failure(error) : { status: "ready" };
}
