"use client";

import { useEffect, useMemo, useState } from "react";
import {
  checkDatabaseStatus,
  loadSupabaseData,
  saveOperationToSupabase,
  syncLocalDataToSupabase,
} from "../lib/supabase-data";
import {
  createCrmAccount,
  createCrmContact,
  createCrmInteraction,
  createCrmOpportunity,
  createCrmTask,
  deleteCrmAccount,
  deleteCrmContact,
  deleteCrmOpportunity,
  deleteCrmTask,
  loadCrmData,
  updateCrmAccount,
  updateCrmOpportunity,
  updateCrmTask,
} from "../lib/crm-service";
import { signInToSupabase, signOutFromSupabase } from "../lib/supabase-auth";
import {
  createBookOrder,
  createTrialSchedule,
  loadPhase9Data,
  updateBookOrder,
} from "../lib/phase9-service";
import {
  createShipment,
  createShipmentEvent,
  loadShippingData,
  loadShippingProviderStates,
  localShippingProviders,
  shippingStatuses,
  syncShipmentWithProvider,
  updateShipment,
} from "../lib/shipping-service";
import {
  createSyncRun,
  loadPhase4To7Data,
  saveFinanceRecord,
  saveNotificationRecord,
  saveQualityCheck,
  saveStockItem,
} from "../lib/phase4-7-service";

const statuses = [
  "Kayit acik",
  "Onay bekliyor",
  "Isleme alindi",
  "Hazirlandi",
  "Teslimat bekliyor",
  "Teslim edildi",
  "Kapanis tamamlandi",
];

const institutions = [
  {
    id: "inst-1",
    name: "Bilge Koleji",
    city: "Kadikoy",
    contact: "Zeynep Yilmaz",
    team: "Anadolu ekibi",
    capacity: 184,
    open: 2,
  },
  {
    id: "inst-2",
    name: "Mavi Akademi",
    city: "Uskudar",
    contact: "Cem Arman",
    team: "Anadolu ekibi",
    capacity: 96,
    open: 1,
  },
  {
    id: "inst-3",
    name: "Kuzey Kurs Merkezi",
    city: "Besiktas",
    contact: "Elif Sonmez",
    team: "Avrupa ekibi",
    capacity: 132,
    open: 2,
  },
  {
    id: "inst-4",
    name: "Pusula Egitim",
    city: "Bakirkoy",
    contact: "Baris Eren",
    team: "Avrupa ekibi",
    capacity: 210,
    open: 1,
  },
];

const demoUsers = [
  {
    id: "user-admin",
    name: "Ayse Demir",
    email: "admin@operasyon.local",
    password: "admin123",
    role: "admin",
    title: "Operasyon Yoneticisi",
    canManageAccounts: false,
  },
  {
    id: "user-ops",
    name: "Mert Kaya",
    email: "deneme@operasyon.local",
    password: "deneme123",
    role: "trial_staff",
    parentId: "user-admin",
    title: "Deneme Takip Elemani",
  },
  {
    id: "user-order",
    name: "Selin Arslan",
    email: "siparis@operasyon.local",
    password: "siparis123",
    role: "order_staff",
    parentId: "user-admin",
    title: "Siparis Takip Elemani",
  },
  {
    id: "user-bilge",
    name: "Zeynep Yilmaz",
    email: "bilge@kurum.local",
    password: "bilge123",
    role: "institution",
    institutionId: "inst-1",
    title: "Bilge Koleji Yetkilisi",
  },
  {
    id: "user-mavi",
    name: "Cem Arman",
    email: "mavi@kurum.local",
    password: "mavi123",
    role: "institution",
    institutionId: "inst-2",
    title: "Mavi Akademi Yetkilisi",
  },
];

let runtimeInstitutions = institutions;
let runtimeUsers = demoUsers;

const initialOperations = [
  {
    id: "OP-1024",
    institutionId: "inst-1",
    template: "Deneme sinavi paketi",
    status: "Onay bekliyor",
    owner: "Ayse Demir",
    plannedDate: "2026-06-06",
    deadline: "2026-06-08",
    autoQuantity: 184,
    manualQuantity: 176,
    notes: "Kurum 8. siniflar icin adet dusurdu.",
    createdAt: "2026-06-04",
  },
  {
    id: "OP-1025",
    institutionId: "inst-3",
    template: "Toplu kitap teslimati",
    status: "Teslimat bekliyor",
    owner: "Mert Kaya",
    plannedDate: "2026-06-05",
    deadline: "2026-06-05",
    autoQuantity: 132,
    manualQuantity: "",
    notes: "Sube teslim saatini 14:00 olarak istedi.",
    createdAt: "2026-06-04",
  },
  {
    id: "OP-1026",
    institutionId: "inst-4",
    template: "Sonuc raporu toplama",
    status: "Hazirlandi",
    owner: "Selin Arslan",
    plannedDate: "2026-06-03",
    deadline: "2026-06-04",
    autoQuantity: 210,
    manualQuantity: 208,
    notes: "Iki eksik kayit icin kurumdan donus bekleniyor.",
    createdAt: "2026-06-02",
  },
  {
    id: "OP-1027",
    institutionId: "inst-2",
    template: "Kayit dosyasi hazirlama",
    status: "Isleme alindi",
    owner: "Ayse Demir",
    plannedDate: "2026-06-07",
    deadline: "2026-06-10",
    autoQuantity: 96,
    manualQuantity: "",
    notes: "Yeni kayit listesi kontrol edildi.",
    createdAt: "2026-06-04",
  },
  {
    id: "OP-1028",
    institutionId: "inst-1",
    template: "Toplu kitap teslimati",
    status: "Kayit acik",
    owner: "Selin Arslan",
    plannedDate: "2026-06-09",
    deadline: "2026-06-12",
    autoQuantity: 184,
    manualQuantity: "",
    notes: "Yeni donem kaynak kitaplari icin ilk teslimat kaydi.",
    createdAt: "2026-06-05",
  },
  {
    id: "OP-1029",
    institutionId: "inst-3",
    template: "Deneme sinavi paketi",
    status: "Onay bekliyor",
    owner: "Mert Kaya",
    plannedDate: "2026-06-10",
    deadline: "2026-06-13",
    autoQuantity: 132,
    manualQuantity: 128,
    notes: "Kurum 4 sinif icin optik ve kitapcik onayi bekliyor.",
    createdAt: "2026-06-05",
  },
  {
    id: "OP-1030",
    institutionId: "inst-4",
    template: "Kayit dosyasi hazirlama",
    status: "Isleme alindi",
    owner: "Selin Arslan",
    plannedDate: "2026-06-08",
    deadline: "2026-06-11",
    autoQuantity: 210,
    manualQuantity: 205,
    notes: "Eksik sube listesi geldi, dosya hazirlaniyor.",
    createdAt: "2026-06-05",
  },
  {
    id: "OP-1031",
    institutionId: "inst-2",
    template: "Sonuc raporu toplama",
    status: "Hazirlandi",
    owner: "Mert Kaya",
    plannedDate: "2026-06-06",
    deadline: "2026-06-09",
    autoQuantity: 96,
    manualQuantity: "",
    notes: "Sonuc dosyasi kurum paneline acilmadan once kontrol edilecek.",
    createdAt: "2026-06-05",
  },
];

const initialResults = [
  {
    id: "RS-2041",
    operationId: "OP-1024",
    institutionId: "inst-1",
    title: "8. sinif deneme sonuc ozeti",
    status: "Sonuc hazir",
    recordCount: 176,
    verifiedBy: "Ayse Demir",
    readyAt: "2026-06-05",
    note: "Kapanis raporu kurum panelinde goruntulenebilir.",
  },
  {
    id: "RS-2042",
    operationId: "OP-1027",
    institutionId: "inst-2",
    title: "Kayit dosyasi kontrol notu",
    status: "Dogrulama bekliyor",
    recordCount: 96,
    verifiedBy: "",
    readyAt: "",
    note: "Kurumdan yuklenen liste operasyon tarafinda kontrol edilecek.",
  },
];

const initialUploads = [
  {
    id: "UP-3101",
    institutionId: "inst-2",
    operationId: "OP-1027",
    fileName: "mavi-akademi-kayit-listesi.xlsx",
    type: "Kayit listesi",
    status: "Dogrulama bekliyor",
    uploadedAt: "2026-06-05",
    note: "Kurum kullanicisi tarafindan yuklendi.",
  },
];

const initialActivityLogs = [
  {
    id: "LOG-5001",
    type: "create",
    title: "Ilk operasyonlar yuklendi",
    description: "Faz 1 operasyon kayitlari demo veri olarak hazirlandi.",
    actor: "Sistem",
    operationId: "",
    createdAt: "2026-06-05",
  },
  {
    id: "LOG-5002",
    type: "verify",
    title: "Mavi Akademi dosyasi dogrulama bekliyor",
    description: "Kurum panelinden yuklenen kayit listesi manuel kontrole alindi.",
    actor: "Cem Arman",
    operationId: "OP-1027",
    createdAt: "2026-06-05",
  },
];

const initialCrmAccounts = [
  {
    id: "crm-account-1",
    institutionId: "inst-1",
    name: "Bilge Koleji",
    segment: "Ozel okul",
    status: "Aktif",
    owner: "Ayse Demir",
    phone: "0216 555 10 10",
    email: "satinalma@bilgekoleji.local",
    city: "Kadikoy",
    source: "Mevcut musteri",
    nextActionDate: "2026-06-10",
    notes: "Haziran deneme takvimi ve kaynak kitap ihtiyaci birlikte takip ediliyor.",
  },
  {
    id: "crm-account-2",
    institutionId: "inst-2",
    name: "Mavi Akademi",
    segment: "Kurs merkezi",
    status: "Aktif",
    owner: "Mert Kaya",
    phone: "0216 555 20 20",
    email: "yonetim@maviakademi.local",
    city: "Uskudar",
    source: "Referans",
    nextActionDate: "2026-06-08",
    notes: "Kayit listesi dogrulamasi sonrasi yeni donem gorusmesi yapilacak.",
  },
  {
    id: "crm-account-3",
    institutionId: "",
    name: "Atolye Egitim",
    segment: "Etut merkezi",
    status: "Aday",
    owner: "Selin Arslan",
    phone: "0212 555 30 30",
    email: "bilgi@atolyeegitim.local",
    city: "Bakirkoy",
    source: "Web basvurusu",
    nextActionDate: "2026-06-12",
    notes: "Ilk fiyat ve urun listesi paylasilacak.",
  },
];

const initialCrmContacts = [
  {
    id: "crm-contact-1",
    accountId: "crm-account-1",
    name: "Zeynep Yilmaz",
    title: "Satinalma sorumlusu",
    phone: "0532 555 11 11",
    email: "zeynep@bilgekoleji.local",
    isPrimary: true,
  },
  {
    id: "crm-contact-2",
    accountId: "crm-account-2",
    name: "Cem Arman",
    title: "Kurum muduru",
    phone: "0533 555 22 22",
    email: "cem@maviakademi.local",
    isPrimary: true,
  },
];

const initialCrmInteractions = [
  {
    id: "crm-interaction-1",
    accountId: "crm-account-1",
    contactId: "crm-contact-1",
    type: "Arama",
    subject: "Haziran deneme adetleri",
    note: "Kapasite teyit edildi, operasyon takvimine aktarildi.",
    interactionAt: "2026-06-05T10:30:00.000Z",
    actorName: "Ayse Demir",
  },
  {
    id: "crm-interaction-2",
    accountId: "crm-account-2",
    contactId: "crm-contact-2",
    type: "E-posta",
    subject: "Kayit dosyasi kontrolu",
    note: "Eksik alanlar ve dogrulama adimlari paylasildi.",
    interactionAt: "2026-06-04T14:15:00.000Z",
    actorName: "Mert Kaya",
  },
];

const initialCrmTasks = [
  {
    id: "crm-task-1",
    accountId: "crm-account-1",
    title: "Kitap teslimat adetlerini teyit et",
    status: "Acik",
    priority: "Yuksek",
    assignedTo: "Selin Arslan",
    dueDate: "2026-06-09",
    note: "",
  },
  {
    id: "crm-task-2",
    accountId: "crm-account-2",
    title: "Yeni donem gorusmesini planla",
    status: "Devam ediyor",
    priority: "Orta",
    assignedTo: "Mert Kaya",
    dueDate: "2026-06-11",
    note: "",
  },
];

const initialCrmOpportunities = [
  {
    id: "crm-opportunity-1",
    accountId: "crm-account-1",
    title: "2026-2027 deneme paketi",
    stage: "Teklif",
    amount: 86400,
    probability: 70,
    expectedCloseDate: "2026-06-20",
    owner: "Ayse Demir",
    productType: "Deneme sinavi paketi",
    note: "Yillik takvim ve toplu alim indirimi teklif edildi.",
  },
  {
    id: "crm-opportunity-2",
    accountId: "crm-account-2",
    title: "Yeni donem kaynak kitap seti",
    stage: "Gorusme",
    amount: 62400,
    probability: 45,
    expectedCloseDate: "2026-06-28",
    owner: "Selin Arslan",
    productType: "Toplu kitap teslimati",
    note: "Sinif bazli adet listesi bekleniyor.",
  },
  {
    id: "crm-opportunity-3",
    accountId: "crm-account-3",
    title: "Ilk deneme uygulamasi",
    stage: "Yeni",
    amount: 14400,
    probability: 20,
    expectedCloseDate: "2026-07-05",
    owner: "Mert Kaya",
    productType: "Deneme sinavi paketi",
    note: "Ornek uygulama ve fiyat listesi paylasilacak.",
  },
];

const emptyCrmAccount = {
  institutionId: "",
  name: "",
  segment: "Ozel okul",
  status: "Aday",
  owner: "Ayse Demir",
  phone: "",
  email: "",
  city: "",
  source: "Manuel kayit",
  nextActionDate: "",
  notes: "",
};

const templateEconomics = {
  "Deneme sinavi paketi": { unitPrice: 72, costPrice: 39, stockItem: "Deneme kitapcigi", stockLevel: 1280 },
  "Sonuc raporu toplama": { unitPrice: 18, costPrice: 6, stockItem: "Rapor kontoru", stockLevel: 860 },
  "Kayit dosyasi hazirlama": { unitPrice: 44, costPrice: 21, stockItem: "Kayit dosyasi", stockLevel: 420 },
  "Toplu kitap teslimati": { unitPrice: 156, costPrice: 104, stockItem: "Kaynak kitap seti", stockLevel: 310 },
};

const initialStockItems = [
  {
    id: "stock-trial-booklet",
    name: "Deneme kitapcigi",
    template: "Deneme sinavi paketi",
    onHand: 1280,
    minimumLevel: 300,
  },
  {
    id: "stock-report-credit",
    name: "Rapor kontoru",
    template: "Sonuc raporu toplama",
    onHand: 860,
    minimumLevel: 200,
  },
  {
    id: "stock-registration-file",
    name: "Kayit dosyasi",
    template: "Kayit dosyasi hazirlama",
    onHand: 420,
    minimumLevel: 100,
  },
  {
    id: "stock-book-set",
    name: "Kaynak kitap seti",
    template: "Toplu kitap teslimati",
    onHand: 310,
    minimumLevel: 100,
  },
];

const qualityCheckTemplates = [
  ["quantity", "Final adet dogrulandi"],
  ["delivery", "Teslimat bilgisi kontrol edildi"],
  ["result", "Sonuc veya kapanis kaydi islendi"],
  ["notes", "Operasyon notlari tamamlandi"],
];

const initialTrialSchedules = [
  {
    id: "trial-plan-1",
    institutionId: "inst-1",
    title: "8. sinif LGS prova",
    grade: "8. sinif",
    examDate: "2026-06-18",
    preparationDeadline: "2026-06-15",
    quantity: 176,
    status: "Planlandi",
    autoCreateOperation: true,
    operationId: "",
    notes: "Bilge Koleji kurum takvimi.",
  },
  {
    id: "trial-plan-2",
    institutionId: "inst-2",
    title: "6. sinif genel deneme",
    grade: "6. sinif",
    examDate: "2026-06-24",
    preparationDeadline: "2026-06-21",
    quantity: 96,
    status: "Planlandi",
    autoCreateOperation: true,
    operationId: "",
    notes: "Mavi Akademi kurum takvimi.",
  },
];

const initialBookOrders = [
  {
    id: "book-order-1",
    institutionId: "inst-1",
    orderNo: "KS-2026-001",
    title: "8. sinif kaynak kitap seti",
    publisher: "Ornek Yayinlari",
    quantity: 176,
    requestedDate: "2026-06-08",
    deadline: "2026-06-14",
    status: "Hazirlaniyor",
    owner: "Selin Arslan",
    operationId: "",
    notes: "Deneme takviminden bagimsiz kitap siparisi.",
  },
  {
    id: "book-order-2",
    institutionId: "inst-2",
    orderNo: "KS-2026-002",
    title: "Yaz donemi soru bankasi",
    publisher: "Mavi Yayin",
    quantity: 90,
    requestedDate: "2026-06-10",
    deadline: "2026-06-17",
    status: "Talep alindi",
    owner: "Selin Arslan",
    operationId: "",
    notes: "",
  },
];

const initialShipments = [
  {
    id: "shipment-1",
    bookOrderId: "book-order-1",
    institutionId: "inst-1",
    providerId: "yurtici",
    trackingNumber: "YK-2026-100245",
    status: "Transfer merkezinde",
    recipientName: "Bilge Koleji",
    recipientCity: "Kadikoy",
    shippedAt: "2026-06-11T09:30:00+03:00",
    estimatedDeliveryAt: "2026-06-14T18:00:00+03:00",
    deliveredAt: "",
    lastEventAt: "2026-06-12T07:45:00+03:00",
    lastEventDescription: "Anadolu transfer merkezine ulasti.",
    lastSyncedAt: "",
    syncStatus: "Bekliyor",
    syncError: "",
  },
];

const initialShipmentEvents = [
  {
    id: "shipment-event-1",
    shipmentId: "shipment-1",
    externalEventId: "",
    status: "Transfer merkezinde",
    description: "Anadolu transfer merkezine ulasti.",
    location: "Istanbul Anadolu",
    eventAt: "2026-06-12T07:45:00+03:00",
  },
  {
    id: "shipment-event-2",
    shipmentId: "shipment-1",
    externalEventId: "",
    status: "Kargoya verildi",
    description: "Gonderi subeden kabul edildi.",
    location: "Kadikoy",
    eventAt: "2026-06-11T09:30:00+03:00",
  },
];

const phaseSummary = [
  {
    phase: "Faz 1",
    title: "Operasyon MVP",
    status: "Tamam",
    items: ["Operasyon masasi", "Durum akisi", "Onay ve teslimat", "Onboarding"],
  },
  {
    phase: "Faz 2",
    title: "Kurum paneli",
    status: "Tamam",
    items: ["Kurum girisi", "Veri izolasyonu", "Dosya yukleme", "Sonuc kayitlari"],
  },
  {
    phase: "Faz 3",
    title: "Akilli uyarilar",
    status: "Tamam",
    items: ["Gecikme", "Onay riski", "Adet farki", "Aksiyon onerisi"],
  },
  {
    phase: "Faz 4",
    title: "Finans ve stok",
    status: "Tamam",
    items: ["Fatura ve tahsilat", "Maliyet ve kar", "Stok hareketi", "Minimum stok uyarisi"],
  },
  {
    phase: "Faz 5",
    title: "Denetim ve kalite",
    status: "Tamam",
    items: ["Islem gecmisi", "Kalite kontrol listesi", "Kapanis onayi", "Denetim izi"],
  },
  {
    phase: "Faz 6",
    title: "Iletisim otomasyonu",
    status: "Tamam",
    items: ["Bildirim kuyrugu", "Gonderim durumu", "Kurum mesaji", "Ekip aksiyonu"],
  },
  {
    phase: "Faz 7",
    title: "Supabase veri katmani",
    status: "Tamam",
    items: ["PostgreSQL semasi", "RLS politikalari", "Cift yonlu senkronizasyon", "Senkron gecmisi"],
  },
  {
    phase: "Faz 8",
    title: "CRM ve satis hatti",
    status: "Tamam",
    items: ["Kurum CRM", "Kisi ve gorusmeler", "Takip gorevleri", "Firsat ve teklif asamalari"],
  },
  {
    phase: "Faz 9",
    title: "Kurum planlama ve siparis",
    status: "Tamam",
    items: ["Kurum deneme takvimi", "Otomatik operasyon", "Bagimsiz kitap siparisi", "Kurum takip paneli"],
  },
  {
    phase: "Faz 10",
    title: "Kargo takip altyapisi",
    status: "Altyapi hazir",
    items: ["Gonderi kaydi", "Kargo hareketleri", "Yetkili takip masasi", "API adaptor temeli"],
  },
];

const setupSteps = [
  ["org", "Organizasyon bilgileri", "Sirket adi, varsayilan ekip ve operasyon sahibi"],
  ["teams", "Sube veya ekip tanimi", "Saha ve operasyon ekipleri"],
  ["roles", "Kullanici rolleri", "Yonetici, operasyon ve kurum kullanicisi"],
  ["institutions", "Kurum listesi", "Ilk kurum kartlari ve irtibat kisileri"],
  ["calendar", "Ilk islem takvimi", "Planlanan tarih ve son tarih sablonlari"],
  ["notifications", "Bildirim tercihleri", "Onay, teslimat ve kapanis hatirlatmalari"],
  ["sample", "Ornek islem", "Sistemin ucundan ucuna denenmesi"],
  ["dashboard", "Dashboard kontrolu", "Acik, geciken ve tamamlanan islerin izlenmesi"],
];

const adminViews = {
  desk: "Bugun",
  institutionPages: "Kurumlar",
  shipping: "Kargolar",
  management: "Yonetim",
};

const institutionViews = {
  institutionPanel: "Kurum paneli",
};

const adminNavItems = [
  ["desk", "layout", "Bugun"],
  ["institutionPages", "building", "Kurumlar"],
  ["shipping", "truck", "Kargolar"],
  ["management", "chart", "Yonetim"],
];

const staffNavItems = [
  ["desk", "layout", "Bugun"],
  ["shipping", "truck", "Kargolar"],
];

const deskTabs = [
  ["operations", "Is listesi"],
  ["approvals", "Onay bekleyen"],
  ["deliveries", "Teslim edilecek"],
  ["verification", "Dosya kontrolu"],
  ["alerts", "Uyarilar"],
];

const trialTemplates = ["Deneme sinavi paketi", "Sonuc raporu toplama"];
const orderTemplates = ["Kayit dosyasi hazirlama", "Toplu kitap teslimati"];
const allTemplates = [...trialTemplates, ...orderTemplates];

const today = new Date("2026-06-05T12:00:00");

function readStorage(key, fallback) {
  if (typeof window === "undefined") return fallback;

  try {
    const value = window.localStorage.getItem(`ops-mvp-${key}`);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function mergeById(storedItems, seedItems) {
  const storedIds = new Set(storedItems.map((item) => item.id));
  return [...seedItems.filter((item) => !storedIds.has(item.id)), ...storedItems];
}

function institutionById(id) {
  return runtimeInstitutions.find((institution) => institution.id === id) || runtimeInstitutions[0];
}

function finalQuantity(operation) {
  return Number(operation.manualQuantity || operation.autoQuantity || 0);
}

function statusIndex(status) {
  return statuses.indexOf(status);
}

function isLate(operation) {
  return new Date(`${operation.deadline}T23:59:00`) < today && operation.status !== "Kapanis tamamlandi";
}

function formatDate(value) {
  if (!value) return "Bekliyor";
  return new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "short" }).format(new Date(value));
}

function operationDisplayTitle(operation) {
  const institution = institutionById(operation.institutionId);
  return `${formatDate(operation.plannedDate)} tarihli ${institution.name} ${operation.template}`;
}

function isInternalUser(user) {
  return user?.role === "admin" || user?.role === "trial_staff" || user?.role === "order_staff";
}

function roleLabel(user) {
  if (!user) return "";
  if (user.role === "admin") return "Yonetici";
  if (user.role === "trial_staff") return "Deneme takip";
  if (user.role === "order_staff") return "Siparis takip";
  return institutionById(user.institutionId).name;
}

function allowedTemplatesForUser(user) {
  if (!user || user.role === "admin") return allTemplates;
  if (user.role === "trial_staff") return trialTemplates;
  if (user.role === "order_staff") return orderTemplates;
  return [];
}

function canAccessOperation(user, operation) {
  if (!user) return false;
  if (user.role === "institution") return operation.institutionId === user.institutionId;
  if (user.role === "trial_staff") return trialTemplates.includes(operation.template);
  if (user.role === "order_staff") return orderTemplates.includes(operation.template);
  return true;
}

function canAccessUpload(user, upload, operations) {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role === "institution") return upload.institutionId === user.institutionId;
  const relatedOperation = operations.find((operation) => operation.id === upload.operationId);
  return relatedOperation ? canAccessOperation(user, relatedOperation) : false;
}

function daysUntil(value) {
  const target = new Date(`${value}T23:59:00`);
  return Math.ceil((target.getTime() - today.getTime()) / 86400000);
}

function buildSmartAlerts(operations, uploads) {
  const alerts = [];

  operations.forEach((operation) => {
    const institution = institutionById(operation.institutionId);
    const finalAmount = finalQuantity(operation);
    const dayGap = daysUntil(operation.deadline);

    if (isLate(operation)) {
      alerts.push({
        id: `${operation.id}-late`,
        priority: "high",
        type: "Gecikme",
        title: `${operation.id} son tarihi asti`,
        description: `${institution.name} icin ${operation.template} ${Math.abs(dayGap)} gun gecikti.`,
        action: `${operation.owner} kaydi acilen ilerletmeli.`,
        owner: operation.owner,
        operation,
      });
    } else if (dayGap >= 0 && dayGap <= 2 && operation.status !== "Kapanis tamamlandi") {
      alerts.push({
        id: `${operation.id}-due-soon`,
        priority: "medium",
        type: "Son tarih",
        title: `${operation.id} son tarihe yaklasiyor`,
        description: `${institution.name} icin kalan sure ${dayGap} gun.`,
        action: `${operation.owner} durum ve adet bilgisini kontrol etmeli.`,
        owner: operation.owner,
        operation,
      });
    }

    if (operation.status === "Onay bekliyor") {
      alerts.push({
        id: `${operation.id}-approval`,
        priority: "medium",
        type: "Onay",
        title: `${operation.id} onay bekliyor`,
        description: `${institution.name} kaydi isleme alinmadan once manuel onay istiyor.`,
        action: `${operation.owner} onay kuyrugunu kapatmali.`,
        owner: operation.owner,
        operation,
      });
    }

    if (operation.status === "Teslimat bekliyor") {
      alerts.push({
        id: `${operation.id}-delivery`,
        priority: dayGap < 0 ? "high" : "medium",
        type: "Teslimat",
        title: `${operation.id} teslimat bekliyor`,
        description: `${institution.name} teslimat adimi tamamlanmadi.`,
        action: "Siparis takip elemani teslimat durumunu netlestirmeli.",
        owner: operation.owner,
        operation,
      });
    }

    if (operation.manualQuantity && Number(operation.manualQuantity) !== Number(operation.autoQuantity)) {
      alerts.push({
        id: `${operation.id}-quantity`,
        priority: "low",
        type: "Adet farki",
        title: `${operation.id} adet farki var`,
        description: `Otomatik adet ${operation.autoQuantity}, final adet ${finalAmount}.`,
        action: "Adet farki notu kontrol edilip kapanisa yansitilmali.",
        owner: operation.owner,
        operation,
      });
    }

    if (operation.status === "Teslim edildi") {
      alerts.push({
        id: `${operation.id}-closing`,
        priority: "medium",
        type: "Kapanis",
        title: `${operation.id} kapanis bekliyor`,
        description: `${institution.name} teslim edildi ama kapanis tamamlanmadi.`,
        action: `${operation.owner} sonuc veya kapanis bilgisini islemeli.`,
        owner: operation.owner,
        operation,
      });
    }
  });

  uploads
    .filter((upload) => upload.status === "Dogrulama bekliyor")
    .forEach((upload) => {
      alerts.push({
        id: `${upload.id}-verify`,
        priority: "medium",
        type: "Dosya",
        title: `${upload.fileName} dogrulama bekliyor`,
        description: `${institutionById(upload.institutionId).name} tarafindan yuklenen dosya kontrol edilmeli.`,
        action: "Dosya dogrulama kuyrugundan manuel kontrol yapilmali.",
        owner: "Operasyon ekibi",
        upload,
      });
    });

  const rank = { high: 0, medium: 1, low: 2 };
  return alerts.sort((a, b) => rank[a.priority] - rank[b.priority]);
}

function buildNotificationQueue(operations, uploads, alerts) {
  const notifications = [];

  alerts.slice(0, 8).forEach((alert) => {
    notifications.push({
      id: `${alert.id}-notify`,
      channel: alert.priority === "high" ? "Telefon + panel" : "Panel",
      recipient: alert.owner,
      audience: "Ic ekip",
      title: alert.title,
      description: alert.action,
      priority: alert.priority,
      operation: alert.operation,
    });
  });

  operations.forEach((operation) => {
    const institution = institutionById(operation.institutionId);
    const dayGap = daysUntil(operation.deadline);

    if (operation.status === "Onay bekliyor") {
      notifications.push({
        id: `${operation.id}-approval-reminder`,
        channel: "Panel",
        recipient: operation.owner,
        audience: "Ic ekip",
        title: "Onay hatirlatmasi",
        description: `${operationDisplayTitle(operation)} icin manuel onay bekliyor.`,
        priority: "medium",
        operation,
      });
    }

    if (operation.status === "Teslimat bekliyor") {
      notifications.push({
        id: `${operation.id}-delivery-reminder`,
        channel: "Panel + SMS taslak",
        recipient: operation.owner,
        audience: "Ic ekip",
        title: "Teslimat hatirlatmasi",
        description: `${institution.name} teslimati icin saha durumu netlestirilmeli.`,
        priority: dayGap < 0 ? "high" : "medium",
        operation,
      });
    }

    if (operation.status === "Teslim edildi") {
      notifications.push({
        id: `${operation.id}-closing-reminder`,
        channel: "Panel",
        recipient: operation.owner,
        audience: "Ic ekip",
        title: "Kapanis bilgisi gir",
        description: `${institution.name} teslimati tamamlandi, sonuc veya kapanis bilgisi bekliyor.`,
        priority: "medium",
        operation,
      });
    }

    if (operation.status === "Kapanis tamamlandi") {
      notifications.push({
        id: `${operation.id}-institution-result`,
        channel: "Kurum paneli",
        recipient: institution.contact,
        audience: "Kurum",
        title: "Sonuc hazir bildirimi",
        description: `${operationDisplayTitle(operation)} kapanisi kurum panelinde goruntulenebilir.`,
        priority: "low",
        operation,
      });
    }
  });

  uploads
    .filter((upload) => upload.status === "Dogrulama bekliyor")
    .forEach((upload) => {
      notifications.push({
        id: `${upload.id}-upload-reminder`,
        channel: "Panel",
        recipient: "Operasyon ekibi",
        audience: "Ic ekip",
        title: "Dosya dogrulama bekliyor",
        description: `${institutionById(upload.institutionId).name} tarafindan yuklenen ${upload.fileName} kontrol edilmeli.`,
        priority: "medium",
      });
    });

  const rank = { high: 0, medium: 1, low: 2 };
  return notifications.sort((a, b) => rank[a.priority] - rank[b.priority]);
}

function hydrateStoredUser(storedUser, users = runtimeUsers) {
  if (!storedUser) return null;
  const user = users.find((item) => item.id === storedUser.id || item.email === storedUser.email);
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    institutionId: user.institutionId || null,
    parentId: user.parentId || null,
    title: user.title,
    canManageAccounts: Boolean(user.canManageAccounts),
  };
}

function Panel({ children, className = "" }) {
  return (
    <section className={`rounded-lg border border-line bg-white p-5 shadow-panel ${className}`}>
      {children}
    </section>
  );
}

function Eyebrow({ children }) {
  return <p className="mb-1.5 text-xs font-extrabold uppercase tracking-normal text-muted">{children}</p>;
}

function StatusChip({ operation }) {
  const late = isLate(operation);
  const pending = operation.status === "Onay bekliyor";
  const colors = late
    ? "bg-red-50 text-red-700"
    : pending
      ? "bg-amber-50 text-amber-700"
      : "bg-blue-50 text-accent-strong";

  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-2.5 py-1 text-xs font-extrabold ${colors}`}>
      {operation.status}
    </span>
  );
}

function PlainChip({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-paper text-muted",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-2.5 py-1 text-xs font-extrabold ${tones[tone]}`}>
      {children}
    </span>
  );
}

function NavIcon({ name }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
  };

  const paths = {
    layout: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="18" height="7" rx="1" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    building: (
      <>
        <path d="M4 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16" />
        <path d="M9 21v-5h3v5" />
        <path d="M8 7h1" />
        <path d="M12 7h1" />
        <path d="M8 11h1" />
        <path d="M12 11h1" />
        <path d="M17 9h1a2 2 0 0 1 2 2v10" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),
    check: (
      <>
        <path d="M20 6 9 17l-5-5" />
      </>
    ),
    close: (
      <>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </>
    ),
    truck: (
      <>
        <path d="M3 6h11v10H3z" />
        <path d="M14 9h4l3 3v4h-7" />
        <circle cx="7" cy="18" r="2" />
        <circle cx="17" cy="18" r="2" />
      </>
    ),
    fileCheck: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
        <path d="m9 15 2 2 4-4" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="M8 16v-5" />
        <path d="M12 16V8" />
        <path d="M16 16v-3" />
      </>
    ),
    panel: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 10h18" />
        <path d="M8 14h5" />
        <path d="M8 17h8" />
      </>
    ),
    list: (
      <>
        <path d="M8 6h13" />
        <path d="M8 12h13" />
        <path d="M8 18h13" />
        <path d="M3 6h.01" />
        <path d="M3 12h.01" />
        <path d="M3 18h.01" />
      </>
    ),
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" {...common}>
      {paths[name] || paths.layout}
    </svg>
  );
}

export default function Home() {
  const [activeView, setActiveView] = useState("desk");
  const [operationModalOpen, setOperationModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ email: "admin@operasyon.local", password: "admin123" });
  const [authError, setAuthError] = useState("");
  const [institutionSessionId, setInstitutionSessionId] = useState("inst-1");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deskTab, setDeskTab] = useState("operations");
  const [selectedOperation, setSelectedOperation] = useState(null);
  const [operations, setOperations] = useState(initialOperations);
  const [results, setResults] = useState(initialResults);
  const [uploads, setUploads] = useState(initialUploads);
  const [activityLogs, setActivityLogs] = useState(initialActivityLogs);
  const [crmAccounts, setCrmAccounts] = useState(initialCrmAccounts);
  const [crmContacts, setCrmContacts] = useState(initialCrmContacts);
  const [crmInteractions, setCrmInteractions] = useState(initialCrmInteractions);
  const [crmTasks, setCrmTasks] = useState(initialCrmTasks);
  const [crmOpportunities, setCrmOpportunities] = useState(initialCrmOpportunities);
  const [trialSchedules, setTrialSchedules] = useState(initialTrialSchedules);
  const [bookOrders, setBookOrders] = useState(initialBookOrders);
  const [shippingProviders, setShippingProviders] = useState(localShippingProviders);
  const [shipments, setShipments] = useState(initialShipments);
  const [shipmentEvents, setShipmentEvents] = useState(initialShipmentEvents);
  const [financeRecords, setFinanceRecords] = useState([]);
  const [stockItems, setStockItems] = useState(initialStockItems);
  const [qualityChecks, setQualityChecks] = useState([]);
  const [notificationRecords, setNotificationRecords] = useState([]);
  const [syncRuns, setSyncRuns] = useState([]);
  const [selectedCrmAccountId, setSelectedCrmAccountId] = useState(initialCrmAccounts[0].id);
  const [crmMessage, setCrmMessage] = useState("Yerel CRM kayitlari hazir.");
  const [customInstitutions, setCustomInstitutions] = useState([]);
  const [customUsers, setCustomUsers] = useState([]);
  const [completedSetup, setCompletedSetup] = useState(["org", "teams", "roles"]);
  const [databaseState, setDatabaseState] = useState({
    status: "checking",
    message: "Supabase baglantisi kontrol ediliyor.",
  });
  const [databaseBusy, setDatabaseBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [formState, setFormState] = useState({
    institutionId: "inst-1",
    template: "Deneme sinavi paketi",
    plannedDate: "",
    deadline: "",
    autoQuantity: institutions[0].capacity,
    manualQuantity: "",
    owner: "Ayse Demir",
    notes: "",
  });
  const [uploadForm, setUploadForm] = useState({
    operationId: "",
    fileName: "",
    type: "Sonuc dosyasi",
    note: "",
  });
  const [newInstitutionForm, setNewInstitutionForm] = useState({
    name: "",
    city: "",
    contact: "",
    team: "Yeni kurumlar",
    capacity: 100,
  });
  const [newUserForm, setNewUserForm] = useState({
    accountType: "stationery_staff",
    name: "",
    email: "",
    password: "",
    staffRole: "order_staff",
    parentId: "user-admin",
    institutionId: "inst-1",
  });

  const allInstitutions = useMemo(() => [...institutions, ...customInstitutions], [customInstitutions]);
  const allUsers = useMemo(() => [...demoUsers, ...customUsers], [customUsers]);
  runtimeInstitutions = allInstitutions;
  runtimeUsers = allUsers;

  useEffect(() => {
    const storedInstitutions = readStorage("customInstitutions", []);
    const storedUsers = readStorage("customUsers", []);
    setOperations(mergeById(readStorage("operations", []), initialOperations));
    setResults(readStorage("results", initialResults));
    setUploads(readStorage("uploads", initialUploads));
    setActivityLogs(mergeById(readStorage("activityLogs", []), initialActivityLogs));
    const storedCrmAccounts = readStorage("crmAccounts", initialCrmAccounts);
    setCrmAccounts(storedCrmAccounts);
    setCrmContacts(readStorage("crmContacts", initialCrmContacts));
    setCrmInteractions(readStorage("crmInteractions", initialCrmInteractions));
    setCrmTasks(readStorage("crmTasks", initialCrmTasks));
    setCrmOpportunities(readStorage("crmOpportunities", initialCrmOpportunities));
    setTrialSchedules(readStorage("trialSchedules", initialTrialSchedules));
    setBookOrders(readStorage("bookOrders", initialBookOrders));
    setShippingProviders(readStorage("shippingProviders", localShippingProviders));
    setShipments(readStorage("shipments", initialShipments));
    setShipmentEvents(readStorage("shipmentEvents", initialShipmentEvents));
    setFinanceRecords(readStorage("financeRecords", []));
    setStockItems(readStorage("stockItems", initialStockItems));
    setQualityChecks(readStorage("qualityChecks", []));
    setNotificationRecords(readStorage("notificationRecords", []));
    setSyncRuns(readStorage("syncRuns", []));
    setSelectedCrmAccountId(storedCrmAccounts[0]?.id || "");
    setCustomInstitutions(storedInstitutions);
    setCustomUsers(storedUsers);
    setCompletedSetup(readStorage("completedSetup", ["org", "teams", "roles"]));
    runtimeInstitutions = [...institutions, ...storedInstitutions];
    runtimeUsers = [...demoUsers, ...storedUsers];
    setCurrentUser(hydrateStoredUser(readStorage("currentUser", null), runtimeUsers));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (currentUser) {
      window.localStorage.setItem("ops-mvp-currentUser", JSON.stringify(currentUser));
      if (currentUser.role === "institution") {
        setInstitutionSessionId(currentUser.institutionId);
        setActiveView("institutionPanel");
      }
    } else {
      window.localStorage.removeItem("ops-mvp-currentUser");
    }
  }, [currentUser, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-operations", JSON.stringify(operations));
  }, [loaded, operations]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-results", JSON.stringify(results));
  }, [loaded, results]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-uploads", JSON.stringify(uploads));
  }, [loaded, uploads]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-activityLogs", JSON.stringify(activityLogs));
  }, [activityLogs, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-crmAccounts", JSON.stringify(crmAccounts));
  }, [crmAccounts, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-crmContacts", JSON.stringify(crmContacts));
  }, [crmContacts, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-crmInteractions", JSON.stringify(crmInteractions));
  }, [crmInteractions, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-crmTasks", JSON.stringify(crmTasks));
  }, [crmTasks, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-crmOpportunities", JSON.stringify(crmOpportunities));
  }, [crmOpportunities, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-trialSchedules", JSON.stringify(trialSchedules));
  }, [loaded, trialSchedules]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-bookOrders", JSON.stringify(bookOrders));
  }, [bookOrders, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-shippingProviders", JSON.stringify(shippingProviders));
  }, [loaded, shippingProviders]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-shipments", JSON.stringify(shipments));
  }, [loaded, shipments]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-shipmentEvents", JSON.stringify(shipmentEvents));
  }, [loaded, shipmentEvents]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-financeRecords", JSON.stringify(financeRecords));
  }, [financeRecords, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-stockItems", JSON.stringify(stockItems));
  }, [loaded, stockItems]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-qualityChecks", JSON.stringify(qualityChecks));
  }, [loaded, qualityChecks]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-notificationRecords", JSON.stringify(notificationRecords));
  }, [loaded, notificationRecords]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-syncRuns", JSON.stringify(syncRuns));
  }, [loaded, syncRuns]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-customInstitutions", JSON.stringify(customInstitutions));
  }, [customInstitutions, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-customUsers", JSON.stringify(customUsers));
  }, [customUsers, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem("ops-mvp-completedSetup", JSON.stringify(completedSetup));
  }, [completedSetup, loaded]);

  useEffect(() => {
    if (!loaded) return;

    let active = true;
    checkDatabaseStatus().then((result) => {
      if (active) setDatabaseState(result);
    });

    return () => {
      active = false;
    };
  }, [loaded]);

  const roleMode = currentUser?.role === "institution" ? "institution" : "admin";
  const isAdminUser = currentUser?.role === "admin";
  const canManageAccounts = Boolean(currentUser?.canManageAccounts);
  const navigationItems = (isAdminUser ? adminNavItems : staffNavItems).filter(([view]) => {
    if (view === "shipping" && !["admin", "order_staff"].includes(currentUser?.role)) return false;
    return true;
  });

  useEffect(() => {
    if (!currentUser || currentUser.role === "institution") return;
    if (!navigationItems.some(([view]) => view === activeView)) setActiveView("desk");
  }, [activeView, currentUser, navigationItems]);
  const availableTemplates = allowedTemplatesForUser(currentUser);
  const scopedOperations = operations.filter((operation) => canAccessOperation(currentUser, operation));
  const effectiveInstitutionId =
    currentUser?.role === "institution" ? currentUser.institutionId : institutionSessionId;
  const currentViews = roleMode === "admin" ? adminViews : institutionViews;
  const currentInstitution = institutionById(effectiveInstitutionId);
  const institutionOperations = operations.filter((operation) => operation.institutionId === effectiveInstitutionId);
  const institutionResults = results.filter((result) => result.institutionId === effectiveInstitutionId);
  const institutionUploads = uploads.filter((upload) => upload.institutionId === effectiveInstitutionId);
  const scopedUploads = uploads.filter((upload) => canAccessUpload(currentUser, upload, operations));
  const smartAlerts = useMemo(
    () => buildSmartAlerts(scopedOperations, scopedUploads),
    [scopedOperations, scopedUploads],
  );
  const notificationQueue = useMemo(
    () => buildNotificationQueue(scopedOperations, scopedUploads, smartAlerts),
    [scopedOperations, scopedUploads, smartAlerts],
  );

  useEffect(() => {
    if (!currentUser || currentUser.role === "institution") return;
    if (availableTemplates.length > 0 && !availableTemplates.includes(formState.template)) {
      setFormState((current) => ({ ...current, template: availableTemplates[0] }));
    }
  }, [availableTemplates, currentUser, formState.template]);

  const metrics = useMemo(() => {
    const open = scopedOperations.filter((operation) => operation.status !== "Kapanis tamamlandi").length;
    const pending = scopedOperations.filter((operation) => operation.status === "Onay bekliyor").length;
    const delivery = scopedOperations.filter((operation) => operation.status === "Teslimat bekliyor").length;
    const late = scopedOperations.filter(isLate).length;
    const verification = scopedUploads.filter((upload) => upload.status === "Dogrulama bekliyor").length;

    return {
      cards: [
        ["Acik is", open, "Tum aktif operasyonlar"],
        ["Onay", pending, "Manuel kontrol bekler"],
        ["Teslimat", delivery, "Sevkiyat sirasinda"],
        ["Akilli uyari", smartAlerts.length, "Risk ve aksiyon onerileri"],
      ],
      focus: pending + delivery + late + verification + smartAlerts.filter((alert) => alert.priority === "high").length,
      late,
    };
  }, [scopedOperations, scopedUploads, smartAlerts]);

  const visibleOperations = useMemo(() => {
    const normalizedSearch = search.toLocaleLowerCase("tr");
    return scopedOperations.filter((operation) => {
      const institution = institutionById(operation.institutionId);
      const searchHit = `${operation.id} ${operation.template} ${institution.name} ${operation.owner}`
        .toLocaleLowerCase("tr")
        .includes(normalizedSearch);
      const statusHit = statusFilter === "all" || operation.status === statusFilter;
      return searchHit && statusHit;
    });
  }, [scopedOperations, search, statusFilter]);

  const riskItems = scopedOperations
    .filter(
      (operation) =>
        isLate(operation) || operation.status === "Onay bekliyor" || operation.status === "Teslimat bekliyor",
    )
    .slice(0, 5);

  const approvalItems = scopedOperations.filter((operation) => operation.status === "Onay bekliyor");
  const deliveryItems = scopedOperations.filter((operation) => operation.status === "Teslimat bekliyor");
  const verificationItems = uploads.filter(
    (upload) => upload.status === "Dogrulama bekliyor" && canAccessUpload(currentUser, upload, operations),
  );
  const selectedInstitution = institutionById(formState.institutionId);
  const completionRate = Math.round((completedSetup.length / setupSteps.length) * 100);
  const selectedCrmAccount =
    crmAccounts.find((account) => account.id === selectedCrmAccountId) || crmAccounts[0] || null;

  async function login(event) {
    event.preventDefault();
    const user = allUsers.find(
      (item) =>
        item.email.toLocaleLowerCase("tr") === loginForm.email.trim().toLocaleLowerCase("tr") &&
        item.password === loginForm.password,
    );

    if (!user) {
      setAuthError("E-posta veya sifre hatali.");
      return;
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      institutionId: user.institutionId || null,
      parentId: user.parentId || null,
      title: user.title,
      canManageAccounts: Boolean(user.canManageAccounts),
    };

    setAuthError("");
    const cloudSession = await signInToSupabase(user.email, user.password);
    setCurrentUser(sessionUser);
    setActiveView(user.role === "institution" ? "institutionPanel" : "desk");
    if (user.role === "institution") setInstitutionSessionId(user.institutionId);
    if (cloudSession.status === "ready") {
      setDatabaseState({
        status: "ready",
        message: "Supabase veritabani ve kullanici oturumu hazir.",
        user: cloudSession.user,
      });
      const phase9 = await loadPhase9Data();
      if (phase9.status === "ready" && phase9.data) {
        if (phase9.data.trialSchedules.length > 0) setTrialSchedules(phase9.data.trialSchedules);
        if (phase9.data.bookOrders.length > 0) setBookOrders(phase9.data.bookOrders);
      }
      const shipping = await loadShippingData();
      if (shipping.status === "ready" && shipping.data) {
        if (shipping.data.providers.length > 0) setShippingProviders(shipping.data.providers);
        setShipments(shipping.data.shipments);
        setShipmentEvents(shipping.data.events);
      }
      const phase4To7 = await loadPhase4To7Data();
      if (phase4To7.status === "ready" && phase4To7.data) {
        setFinanceRecords(phase4To7.data.financeRecords);
        if (phase4To7.data.stockItems.length > 0) setStockItems(phase4To7.data.stockItems);
        setQualityChecks(phase4To7.data.qualityChecks);
        setNotificationRecords(phase4To7.data.notificationRecords);
        setSyncRuns(phase4To7.data.syncRuns);
      }
    } else if (cloudSession.status === "local_only") {
      setDatabaseState((current) =>
        current.status === "setup_required"
          ? current
          : { status: "auth_required", message: cloudSession.message },
      );
    }
  }

  async function logout() {
    await signOutFromSupabase();
    setCurrentUser(null);
    setSelectedOperation(null);
    setActiveView("desk");
    setSearch("");
  }

  async function refreshDatabaseStatus() {
    setDatabaseBusy(true);
    const result = await checkDatabaseStatus();
    setDatabaseState(result);
    setDatabaseBusy(false);
  }

  async function syncToSupabase() {
    setDatabaseBusy(true);
    let result = await syncLocalDataToSupabase({
      institutions: allInstitutions,
      operations,
      results,
      uploads,
      activityLogs,
    });
    if (result.status === "ready") {
      const extensionResults = await Promise.all([
        ...financeRecords.map((record) => saveFinanceRecord(record)),
        ...stockItems.map((item) => saveStockItem(item)),
        ...qualityChecks.map((check) => saveQualityCheck(check)),
        ...notificationRecords.map((notification) => saveNotificationRecord(notification)),
      ]);
      const failed = extensionResults.find((item) => item.status !== "ready");
      if (failed) result = failed;
    }
    setDatabaseState(result);
    const run = {
      id: `sync-${Date.now()}`,
      direction: "local_to_cloud",
      status: result.status === "ready" ? "Basarili" : "Hatali",
      recordCount: operations.length + results.length + uploads.length + activityLogs.length,
      message: result.message,
      actorName: currentUser?.name || "Sistem",
      createdAt: new Date().toISOString(),
    };
    setSyncRuns((current) => [run, ...current].slice(0, 20));
    if (result.status === "ready") {
      const cloudRun = await createSyncRun(run);
      if (cloudRun.status === "ready") {
        setSyncRuns((current) => [cloudRun.data, ...current.filter((item) => item.id !== run.id)].slice(0, 20));
      }
    }
    setDatabaseBusy(false);
  }

  async function loadFromSupabase() {
    setDatabaseBusy(true);
    const result = await loadSupabaseData();

    if (result.status === "ready" && result.data) {
      const baseInstitutionIds = new Set(institutions.map((institution) => institution.id));
      setCustomInstitutions(
        result.data.institutions.filter((institution) => !baseInstitutionIds.has(institution.id)),
      );
      setOperations(result.data.operations);
      setResults(result.data.results);
      setUploads(result.data.uploads);
      setActivityLogs(result.data.activityLogs);
      const extension = await loadPhase4To7Data();
      if (extension.status === "ready" && extension.data) {
        setFinanceRecords(extension.data.financeRecords);
        if (extension.data.stockItems.length > 0) setStockItems(extension.data.stockItems);
        setQualityChecks(extension.data.qualityChecks);
        setNotificationRecords(extension.data.notificationRecords);
        setSyncRuns(extension.data.syncRuns);
      }
    }

    const run = {
      id: `sync-${Date.now()}`,
      direction: "cloud_to_local",
      status: result.status === "ready" ? "Basarili" : "Hatali",
      recordCount: result.data?.operations?.length || 0,
      message: result.message,
      actorName: currentUser?.name || "Sistem",
      createdAt: new Date().toISOString(),
    };
    setSyncRuns((current) => [run, ...current].slice(0, 20));
    if (result.status === "ready") {
      const cloudRun = await createSyncRun(run);
      if (cloudRun.status === "ready") {
        setSyncRuns((current) => [cloudRun.data, ...current.filter((item) => item.id !== run.id)].slice(0, 20));
      }
    }
    setDatabaseState({ status: result.status, message: result.message });
    setDatabaseBusy(false);
  }

  async function updateFinance(operation, changes) {
    const economics = templateEconomics[operation.template] || { unitPrice: 0, costPrice: 0 };
    const existing = financeRecords.find((record) => record.operationId === operation.id);
    const nextRecord = {
      id: existing?.id || `finance-${operation.id}`,
      operationId: operation.id,
      institutionId: operation.institutionId,
      unitPrice: existing?.unitPrice ?? economics.unitPrice,
      costPrice: existing?.costPrice ?? economics.costPrice,
      quantity: existing?.quantity ?? finalQuantity(operation),
      invoiceNo: existing?.invoiceNo || "",
      paymentStatus: existing?.paymentStatus || "Bekliyor",
      paidAmount: existing?.paidAmount || 0,
      dueDate: existing?.dueDate || operation.deadline,
      notes: existing?.notes || "",
      ...changes,
    };
    setFinanceRecords((current) => [
      nextRecord,
      ...current.filter((record) => record.operationId !== operation.id),
    ]);
    if (databaseState.status === "ready") {
      const result = await saveFinanceRecord(nextRecord);
      if (result.status === "ready") {
        setFinanceRecords((current) => [
          result.data,
          ...current.filter((record) => record.operationId !== operation.id),
        ]);
      }
    }
    logActivity({
      type: "finance",
      title: `${operation.id} finans kaydi guncellendi`,
      description: `${nextRecord.paymentStatus}, tahsil edilen ${nextRecord.paidAmount} TL.`,
      operationId: operation.id,
    });
  }

  async function adjustStock(item, quantity, type) {
    const amount = Math.max(Number(quantity || 0), 0);
    if (!amount) return;
    const delta = type === "Giris" ? amount : -amount;
    const nextItem = { ...item, onHand: Math.max(item.onHand + delta, 0) };
    setStockItems((current) => current.map((row) => (row.id === item.id ? nextItem : row)));
    if (databaseState.status === "ready") {
      const result = await saveStockItem(nextItem, {
        type,
        quantity: amount,
        description: `${item.name} manuel stok hareketi`,
        actorName: currentUser?.name || "Sistem",
      });
      if (result.status === "ready") {
        setStockItems((current) => current.map((row) => (row.id === item.id ? result.data : row)));
      }
    }
    logActivity({
      type: "stock",
      title: `${item.name} stogu guncellendi`,
      description: `${type}: ${amount} adet. Yeni stok ${nextItem.onHand}.`,
    });
  }

  async function toggleQualityCheck(operation, checkKey, label, completed) {
    const existing = qualityChecks.find(
      (check) => check.operationId === operation.id && check.checkKey === checkKey,
    );
    const nextCheck = {
      id: existing?.id || `quality-${operation.id}-${checkKey}`,
      operationId: operation.id,
      checkKey,
      label,
      completed,
      completedBy: completed ? currentUser?.name || "Sistem" : "",
      completedAt: completed ? new Date().toISOString() : "",
      note: existing?.note || "",
    };
    setQualityChecks((current) => [
      nextCheck,
      ...current.filter(
        (check) => !(check.operationId === operation.id && check.checkKey === checkKey),
      ),
    ]);
    if (databaseState.status === "ready") {
      const result = await saveQualityCheck(nextCheck);
      if (result.status === "ready") {
        setQualityChecks((current) => [
          result.data,
          ...current.filter(
            (check) => !(check.operationId === operation.id && check.checkKey === checkKey),
          ),
        ]);
      }
    }
    logActivity({
      type: "quality",
      title: `${operation.id} kalite kontrolu ${completed ? "tamamlandi" : "geri acildi"}`,
      description: label,
      operationId: operation.id,
    });
  }

  async function changeNotificationStatus(notification, status) {
    const nextRecord = {
      ...notification,
      operationId: notification.operation?.id || notification.operationId || "",
      status,
      sentAt: status === "Gonderildi" ? new Date().toISOString() : notification.sentAt || "",
    };
    setNotificationRecords((current) => [
      nextRecord,
      ...current.filter((item) => item.id !== notification.id),
    ]);
    if (databaseState.status === "ready") {
      const result = await saveNotificationRecord(nextRecord);
      if (result.status === "ready") {
        setNotificationRecords((current) => [
          result.data,
          ...current.filter((item) => item.id !== notification.id),
        ]);
      }
    }
    logActivity({
      type: "notification",
      title: `${notification.title} ${status.toLocaleLowerCase("tr")}`,
      description: `${notification.recipient} - ${notification.channel}`,
      operationId: nextRecord.operationId,
    });
  }

  function updateForm(name, value) {
    setFormState((current) => {
      if (name === "institutionId") {
        return {
          ...current,
          institutionId: value,
          autoQuantity: institutionById(value).capacity,
        };
      }

      return { ...current, [name]: value };
    });
  }

  function logActivity({ type, title, description, operationId = "" }) {
    const nextLog = {
      id: `LOG-${Date.now()}`,
      type,
      title,
      description,
      actor: currentUser?.name || "Sistem",
      operationId,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setActivityLogs((current) => [nextLog, ...current]);
  }

  function createOperation(event) {
    event.preventDefault();
    const nextOperation = {
      id: `OP-${1028 + operations.length}`,
      institutionId: formState.institutionId,
      template: availableTemplates.includes(formState.template) ? formState.template : availableTemplates[0],
      status: "Kayit acik",
      owner: formState.owner,
      plannedDate: formState.plannedDate,
      deadline: formState.deadline,
      autoQuantity: Number(formState.autoQuantity),
      manualQuantity: formState.manualQuantity,
      notes: formState.notes,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setOperations((current) => [nextOperation, ...current]);
    logActivity({
      type: "create",
      title: `${operationDisplayTitle(nextOperation)} acildi`,
      description: `${nextOperation.template} operasyonu ${nextOperation.owner} sorumlulugunda baslatildi.`,
      operationId: nextOperation.id,
    });
    setFormState({
      institutionId: "inst-1",
      template: "Deneme sinavi paketi",
      plannedDate: "",
      deadline: "",
      autoQuantity: institutions[0].capacity,
      manualQuantity: "",
      owner: "Ayse Demir",
      notes: "",
    });
    setActiveView("desk");
  }

  function addOperationFromPreset({
    institutionId,
    template,
    plannedDate,
    deadline,
    manualQuantity,
    notes,
    owner,
    navigate = true,
  }) {
    const institution = institutionById(institutionId);
    const nextOperation = {
      id: `OP-${1028 + operations.length}`,
      institutionId,
      template,
      status: "Kayit acik",
      owner,
      plannedDate,
      deadline,
      autoQuantity: institution.capacity,
      manualQuantity: manualQuantity ?? "",
      notes,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setOperations((current) => [nextOperation, ...current]);
    logActivity({
      type: "create",
      title: `${operationDisplayTitle(nextOperation)} acildi`,
      description: `${template} operasyonu kurum sayfasi veya hizli aksiyondan olusturuldu.`,
      operationId: nextOperation.id,
    });
    if (navigate) {
      setActiveView("desk");
      setDeskTab("operations");
    }
    return nextOperation;
  }

  function createBookDeliveryForInstitution(institutionId) {
    const institution = institutionById(institutionId);
    addOperationFromPreset({
      institutionId,
      template: "Toplu kitap teslimati",
      plannedDate: new Date().toISOString().slice(0, 10),
      deadline: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      manualQuantity: institution.capacity,
      owner: "Selin Arslan",
      notes: `${institution.name} icin kaynak kitap teslimati hazirlanacak.`,
    });
  }

  async function addInstitutionTrialSchedule(schedule) {
    const operation = addOperationFromPreset({
      institutionId: schedule.institutionId,
      template: "Deneme sinavi paketi",
      plannedDate: schedule.examDate,
      deadline: schedule.preparationDeadline,
      manualQuantity: schedule.quantity,
      owner: "Mert Kaya",
      notes: `${schedule.title} (${schedule.grade}) kurum takviminden otomatik acildi.`,
      navigate: false,
    });
    const nextSchedule = {
      ...schedule,
      id: `trial-plan-${Date.now()}`,
      status: "Operasyon acildi",
      autoCreateOperation: true,
      operationId: operation.id,
    };

    if (databaseState.status === "ready") {
      const operationResult = await saveOperationToSupabase(operation);
      if (operationResult.status === "ready") {
        const result = await createTrialSchedule(nextSchedule);
        if (result.status === "ready") {
          setTrialSchedules((current) => [result.data, ...current]);
          return;
        }
      }
    }
    setTrialSchedules((current) => [nextSchedule, ...current]);
  }

  async function addInstitutionBookOrder(order) {
    const nextOrder = {
      ...order,
      id: `book-order-${Date.now()}`,
      orderNo: `KS-${new Date().getFullYear()}-${String(bookOrders.length + 1).padStart(3, "0")}`,
      requestedDate: new Date().toISOString().slice(0, 10),
      status: "Talep alindi",
      owner: "Selin Arslan",
      operationId: "",
    };
    if (databaseState.status === "ready") {
      const result = await createBookOrder(nextOrder);
      if (result.status === "ready") {
        setBookOrders((current) => [result.data, ...current]);
        return;
      }
    }
    setBookOrders((current) => [nextOrder, ...current]);
  }

  async function createOperationForBookOrder(order) {
    if (order.operationId) return;
    const operation = addOperationFromPreset({
      institutionId: order.institutionId,
      template: "Toplu kitap teslimati",
      plannedDate: order.requestedDate,
      deadline: order.deadline,
      manualQuantity: order.quantity,
      owner: order.owner || "Selin Arslan",
      notes: `${order.orderNo} numarali ${order.title} kitap siparisinden operasyon acildi.`,
      navigate: false,
    });
    const nextOrder = { ...order, status: "Onaylandi", operationId: operation.id };
    setBookOrders((current) => current.map((item) => (item.id === order.id ? nextOrder : item)));
    if (databaseState.status === "ready") {
      await saveOperationToSupabase(operation);
      await updateBookOrder(nextOrder);
    }
  }

  async function changeBookOrderStatus(order, status) {
    const nextOrder = { ...order, status };
    setBookOrders((current) => current.map((item) => (item.id === order.id ? nextOrder : item)));
    if (databaseState.status === "ready" && isCloudCrmId(order.id)) {
      await updateBookOrder(nextOrder);
    }
  }

  async function addShipment(shipment) {
    const now = new Date().toISOString();
    const nextShipment = {
      ...shipment,
      id: `shipment-${Date.now()}`,
      status: "Kargoya verildi",
      shippedAt: now,
      deliveredAt: "",
      lastEventAt: now,
      lastEventDescription: "Gonderi takip kaydi olusturuldu.",
      lastSyncedAt: "",
      syncStatus: "Bekliyor",
      syncError: "",
    };
    const nextEvent = {
      id: `shipment-event-${Date.now()}`,
      shipmentId: nextShipment.id,
      externalEventId: "",
      status: nextShipment.status,
      description: nextShipment.lastEventDescription,
      location: nextShipment.recipientCity,
      eventAt: now,
    };

    if (databaseState.status === "ready" && isCloudCrmId(shipment.bookOrderId)) {
      const result = await createShipment(nextShipment);
      if (result.status === "ready") {
        const cloudEvent = { ...nextEvent, shipmentId: result.data.id };
        const eventResult = await createShipmentEvent(cloudEvent);
        setShipments((current) => [result.data, ...current]);
        if (eventResult.status === "ready") setShipmentEvents((current) => [eventResult.data, ...current]);
        const relatedOrder = bookOrders.find((order) => order.id === shipment.bookOrderId);
        if (relatedOrder) await changeBookOrderStatus(relatedOrder, "Kargoda");
        return;
      }
    }

    setShipments((current) => [nextShipment, ...current]);
    setShipmentEvents((current) => [nextEvent, ...current]);
    const relatedOrder = bookOrders.find((order) => order.id === shipment.bookOrderId);
    if (relatedOrder) await changeBookOrderStatus(relatedOrder, "Kargoda");
  }

  async function changeShipmentStatus(shipment, status, description, location, syncMetadata = null) {
    const now = new Date().toISOString();
    const nextShipment = {
      ...shipment,
      status,
      deliveredAt: status === "Teslim edildi" ? now : shipment.deliveredAt,
      lastEventAt: now,
      lastEventDescription: description || status,
      lastSyncedAt: syncMetadata ? now : shipment.lastSyncedAt,
      syncStatus: syncMetadata ? "Basarili" : "Bekliyor",
      syncError: "",
    };
    const nextEvent = {
      id: `shipment-event-${Date.now()}`,
      shipmentId: shipment.id,
      externalEventId: "",
      status,
      description: description || status,
      location: location || "",
      eventAt: now,
    };

    setShipments((current) => current.map((item) => (item.id === shipment.id ? nextShipment : item)));
    setShipmentEvents((current) => [nextEvent, ...current]);

    if (databaseState.status === "ready" && isCloudCrmId(shipment.id)) {
      const shipmentResult = await updateShipment(nextShipment);
      const eventResult = await createShipmentEvent(nextEvent);
      if (shipmentResult.status === "ready") {
        setShipments((current) =>
          current.map((item) => (item.id === shipment.id ? shipmentResult.data : item)),
        );
      }
      if (eventResult.status === "ready") {
        setShipmentEvents((current) =>
          current.map((item) => (item.id === nextEvent.id ? eventResult.data : item)),
        );
      }
    }

    if (status === "Teslim edildi") {
      const relatedOrder = bookOrders.find((order) => order.id === shipment.bookOrderId);
      if (relatedOrder) await changeBookOrderStatus(relatedOrder, "Teslim edildi");
    }
  }

  async function syncShipment(shipment) {
    const result = await syncShipmentWithProvider(shipment);
    if (result.status !== "ready") return result;
    await changeShipmentStatus(
      shipment,
      result.data.status,
      result.data.description,
      result.data.location,
      { responseCode: result.responseCode },
    );
    return {
      status: "ready",
      message: `${result.data.status}: ${result.data.description}`,
    };
  }

  function advanceOperation(id) {
    const targetOperation = operations.find((operation) => operation.id === id);
    const nextStatus = targetOperation ? statuses[statusIndex(targetOperation.status) + 1] : "";

    setOperations((current) =>
      current.map((operation) => {
        if (operation.id !== id) return operation;
        return nextStatus ? { ...operation, status: nextStatus } : operation;
      }),
    );

    if (targetOperation && nextStatus) {
      logActivity({
        type: "status",
        title: `${operationDisplayTitle(targetOperation)} ilerletildi`,
        description: `${targetOperation.status} durumundan ${nextStatus} durumuna gecildi.`,
        operationId: targetOperation.id,
      });
    }
  }

  function toggleSetup(stepId, checked) {
    setCompletedSetup((current) => {
      if (checked) return Array.from(new Set([...current, stepId]));
      return current.filter((step) => step !== stepId);
    });
  }

  function submitInstitutionUpload(event) {
    event.preventDefault();
    const nextUpload = {
      id: `UP-${3101 + uploads.length}`,
      institutionId: effectiveInstitutionId,
      operationId: uploadForm.operationId || institutionOperations[0]?.id || "",
      fileName: uploadForm.fileName || `${currentInstitution.name.toLocaleLowerCase("tr")}-sonuc-dosyasi.xlsx`,
      type: uploadForm.type,
      status: "Dogrulama bekliyor",
      uploadedAt: new Date().toISOString().slice(0, 10),
      note: uploadForm.note || "Kurum panelinden yuklendi.",
    };

    setUploads((current) => [nextUpload, ...current]);
    logActivity({
      type: "upload",
      title: `${nextUpload.fileName} yuklendi`,
      description: `${currentInstitution.name} dosyasi manuel dogrulama kuyruguna gonderdi.`,
      operationId: nextUpload.operationId,
    });
    setUploadForm({ operationId: "", fileName: "", type: "Sonuc dosyasi", note: "" });
  }

  function verifyUpload(uploadId, decision) {
    const upload = uploads.find((item) => item.id === uploadId);
    if (!upload) return;

    setUploads((current) =>
      current.map((item) =>
        item.id === uploadId
          ? {
              ...item,
              status: decision === "approved" ? "Dogrulandi" : "Revize istendi",
              verifiedAt: new Date().toISOString().slice(0, 10),
            }
          : item,
      ),
    );

    logActivity({
      type: "verify",
      title: `${upload.fileName} ${decision === "approved" ? "dogrulandi" : "revize istendi"}`,
      description:
        decision === "approved"
          ? "Dosya manuel kontrolden gecti ve sonuc kaydi hazirlandi."
          : "Dosya icin kuruma revize talebi acildi.",
      operationId: upload.operationId,
    });

    if (decision === "approved") {
      setResults((current) => [
        {
          id: `RS-${2041 + current.length}`,
          operationId: upload.operationId,
          institutionId: upload.institutionId,
          title: `${upload.type} dogrulama sonucu`,
          status: "Sonuc hazir",
          recordCount: finalQuantity(operations.find((operation) => operation.id === upload.operationId) || { autoQuantity: 0 }),
          verifiedBy: "Operasyon ekibi",
          readyAt: new Date().toISOString().slice(0, 10),
          note: `${upload.fileName} dosyasi manuel dogrulamadan gecti.`,
        },
        ...current,
      ]);
    }
  }

  function isCloudCrmId(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
  }

  function setCrmResult(result, successMessage) {
    if (result?.status === "ready") {
      setCrmMessage(successMessage);
      return true;
    }
    setCrmMessage(result?.message || "Kayit yerelde guncellendi; bulut islemi tamamlanamadi.");
    return false;
  }

  async function loadCrmFromSupabase() {
    setDatabaseBusy(true);
    const result = await loadCrmData();
    if (result.status === "ready" && result.data) {
      setCrmAccounts(result.data.accounts);
      setCrmContacts(result.data.contacts);
      setCrmInteractions(result.data.interactions);
      setCrmTasks(result.data.tasks);
      setCrmOpportunities(result.data.opportunities);
      setSelectedCrmAccountId(result.data.accounts[0]?.id || "");
    }
    setCrmMessage(result.message);
    setDatabaseBusy(false);
  }

  async function addCrmAccount(account) {
    if (databaseState.status === "ready") {
      const result = await createCrmAccount(account);
      if (setCrmResult(result, "Kurum CRM kaydi Supabase'e eklendi.")) {
        setCrmAccounts((current) => [result.data, ...current]);
        setSelectedCrmAccountId(result.data.id);
        return;
      }
    }

    const localAccount = { ...account, id: `crm-account-${Date.now()}` };
    setCrmAccounts((current) => [localAccount, ...current]);
    setSelectedCrmAccountId(localAccount.id);
    setCrmMessage("Kurum CRM kaydi yerel veritabanina eklendi.");
  }

  async function saveCrmAccount(account) {
    setCrmAccounts((current) => current.map((item) => (item.id === account.id ? account : item)));
    if (databaseState.status === "ready" && isCloudCrmId(account.id)) {
      const result = await updateCrmAccount(account);
      setCrmResult(result, "Kurum bilgileri Supabase'de guncellendi.");
    } else {
      setCrmMessage("Kurum bilgileri yerel veritabaninda guncellendi.");
    }
  }

  async function removeCrmAccount(accountId) {
    if (databaseState.status === "ready" && isCloudCrmId(accountId)) {
      const result = await deleteCrmAccount(accountId);
      if (!setCrmResult(result, "Kurum CRM kaydi Supabase'den silindi.")) return;
    }
    const remaining = crmAccounts.filter((account) => account.id !== accountId);
    setCrmAccounts(remaining);
    setCrmContacts((current) => current.filter((contact) => contact.accountId !== accountId));
    setCrmInteractions((current) => current.filter((interaction) => interaction.accountId !== accountId));
    setCrmTasks((current) => current.filter((task) => task.accountId !== accountId));
    setCrmOpportunities((current) =>
      current.filter((opportunity) => opportunity.accountId !== accountId),
    );
    setSelectedCrmAccountId(remaining[0]?.id || "");
    setCrmMessage("Kurum ve bagli CRM kayitlari silindi.");
  }

  async function addCrmContact(contact) {
    if (databaseState.status === "ready" && isCloudCrmId(contact.accountId)) {
      const result = await createCrmContact(contact);
      if (setCrmResult(result, "Kisi Supabase'e eklendi.")) {
        setCrmContacts((current) => [result.data, ...current]);
        return;
      }
    }
    setCrmContacts((current) => [{ ...contact, id: `crm-contact-${Date.now()}` }, ...current]);
    setCrmMessage("Kisi yerel CRM kaydina eklendi.");
  }

  async function removeCrmContact(contactId) {
    if (databaseState.status === "ready" && isCloudCrmId(contactId)) {
      const result = await deleteCrmContact(contactId);
      if (!setCrmResult(result, "Kisi Supabase'den silindi.")) return;
    }
    setCrmContacts((current) => current.filter((contact) => contact.id !== contactId));
    setCrmMessage("Kisi CRM kaydindan silindi.");
  }

  async function addCrmInteraction(interaction) {
    const nextInteraction = {
      ...interaction,
      actorName: currentUser?.name || "Operasyon ekibi",
      interactionAt: new Date().toISOString(),
    };
    if (databaseState.status === "ready" && isCloudCrmId(interaction.accountId)) {
      const result = await createCrmInteraction(nextInteraction);
      if (setCrmResult(result, "Gorusme Supabase'e kaydedildi.")) {
        setCrmInteractions((current) => [result.data, ...current]);
        return;
      }
    }
    setCrmInteractions((current) => [
      { ...nextInteraction, id: `crm-interaction-${Date.now()}` },
      ...current,
    ]);
    setCrmMessage("Gorusme yerel CRM gecmisine kaydedildi.");
  }

  async function addCrmTask(task) {
    if (databaseState.status === "ready" && isCloudCrmId(task.accountId)) {
      const result = await createCrmTask(task);
      if (setCrmResult(result, "Takip gorevi Supabase'e eklendi.")) {
        setCrmTasks((current) => [result.data, ...current]);
        return;
      }
    }
    setCrmTasks((current) => [{ ...task, id: `crm-task-${Date.now()}` }, ...current]);
    setCrmMessage("Takip gorevi yerel CRM kaydina eklendi.");
  }

  async function changeCrmTask(task, updates) {
    const nextTask = { ...task, ...updates };
    setCrmTasks((current) => current.map((item) => (item.id === task.id ? nextTask : item)));
    if (databaseState.status === "ready" && isCloudCrmId(task.id)) {
      const result = await updateCrmTask(nextTask);
      setCrmResult(result, "Takip gorevi Supabase'de guncellendi.");
    } else {
      setCrmMessage("Takip gorevi yerel CRM kaydinda guncellendi.");
    }
  }

  async function removeCrmTask(taskId) {
    if (databaseState.status === "ready" && isCloudCrmId(taskId)) {
      const result = await deleteCrmTask(taskId);
      if (!setCrmResult(result, "Takip gorevi Supabase'den silindi.")) return;
    }
    setCrmTasks((current) => current.filter((task) => task.id !== taskId));
    setCrmMessage("Takip gorevi silindi.");
  }

  async function addCrmOpportunity(opportunity) {
    if (databaseState.status === "ready" && isCloudCrmId(opportunity.accountId)) {
      const result = await createCrmOpportunity(opportunity);
      if (setCrmResult(result, "Firsat Supabase'e eklendi.")) {
        setCrmOpportunities((current) => [result.data, ...current]);
        return;
      }
    }
    setCrmOpportunities((current) => [
      { ...opportunity, id: `crm-opportunity-${Date.now()}` },
      ...current,
    ]);
    setCrmMessage("Firsat yerel CRM satis hattina eklendi.");
  }

  async function changeCrmOpportunity(opportunity, updates) {
    const nextOpportunity = { ...opportunity, ...updates };
    setCrmOpportunities((current) =>
      current.map((item) => (item.id === opportunity.id ? nextOpportunity : item)),
    );
    if (databaseState.status === "ready" && isCloudCrmId(opportunity.id)) {
      const result = await updateCrmOpportunity(nextOpportunity);
      setCrmResult(result, "Firsat Supabase'de guncellendi.");
    } else {
      setCrmMessage("Firsat asamasi yerel CRM kaydinda guncellendi.");
    }
  }

  async function removeCrmOpportunity(opportunityId) {
    if (databaseState.status === "ready" && isCloudCrmId(opportunityId)) {
      const result = await deleteCrmOpportunity(opportunityId);
      if (!setCrmResult(result, "Firsat Supabase'den silindi.")) return;
    }
    setCrmOpportunities((current) =>
      current.filter((opportunity) => opportunity.id !== opportunityId),
    );
    setCrmMessage("Firsat satis hattindan silindi.");
  }

  function addInstitution(event) {
    event.preventDefault();
    if (!canManageAccounts) return;

    const nextInstitution = {
      id: `inst-local-${Date.now()}`,
      name: newInstitutionForm.name.trim(),
      city: newInstitutionForm.city.trim() || "Belirtilmedi",
      contact: newInstitutionForm.contact.trim() || "Yetkili girilmedi",
      team: newInstitutionForm.team.trim() || "Yeni kurumlar",
      capacity: Number(newInstitutionForm.capacity || 0),
      open: 0,
    };

    setCustomInstitutions((current) => [nextInstitution, ...current]);
    setInstitutionSessionId(nextInstitution.id);
    setNewUserForm((current) => ({ ...current, institutionId: nextInstitution.id }));
    setNewInstitutionForm({
      name: "",
      city: "",
      contact: "",
      team: "Yeni kurumlar",
      capacity: 100,
    });
  }

  function addUser(event) {
    event.preventDefault();
    if (!canManageAccounts) return;

    const role =
      newUserForm.accountType === "stationery_owner"
        ? "admin"
        : newUserForm.accountType === "institution_user"
          ? "institution"
          : newUserForm.staffRole;
    const selectedInstitutionId =
      role === "institution" ? newUserForm.institutionId || allInstitutions[0]?.id : null;
    const title =
      role === "admin"
        ? "Kirtasiye Yoneticisi"
        : role === "trial_staff"
          ? "Deneme Takip Elemani"
          : role === "order_staff"
            ? "Siparis Takip Elemani"
            : `${institutionById(selectedInstitutionId).name} Yetkilisi`;
    const nextUser = {
      id: `user-local-${Date.now()}`,
      name: newUserForm.name.trim(),
      email: newUserForm.email.trim(),
      password: newUserForm.password,
      role,
      parentId: role === "trial_staff" || role === "order_staff" ? newUserForm.parentId : null,
      institutionId: selectedInstitutionId,
      title,
      local: true,
      canManageAccounts: role === "admin",
    };

    setCustomUsers((current) => [nextUser, ...current]);
    setLoginForm({ email: nextUser.email, password: nextUser.password });
    setNewUserForm({
      accountType: "stationery_staff",
      name: "",
      email: "",
      password: "",
      staffRole: "order_staff",
      parentId: currentUser?.id || "user-admin",
      institutionId: allInstitutions[0]?.id || "inst-1",
    });
  }

  if (!loaded) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f4f7fb] p-6">
        <Panel className="w-full max-w-md">
          <Eyebrow>Oturum hazirlaniyor</Eyebrow>
          <h1 className="text-2xl font-extrabold">Operasyon paneli yukleniyor</h1>
        </Panel>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        loginForm={loginForm}
        setLoginForm={setLoginForm}
        authError={authError}
        onLogin={login}
        users={allUsers}
      />
    );
  }

  return (
    <div className="grid min-h-screen grid-cols-[240px_minmax(0,1fr)] bg-[#f6f7f9] max-[1040px]:grid-cols-1">
      <aside className="flex flex-col bg-nav px-4 py-5 text-white max-[1040px]:gap-4 max-sm:p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-amber-300 font-extrabold text-nav">
            O
          </div>
          <div>
            <strong className="block">Operasyon Merkezi</strong>
            <span className="block text-xs text-slate-300">Kirtasiye ekibi</span>
          </div>
        </div>

        {roleMode === "admin" ? (
          <nav className="mt-8 grid gap-1.5 max-[1040px]:mt-0 max-[1040px]:grid-cols-4 max-sm:grid-cols-2" aria-label="Bolumler">
            {navigationItems.map(([view, icon, label]) => (
              <button
                key={view}
                type="button"
                data-testid={`nav-${view}`}
                onClick={() => setActiveView(view)}
                aria-current={activeView === view ? "page" : undefined}
                className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-bold transition ${
                  activeView === view ? "bg-white text-nav" : "text-slate-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className={`grid h-7 w-7 place-items-center rounded-md ${
                  activeView === view ? "bg-emerald-50 text-accent" : "bg-white/10 text-slate-200"
                }`}>
                  <NavIcon name={icon} />
                </span>
                {label}
              </button>
            ))}
          </nav>
        ) : (
          <div className="rounded-lg border border-white/10 bg-white/5 p-4">
            <span className="text-sm text-slate-300">Kurum oturumu</span>
            <strong className="my-1.5 block text-xl">{currentInstitution.name}</strong>
            <p className="m-0 text-sm text-slate-300">Bu modda yalnizca secili kurumun kayitlari gorunur.</p>
          </div>
        )}

        <div className="mt-auto border-t border-white/10 pt-4 max-[1040px]:mt-0">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-extrabold">
              {currentUser.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-sm">{currentUser.name}</strong>
              <span className="block truncate text-xs text-slate-300">{roleLabel(currentUser)}</span>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Cikis yap"
              aria-label="Cikis yap"
              className="grid h-9 w-9 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <NavIcon name="close" />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 px-7 py-6 max-sm:p-4">
        <header className="mb-7 flex items-center justify-between gap-5 border-b border-line pb-5 max-sm:flex-col max-sm:items-stretch">
          <div>
            <h1 className="text-3xl font-extrabold tracking-normal max-sm:text-2xl">
              {currentViews[activeView] || "Operasyon masasi"}
            </h1>
            <p className="mb-0 mt-1 text-sm text-muted">
              {activeView === "desk"
                ? `${metrics.focus} is aksiyon bekliyor. Once bekleyenleri tamamlayin.`
                : activeView === "institutionPages"
                  ? "Kurum takvimleri, denemeler ve kitap siparisleri."
                  : activeView === "shipping"
                    ? "Kargoya verilen siparisler ve teslimat hareketleri."
                    : "Raporlar, finans, stok ve sistem ayarlari."}
            </p>
          </div>
          <div className="flex items-center gap-3 max-sm:flex-col max-sm:items-stretch">
            {roleMode === "admin" && activeView === "desk" ? (
              <label className="flex min-w-80 items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 max-sm:min-w-0">
                <span className="text-sm font-extrabold text-muted" aria-hidden="true">Ara</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full border-0 bg-transparent outline-none"
                  type="search"
                  placeholder="Kurum veya islem ara"
                />
              </label>
            ) : null}
            {roleMode === "admin" && activeView === "institutionPages" ? (
              <select
                value={institutionSessionId}
                onChange={(event) => setInstitutionSessionId(event.target.value)}
                className="min-h-11 rounded-lg border border-line bg-white px-3 font-bold"
                aria-label="Kurum oturumu"
              >
                {allInstitutions.map((institution) => (
                  <option key={institution.id} value={institution.id}>
                    {institution.name}
                  </option>
                ))}
              </select>
            ) : roleMode === "institution" ? (
              <div className="min-h-11 rounded-lg border border-line bg-white px-3 py-2.5 font-bold">
                {currentInstitution.name}
              </div>
            ) : null}
            {roleMode === "admin" ? (
              <button
                type="button"
                onClick={() => setOperationModalOpen(true)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white hover:bg-accent-strong"
              >
                <NavIcon name="plus" />
                Yeni operasyon
              </button>
            ) : null}
          </div>
        </header>

        {roleMode === "institution" || activeView === "institutionPanel" ? (
          <InstitutionPortal
            currentInstitution={currentInstitution}
            operations={institutionOperations}
            results={institutionResults}
            uploads={institutionUploads}
            trialSchedules={trialSchedules.filter((item) => item.institutionId === effectiveInstitutionId)}
            bookOrders={bookOrders.filter((item) => item.institutionId === effectiveInstitutionId)}
            uploadForm={uploadForm}
            setUploadForm={setUploadForm}
            onUpload={submitInstitutionUpload}
            onAddBookOrder={addInstitutionBookOrder}
            onDetail={setSelectedOperation}
          />
        ) : null}

        {roleMode === "admin" && activeView === "desk" && (
          <section>
            <div className="mb-6 grid grid-cols-[minmax(0,1.5fr)_minmax(300px,0.7fr)] gap-5 max-[1040px]:grid-cols-1">
              <section className="rounded-lg border border-line bg-white p-5 shadow-panel">
                <Eyebrow>Hizli baslat</Eyebrow>
                <h2 className="text-xl font-extrabold">Ne yapmak istiyorsunuz?</h2>
                <div className="mt-4 grid grid-cols-3 gap-3 max-sm:grid-cols-1">
                  <button
                    type="button"
                    onClick={() => setOperationModalOpen(true)}
                    className="flex min-h-24 items-start gap-3 rounded-lg border border-line bg-white p-4 text-left hover:border-accent hover:bg-emerald-50"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-100 text-accent">
                      <NavIcon name="plus" />
                    </span>
                    <span>
                      <strong className="block">Operasyon ac</strong>
                      <small className="mt-1 block text-muted">Deneme veya kitap isi</small>
                    </span>
                  </button>
                  {isAdminUser ? (
                    <button
                      type="button"
                      onClick={() => setActiveView("institutionPages")}
                      className="flex min-h-24 items-start gap-3 rounded-lg border border-line bg-white p-4 text-left hover:border-amber-400 hover:bg-amber-50"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700">
                        <NavIcon name="building" />
                      </span>
                      <span>
                        <strong className="block">Kurum islemi</strong>
                        <small className="mt-1 block text-muted">Takvim veya kitap talebi</small>
                      </span>
                    </button>
                  ) : null}
                  {["admin", "order_staff"].includes(currentUser.role) ? (
                    <button
                      type="button"
                      onClick={() => setActiveView("shipping")}
                      className="flex min-h-24 items-start gap-3 rounded-lg border border-line bg-white p-4 text-left hover:border-sky-400 hover:bg-sky-50"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sky-100 text-sky-700">
                        <NavIcon name="truck" />
                      </span>
                      <span>
                        <strong className="block">Kargo takip et</strong>
                        <small className="mt-1 block text-muted">Gonderi ekle veya sorgula</small>
                      </span>
                    </button>
                  ) : null}
                </div>
              </section>

              <section className="rounded-lg bg-nav p-5 text-white">
                <span className="text-sm font-bold text-slate-300">Bugunun odagi</span>
                <strong className="mt-2 block text-4xl">{metrics.focus}</strong>
                <p className="mb-4 mt-1 text-sm text-slate-300">is sizden aksiyon bekliyor</p>
                <button
                  type="button"
                  onClick={() => setDeskTab(approvalItems.length ? "approvals" : deliveryItems.length ? "deliveries" : "alerts")}
                  className="w-full rounded-lg bg-white px-3 py-2.5 text-sm font-extrabold text-nav hover:bg-amber-100"
                >
                  Siradaki ise git
                </button>
              </section>
            </div>

            <div className="mb-6 grid grid-cols-4 gap-3 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
              {[
                ["approvals", "Onay bekleyen", approvalItems.length, "check", "amber"],
                ["deliveries", "Teslim edilecek", deliveryItems.length, "truck", "blue"],
                ["verification", "Dosya kontrolu", verificationItems.length, "fileCheck", "green"],
                ["alerts", "Riskli is", smartAlerts.length, "bell", "red"],
              ].map(([tab, label, count, icon, tone]) => {
                const tones = {
                  amber: "bg-amber-50 text-amber-700",
                  blue: "bg-sky-50 text-sky-700",
                  green: "bg-emerald-50 text-emerald-700",
                  red: "bg-red-50 text-red-700",
                };
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setDeskTab(tab)}
                    className={`grid min-h-24 grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg border p-4 text-left transition ${
                      deskTab === tab ? "border-accent bg-white shadow-panel" : "border-line bg-white hover:border-slate-400"
                    }`}
                  >
                    <span className={`grid h-9 w-9 place-items-center rounded-lg ${tones[tone]}`}>
                      <NavIcon name={icon} />
                    </span>
                    <span className="text-sm font-extrabold">{label}</span>
                    <strong className="text-2xl">{count}</strong>
                  </button>
                );
              })}
            </div>

            <div className="mb-5 flex flex-wrap gap-1 border-b border-line">
              {deskTabs.map(([tab, label]) => {
                const counts = {
                  operations: visibleOperations.length,
                  approvals: approvalItems.length,
                  deliveries: deliveryItems.length,
                  verification: verificationItems.length,
                  alerts: smartAlerts.length,
                };

                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setDeskTab(tab)}
                    className={`border-b-2 px-4 py-3 text-sm font-extrabold transition ${
                      deskTab === tab
                        ? "border-accent text-accent"
                        : "border-transparent text-muted hover:border-slate-300 hover:text-ink"
                    }`}
                  >
                    {label} <span className="ml-1.5 text-xs opacity-70">{counts[tab]}</span>
                  </button>
                );
              })}
            </div>

            {deskTab === "operations" ? (
              <div className="grid grid-cols-[minmax(0,1.8fr)_minmax(320px,0.8fr)] gap-5 max-[1040px]:grid-cols-1">
              <Panel>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold">Tum operasyonlar</h2>
                    <p className="mb-0 mt-1 text-sm text-muted">Durumu degistirmek veya ayrintiyi acmak icin bir kayit secin.</p>
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="min-h-10 rounded-lg border border-line bg-white px-3"
                    aria-label="Durum filtresi"
                  >
                    <option value="all">Tum durumlar</option>
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-3">
                  {visibleOperations.length === 0 ? (
                    <EmptyState>Bu filtrelerde gorunecek islem yok.</EmptyState>
                  ) : (
                    visibleOperations.map((operation) => (
                      <OperationCard
                        key={operation.id}
                        operation={operation}
                        onAdvance={advanceOperation}
                        onDetail={setSelectedOperation}
                      />
                    ))
                  )}
                </div>
              </Panel>

              <Panel>
                <div className="mb-4">
                  <h2 className="text-xl font-extrabold">Once bunlara bakin</h2>
                  <p className="mb-0 mt-1 text-sm text-muted">Geciken ve sirasi gelen isler.</p>
                </div>
                <div className="grid gap-3">
                  {riskItems.length === 0 ? (
                    <EmptyState>Kritik is bulunmuyor.</EmptyState>
                  ) : (
                    riskItems.map((operation) => {
                      const reason = isLate(operation)
                        ? "Son tarih asildi"
                        : operation.status === "Onay bekliyor"
                          ? "Onay bekliyor"
                          : "Teslimat sirasi geldi";
                      return (
                        <article key={operation.id} className="rounded-lg border border-line bg-white p-3">
                          <strong className="block">{reason}</strong>
                          <span className="mt-1 block text-sm text-muted">
                            {operationDisplayTitle(operation)}
                          </span>
                        </article>
                      );
                    })
                  )}
                </div>
              </Panel>
              </div>
            ) : null}

            {deskTab === "approvals" ? (
              <QueueView
                eyebrow="Masa sekmesi"
                title="Onay bekleyen islemler"
                items={approvalItems}
                emptyText="Onaylanacak islem yok."
                onAdvance={advanceOperation}
                onDetail={setSelectedOperation}
              />
            ) : null}

            {deskTab === "deliveries" ? (
              <QueueView
                eyebrow="Masa sekmesi"
                title="Teslimat kuyrugu"
                items={deliveryItems}
                emptyText="Teslimat bekleyen islem yok."
                onAdvance={advanceOperation}
                onDetail={setSelectedOperation}
              />
            ) : null}

            {deskTab === "verification" ? (
              <VerificationView items={verificationItems} onVerify={verifyUpload} />
            ) : null}

            {deskTab === "alerts" ? (
              <AlertsView alerts={smartAlerts} onDetail={setSelectedOperation} />
            ) : null}
          </section>
        )}

        {roleMode === "admin" && activeView === "crm" && (
          <CrmView
            accounts={crmAccounts}
            contacts={crmContacts}
            interactions={crmInteractions}
            tasks={crmTasks}
            opportunities={crmOpportunities}
            institutions={allInstitutions}
            selectedAccount={selectedCrmAccount}
            onSelectAccount={setSelectedCrmAccountId}
            onAddAccount={addCrmAccount}
            onSaveAccount={saveCrmAccount}
            onDeleteAccount={removeCrmAccount}
            onAddContact={addCrmContact}
            onDeleteContact={removeCrmContact}
            onAddInteraction={addCrmInteraction}
            onAddTask={addCrmTask}
            onChangeTask={changeCrmTask}
            onDeleteTask={removeCrmTask}
            onAddOpportunity={addCrmOpportunity}
            onChangeOpportunity={changeCrmOpportunity}
            onDeleteOpportunity={removeCrmOpportunity}
            onLoadCloud={loadCrmFromSupabase}
            databaseState={databaseState}
            databaseBusy={databaseBusy}
            message={crmMessage}
          />
        )}

        {roleMode === "admin" && activeView === "accounts" && canManageAccounts && (
          <AccountsView
            users={allUsers}
            institutions={allInstitutions}
            currentUser={currentUser}
            newInstitutionForm={newInstitutionForm}
            setNewInstitutionForm={setNewInstitutionForm}
            newUserForm={newUserForm}
            setNewUserForm={setNewUserForm}
            onAddInstitution={addInstitution}
            onAddUser={addUser}
          />
        )}

        {roleMode === "admin" && activeView === "institutionPages" && (
          <InstitutionPagesView
            institutions={allInstitutions}
            operations={operations}
            trialSchedules={trialSchedules}
            bookOrders={bookOrders}
            onAddTrialSchedule={addInstitutionTrialSchedule}
            onAddBookOrder={addInstitutionBookOrder}
            onCreateBookOperation={createOperationForBookOrder}
            onChangeBookStatus={changeBookOrderStatus}
            onDetail={setSelectedOperation}
          />
        )}

        {roleMode === "admin" && activeView === "shipping" && ["admin", "order_staff"].includes(currentUser.role) && (
          <ShippingTrackingView
            institutions={allInstitutions}
            bookOrders={bookOrders}
            providers={shippingProviders}
            shipments={shipments}
            shipmentEvents={shipmentEvents}
            onAddShipment={addShipment}
            onChangeStatus={changeShipmentStatus}
            onSyncShipment={syncShipment}
          />
        )}

        {roleMode === "admin" && activeView === "management" && (
          <ManagementView
            alerts={smartAlerts}
            operations={scopedOperations}
            activityLogs={activityLogs}
            notificationQueue={notificationQueue}
            notificationRecords={notificationRecords}
            financeRecords={financeRecords}
            stockItems={stockItems}
            qualityChecks={qualityChecks}
            syncRuns={syncRuns}
            databaseState={databaseState}
            databaseBusy={databaseBusy}
            onRefreshDatabase={refreshDatabaseStatus}
            onSyncDatabase={syncToSupabase}
            onLoadDatabase={loadFromSupabase}
            onUpdateFinance={updateFinance}
            onAdjustStock={adjustStock}
            onToggleQualityCheck={toggleQualityCheck}
            onChangeNotificationStatus={changeNotificationStatus}
            onDetail={setSelectedOperation}
          />
        )}

        {roleMode === "admin" && activeView === "onboarding" && (
          <OnboardingView
            completionRate={completionRate}
            completedSetup={completedSetup}
            toggleSetup={toggleSetup}
          />
        )}
      </main>

      {selectedOperation ? (
        <DetailDialog
          operation={selectedOperation}
          results={results.filter((result) => result.operationId === selectedOperation.id)}
          uploads={uploads.filter((upload) => upload.operationId === selectedOperation.id)}
          activityLogs={activityLogs.filter((log) => log.operationId === selectedOperation.id)}
          onClose={() => setSelectedOperation(null)}
        />
      ) : null}

      {operationModalOpen ? (
        <ActionDialog
          eyebrow="Yeni operasyon"
          title="Islem olustur"
          description="Kurum, islem tipi, tarih ve sorumlu bilgilerini tek adimda kaydedin."
          onClose={() => setOperationModalOpen(false)}
        >
          <CreateOperationView
            compact
            formState={formState}
            selectedInstitution={selectedInstitution}
            availableTemplates={availableTemplates}
            updateForm={updateForm}
            createOperation={(event) => {
              createOperation(event);
              setOperationModalOpen(false);
            }}
            onCreateBookDelivery={(institutionId) => {
              createBookDeliveryForInstitution(institutionId);
              setOperationModalOpen(false);
            }}
          />
        </ActionDialog>
      ) : null}
    </div>
  );
}

function LoginScreen({ loginForm, setLoginForm, authError, onLogin, users }) {
  return (
    <main className="grid min-h-screen grid-cols-[minmax(0,1fr)_minmax(380px,520px)] bg-[#f4f7fb] max-[900px]:grid-cols-1">
      <section className="flex flex-col justify-between bg-nav p-10 text-white max-sm:p-6">
        <div>
          <div className="mb-8 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-amber-100 font-extrabold text-accent-strong">
              OO
            </div>
            <div>
              <strong className="block text-lg">Operasyon Otomasyonu</strong>
              <span className="text-sm text-slate-300">Yerel login / logout prototipi</span>
            </div>
          </div>
          <Eyebrow>Faz 2 oturum katmani</Eyebrow>
          <h1 className="max-w-2xl text-4xl font-extrabold tracking-normal max-sm:text-3xl">
            Kullanici rolune gore ayrilan operasyon ve kurum paneli
          </h1>
          <p className="mt-4 max-w-xl text-slate-300">
            Yonetici tum operasyonu gorur. Kurum kullanicisi sadece kendi kurumuna ait operasyon, dosya ve sonuc
            kayitlarini gorur.
          </p>
        </div>

        <div className="mt-8 grid max-w-2xl grid-cols-2 gap-3 text-sm max-sm:grid-cols-1">
          {users.map((user) => (
            <button
              key={user.id}
              type="button"
              onClick={() => setLoginForm({ email: user.email, password: user.password })}
              className="rounded-lg border border-white/10 bg-white/5 p-3 text-left hover:bg-white/10"
            >
              <strong className="block">{user.name}</strong>
              <span className="block text-slate-300">{user.email}</span>
              <span className="block text-slate-300">Sifre: {user.password}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid place-items-center p-8 max-sm:p-4">
        <Panel className="w-full max-w-md">
          <div className="mb-5">
            <Eyebrow>Giris yap</Eyebrow>
            <h2 className="text-2xl font-extrabold">Yerel oturum</h2>
          </div>
          <form onSubmit={onLogin} className="grid gap-3.5">
            <FormLabel label="E-posta">
              <input
                value={loginForm.email}
                onChange={(event) => setLoginForm((current) => ({ ...current, email: event.target.value }))}
                className="input"
                type="email"
                autoComplete="username"
                required
              />
            </FormLabel>
            <FormLabel label="Sifre">
              <input
                value={loginForm.password}
                onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
                className="input"
                type="password"
                autoComplete="current-password"
                required
              />
            </FormLabel>
            {authError ? <div className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-700">{authError}</div> : null}
            <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white hover:bg-accent-strong">
              Giris yap
            </button>
          </form>
        </Panel>
      </section>
    </main>
  );
}

function AlertsView({ alerts, onDetail }) {
  const high = alerts.filter((alert) => alert.priority === "high").length;
  const medium = alerts.filter((alert) => alert.priority === "medium").length;
  const low = alerts.filter((alert) => alert.priority === "low").length;

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-3 gap-3.5 max-sm:grid-cols-1">
        <MetricCard label="Yuksek risk" value={high} helper="Bugun aksiyon isteyen uyarilar" />
        <MetricCard label="Orta risk" value={medium} helper="Takip edilmesi gereken isler" />
        <MetricCard label="Dusuk risk" value={low} helper="Kontrol ve veri tutarliligi" />
      </div>

      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Eyebrow>Faz 3</Eyebrow>
            <h2 className="text-2xl font-extrabold">Akilli uyarilar ve aksiyon onerileri</h2>
          </div>
          <PlainChip tone={alerts.length ? "amber" : "green"}>{alerts.length} uyari</PlainChip>
        </div>

        <div className="grid gap-3">
          {alerts.length === 0 ? (
            <EmptyState>Su an aksiyon isteyen uyari yok.</EmptyState>
          ) : (
            alerts.map((alert) => <AlertCard key={alert.id} alert={alert} onDetail={onDetail} />)
          )}
        </div>
      </Panel>
    </div>
  );
}

function AlertCard({ alert, onDetail }) {
  const tone = alert.priority === "high" ? "red" : alert.priority === "medium" ? "amber" : "neutral";
  const priorityLabel = alert.priority === "high" ? "Yuksek" : alert.priority === "medium" ? "Orta" : "Dusuk";

  return (
    <article className="rounded-lg border border-line bg-white p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 max-sm:grid-cols-1">
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <PlainChip tone={tone}>{priorityLabel}</PlainChip>
            <PlainChip>{alert.type}</PlainChip>
          </div>
          <h3 className="text-lg font-extrabold">{alert.title}</h3>
          <p className="mb-0 mt-1 text-sm text-muted">{alert.description}</p>
        </div>
        <div className="text-right text-sm text-muted max-sm:text-left">
          <span className="block font-bold text-ink">{alert.owner}</span>
          <span>Aksiyon sahibi</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-paper p-3">
        <span className="text-sm font-bold text-ink">{alert.action}</span>
        {alert.operation ? (
          <button
            type="button"
            onClick={() => onDetail(alert.operation)}
            className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-extrabold text-accent-strong"
          >
            Detay
          </button>
        ) : null}
      </div>
    </article>
  );
}

function ManagementView({
  alerts,
  operations,
  activityLogs,
  notificationQueue,
  notificationRecords,
  financeRecords,
  stockItems,
  qualityChecks,
  syncRuns,
  databaseState,
  databaseBusy,
  onRefreshDatabase,
  onSyncDatabase,
  onLoadDatabase,
  onUpdateFinance,
  onAdjustStock,
  onToggleQualityCheck,
  onChangeNotificationStatus,
  onDetail,
}) {
  return (
    <div className="grid gap-5">
      <Panel className="bg-blue-50">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 max-sm:grid-cols-1">
          <div>
            <Eyebrow>Yonetim alani</Eyebrow>
            <h2 className="text-2xl font-extrabold">Uyari, rapor ve Faz 6 otomasyon ozeti</h2>
            <p className="mb-0 mt-2 max-w-3xl text-sm text-muted">
              Gunluk operasyon Masa ekraninda kalir. Yonetim ekrani risk, finans, stok, denetim ve bildirimleri toplar.
            </p>
          </div>
          <PlainChip tone={alerts.length ? "amber" : "green"}>{alerts.length} uyari</PlainChip>
        </div>
      </Panel>

      <PhaseCompletionView />
      <DatabaseConnectionPanel
        state={databaseState}
        busy={databaseBusy}
        onRefresh={onRefreshDatabase}
        onSync={onSyncDatabase}
        onLoad={onLoadDatabase}
        syncRuns={syncRuns}
      />
      <ExecutiveReportView operations={operations} alerts={alerts} />
      <QualityControlView
        operations={operations}
        activityLogs={activityLogs}
        qualityChecks={qualityChecks}
        onToggle={onToggleQualityCheck}
      />
      <CommunicationAutomationView
        notificationQueue={notificationQueue}
        notificationRecords={notificationRecords}
        onChangeStatus={onChangeNotificationStatus}
        onDetail={onDetail}
      />
      <AlertsView alerts={alerts} onDetail={onDetail} />
      <FinanceStockView
        operations={operations}
        financeRecords={financeRecords}
        stockItems={stockItems}
        onUpdateFinance={onUpdateFinance}
        onAdjustStock={onAdjustStock}
      />
    </div>
  );
}

function PhaseCompletionView() {
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Eyebrow>Faz kapanisi</Eyebrow>
          <h2 className="text-2xl font-extrabold">Faz 1-9 operasyon ve kurum planlama durumu</h2>
        </div>
        <PlainChip tone="green">Kullanilabilir prototip</PlainChip>
      </div>
      <div className="grid grid-cols-4 gap-3.5 max-[1180px]:grid-cols-2 max-sm:grid-cols-1">
        {phaseSummary.map((phase) => (
          <article key={phase.phase} className="rounded-lg border border-line bg-white p-4">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <PlainChip
                  tone={phase.status === "Tamam" ? "green" : phase.status === "Planlandi" ? "neutral" : "amber"}
                >
                  {phase.phase}
                </PlainChip>
                <h3 className="mt-3 text-lg font-extrabold">{phase.title}</h3>
              </div>
              <span className="text-sm font-extrabold text-muted">{phase.status}</span>
            </div>
            <div className="grid gap-2 text-sm text-muted">
              {phase.items.map((item) => (
                <span key={item} className="rounded-lg bg-paper px-3 py-2 font-bold">
                  {item}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </Panel>
  );
}

function DatabaseConnectionPanel({ state, busy, onRefresh, onSync, onLoad, syncRuns }) {
  const statusConfig = {
    checking: { label: "Kontrol ediliyor", tone: "neutral" },
    not_configured: { label: "Yapilandirilmadi", tone: "red" },
    setup_required: { label: "Tablolar bekleniyor", tone: "amber" },
    auth_required: { label: "Auth oturumu gerekli", tone: "amber" },
    ready: { label: "Bulut hazir", tone: "green" },
    error: { label: "Baglanti hatasi", tone: "red" },
  };
  const config = statusConfig[state.status] || statusConfig.error;

  return (
    <Panel>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 max-sm:grid-cols-1">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Eyebrow>Faz 7</Eyebrow>
            <PlainChip tone={config.tone}>{config.label}</PlainChip>
          </div>
          <h2 className="text-2xl font-extrabold">Supabase veri katmani</h2>
          <p className="mb-0 mt-2 max-w-3xl text-sm text-muted">{state.message}</p>
          {state.status === "setup_required" ? (
            <p className="mb-0 mt-3 rounded-lg bg-paper p-3 text-sm font-bold text-ink">
              Supabase SQL Editor icinde migration dosyalarini numara sirasiyla calistir.
            </p>
          ) : null}
          {state.status === "auth_required" ? (
            <p className="mb-0 mt-3 rounded-lg bg-paper p-3 text-sm font-bold text-ink">
              Tablolar hazirsa sonraki adim Supabase Auth kullanicilarini olusturmak ve local login yerine gercek oturum
              acmaktir.
            </p>
          ) : null}
        </div>
        <div className="flex min-w-52 flex-col gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={busy}
            className="rounded-lg bg-paper px-4 py-2.5 font-extrabold text-ink disabled:opacity-50"
          >
            Baglantiyi kontrol et
          </button>
          <button
            type="button"
            onClick={onSync}
            disabled={busy || state.status !== "ready"}
            className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Local veriyi buluta aktar
          </button>
          <button
            type="button"
            onClick={onLoad}
            disabled={busy || state.status !== "ready"}
            className="rounded-lg bg-blue-50 px-4 py-2.5 font-extrabold text-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
          >
            Buluttan veriyi yukle
          </button>
        </div>
      </div>
      {syncRuns.length > 0 ? (
        <div className="mt-4 border-t border-line pt-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <strong>Senkronizasyon gecmisi</strong>
            <PlainChip>{syncRuns.length} kayit</PlainChip>
          </div>
          <div className="grid gap-2">
            {syncRuns.slice(0, 4).map((run) => (
              <article key={run.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-paper p-3">
                <div>
                  <strong className="block">
                    {run.direction === "local_to_cloud"
                      ? "Yerelden buluta"
                      : run.direction === "cloud_to_local"
                        ? "Buluttan yerele"
                        : "Baglanti kontrolu"}
                  </strong>
                  <span className="mt-1 block text-sm text-muted">{run.message}</span>
                </div>
                <PlainChip tone={run.status === "Basarili" ? "green" : "red"}>
                  {run.status} - {run.recordCount}
                </PlainChip>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </Panel>
  );
}

function ExecutiveReportView({ operations, alerts }) {
  const completed = operations.filter((operation) => operation.status === "Kapanis tamamlandi").length;
  const delivered = operations.filter((operation) => operation.status === "Teslim edildi").length;
  const late = operations.filter(isLate).length;
  const open = operations.length - completed;
  const institutionLoads = runtimeInstitutions
    .map((institution) => ({
      institution,
      count: operations.filter((operation) => operation.institutionId === institution.id).length,
      late: operations.filter((operation) => operation.institutionId === institution.id && isLate(operation)).length,
    }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
  const highAlerts = alerts.filter((alert) => alert.priority === "high").length;

  return (
    <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] gap-5 max-[1040px]:grid-cols-1">
      <Panel>
        <div className="mb-4">
          <Eyebrow>Yonetici raporu</Eyebrow>
          <h2 className="text-2xl font-extrabold">Operasyon sagligi</h2>
        </div>
        <div className="grid grid-cols-4 gap-3 max-sm:grid-cols-2">
          <MetricCard label="Acik is" value={open} helper="Kapanmamis kayit" compact />
          <MetricCard label="Teslim" value={delivered} helper="Kapanis bekleyen" compact />
          <MetricCard label="Kapanis" value={completed} helper="Tamamlanan is" compact />
          <MetricCard label="Kritik" value={highAlerts + late} helper="Gecikme ve yuksek risk" compact />
        </div>
      </Panel>

      <Panel>
        <div className="mb-4">
          <Eyebrow>Kurum yogunlugu</Eyebrow>
          <h2 className="text-2xl font-extrabold">En yogun kurumlar</h2>
        </div>
        <div className="grid gap-3">
          {institutionLoads.map((row) => (
            <article key={row.institution.id} className="rounded-lg border border-line bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{row.institution.name}</strong>
                <PlainChip tone={row.late ? "red" : "neutral"}>{row.count} is</PlainChip>
              </div>
              <p className="mb-0 mt-1 text-sm text-muted">
                {row.institution.team} - {row.late ? `${row.late} gecikme` : "Gecikme yok"}
              </p>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function QualityControlView({ operations, activityLogs, qualityChecks, onToggle }) {
  const deliveredNotClosed = operations.filter((operation) => operation.status === "Teslim edildi");
  const missingNotes = operations.filter((operation) => !operation.notes);
  const weakHistory = operations.filter(
    (operation) => activityLogs.filter((log) => log.operationId === operation.id).length < 1,
  );
  const qualityScore = Math.max(
    0,
    100 - deliveredNotClosed.length * 12 - missingNotes.length * 6 - weakHistory.length * 4,
  );
  const recentLogs = activityLogs.slice(0, 8);

  return (
    <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-5 max-[1040px]:grid-cols-1">
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Eyebrow>Faz 5</Eyebrow>
            <h2 className="text-2xl font-extrabold">Kapanis ve kalite kontrolu</h2>
          </div>
          <PlainChip tone={qualityScore >= 80 ? "green" : qualityScore >= 60 ? "amber" : "red"}>
            {qualityScore} puan
          </PlainChip>
        </div>
        <div className="grid gap-3">
          <QualityRow
            label="Teslim edildi ama kapanmadi"
            value={deliveredNotClosed.length}
            helper="Kapanis sonucu girilmeli"
            tone={deliveredNotClosed.length ? "amber" : "green"}
          />
          <QualityRow
            label="Notu eksik operasyon"
            value={missingNotes.length}
            helper="Operasyon hafizasi icin not gerekli"
            tone={missingNotes.length ? "amber" : "green"}
          />
          <QualityRow
            label="Hareket gecmisi zayif"
            value={weakHistory.length}
            helper="Denetim izi tamamlanmali"
            tone={weakHistory.length ? "amber" : "green"}
          />
        </div>
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="mb-3 text-lg font-extrabold">Operasyon kontrol listeleri</h3>
          <div className="grid gap-3">
            {operations
              .filter((operation) => statusIndex(operation.status) >= statusIndex("Teslim edildi"))
              .slice(0, 5)
              .map((operation) => {
                const completedCount = qualityCheckTemplates.filter(([key]) =>
                  qualityChecks.some(
                    (check) => check.operationId === operation.id && check.checkKey === key && check.completed,
                  ),
                ).length;
                return (
                  <article key={operation.id} className="rounded-lg border border-line bg-white p-3">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <strong>{operationDisplayTitle(operation)}</strong>
                      <PlainChip tone={completedCount === qualityCheckTemplates.length ? "green" : "amber"}>
                        {completedCount}/{qualityCheckTemplates.length}
                      </PlainChip>
                    </div>
                    <div className="grid gap-2">
                      {qualityCheckTemplates.map(([key, label]) => {
                        const checked = qualityChecks.some(
                          (check) =>
                            check.operationId === operation.id && check.checkKey === key && check.completed,
                        );
                        return (
                          <label key={key} className="flex items-center gap-3 rounded-lg bg-paper p-2.5 text-sm font-bold">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(event) => onToggle(operation, key, label, event.target.checked)}
                              className="h-4 w-4 accent-accent"
                            />
                            {label}
                          </label>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
          </div>
        </div>
      </Panel>

      <Panel>
        <div className="mb-4">
          <Eyebrow>Denetim izi</Eyebrow>
          <h2 className="text-2xl font-extrabold">Son hareketler</h2>
        </div>
        <ActivityLogList logs={recentLogs} />
      </Panel>
    </div>
  );
}

function QualityRow({ label, value, helper, tone }) {
  return (
    <article className="rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <strong className="block">{label}</strong>
          <span className="mt-1 block text-sm text-muted">{helper}</span>
        </div>
        <PlainChip tone={tone}>{value}</PlainChip>
      </div>
    </article>
  );
}

function ActivityLogList({ logs }) {
  if (logs.length === 0) {
    return <EmptyState>Hareket kaydi yok.</EmptyState>;
  }

  return (
    <div className="grid gap-3">
      {logs.map((log) => (
        <article key={log.id} className="rounded-lg border border-line bg-white p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <strong className="block">{log.title}</strong>
              <span className="mt-1 block text-sm text-muted">{log.description}</span>
            </div>
            <PlainChip>{log.type}</PlainChip>
          </div>
          <p className="mb-0 mt-2 text-xs font-bold text-muted">
            {log.actor} - {formatDate(log.createdAt)}
          </p>
        </article>
      ))}
    </div>
  );
}

function CommunicationAutomationView({ notificationQueue, notificationRecords, onChangeStatus, onDetail }) {
  const queue = notificationQueue.map((item) => {
    const persisted = notificationRecords.find((record) => record.id === item.id);
    return { ...item, ...persisted, operation: item.operation };
  });
  const high = queue.filter((item) => item.priority === "high" && item.status !== "Gonderildi").length;
  const internal = queue.filter((item) => item.audience === "Ic ekip").length;
  const institution = queue.filter((item) => item.audience === "Kurum").length;
  const sent = queue.filter((item) => item.status === "Gonderildi").length;
  const rules = [
    ["Onay bekliyor", "Sorumluya panel hatirlatmasi"],
    ["Teslimat bekliyor", "Siparis ekibine teslimat aksiyonu"],
    ["Teslim edildi", "Kapanis bilgisi hatirlatmasi"],
    ["Dosya yuklendi", "Operasyon ekibine dogrulama gorevi"],
    ["Kapanis tamamlandi", "Kurum panelinde sonuc hazir bildirimi"],
  ];

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-4 gap-3.5 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
        <MetricCard label="Bildirim" value={queue.length} helper="Olusan bildirim kaydi" compact />
        <MetricCard label="Kritik" value={high} helper="Telefon veya hizli aksiyon" compact />
        <MetricCard label="Ic ekip" value={internal} helper="Operasyon kullanicilarina" compact />
        <MetricCard label="Gonderildi" value={sent} helper={`${institution} kurum bildirimi`} compact />
      </div>

      <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] gap-5 max-[1040px]:grid-cols-1">
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Eyebrow>Faz 6</Eyebrow>
              <h2 className="text-2xl font-extrabold">Bildirim ve hatirlatma kuyrugu</h2>
            </div>
            <PlainChip tone={high ? "red" : queue.length ? "amber" : "green"}>
              {queue.filter((item) => !item.status || item.status === "Bekliyor").length} bekliyor
            </PlainChip>
          </div>
          <div className="grid gap-3">
            {queue.length === 0 ? (
              <EmptyState>Gonderilecek bildirim yok.</EmptyState>
            ) : (
              queue.slice(0, 8).map((item) => (
                <article key={item.id} className="rounded-lg border border-line bg-white p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 max-sm:grid-cols-1">
                    <div>
                      <div className="mb-2 flex flex-wrap gap-2">
                        <PlainChip tone={item.priority === "high" ? "red" : item.priority === "medium" ? "amber" : "neutral"}>
                          {item.priority === "high" ? "Kritik" : item.priority === "medium" ? "Takip" : "Bilgi"}
                        </PlainChip>
                        <PlainChip>{item.channel}</PlainChip>
                        <PlainChip tone={item.status === "Gonderildi" ? "green" : "amber"}>
                          {item.status || "Bekliyor"}
                        </PlainChip>
                      </div>
                      <h3 className="text-lg font-extrabold">{item.title}</h3>
                      <p className="mb-0 mt-1 text-sm text-muted">{item.description}</p>
                    </div>
                    <div className="text-right text-sm text-muted max-sm:text-left">
                      <span className="block font-bold text-ink">{item.recipient}</span>
                      <span>{item.audience}</span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.operation ? (
                      <button
                        type="button"
                        onClick={() => onDetail(item.operation)}
                        className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-extrabold text-accent-strong"
                      >
                        Operasyon detayi
                      </button>
                    ) : null}
                    {item.status !== "Gonderildi" ? (
                      <button
                        type="button"
                        onClick={() => onChangeStatus(item, "Gonderildi")}
                        className="rounded-lg bg-accent px-3 py-2 text-sm font-extrabold text-white"
                      >
                        Gonderildi olarak isaretle
                      </button>
                    ) : null}
                    {item.status !== "Iptal" && item.status !== "Gonderildi" ? (
                      <button
                        type="button"
                        onClick={() => onChangeStatus(item, "Iptal")}
                        className="rounded-lg bg-paper px-3 py-2 text-sm font-extrabold text-muted"
                      >
                        Iptal et
                      </button>
                    ) : null}
                  </div>
                </article>
              ))
            )}
          </div>
        </Panel>

        <Panel>
          <div className="mb-4">
            <Eyebrow>Otomasyon kurallari</Eyebrow>
            <h2 className="text-2xl font-extrabold">Yerel kural seti</h2>
          </div>
          <div className="grid gap-3">
            {rules.map(([trigger, action]) => (
              <article key={trigger} className="rounded-lg border border-line bg-white p-3">
                <strong className="block">{trigger}</strong>
                <span className="mt-1 block text-sm text-muted">{action}</span>
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function CrmView({
  accounts,
  contacts,
  interactions,
  tasks,
  opportunities,
  institutions,
  selectedAccount,
  onSelectAccount,
  onAddAccount,
  onSaveAccount,
  onDeleteAccount,
  onAddContact,
  onDeleteContact,
  onAddInteraction,
  onAddTask,
  onChangeTask,
  onDeleteTask,
  onAddOpportunity,
  onChangeOpportunity,
  onDeleteOpportunity,
  onLoadCloud,
  databaseState,
  databaseBusy,
  message,
}) {
  const [query, setQuery] = useState("");
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [accountForm, setAccountForm] = useState(emptyCrmAccount);
  const [editForm, setEditForm] = useState(selectedAccount || emptyCrmAccount);
  const [contactForm, setContactForm] = useState({
    name: "",
    title: "",
    phone: "",
    email: "",
    isPrimary: false,
  });
  const [interactionForm, setInteractionForm] = useState({
    type: "Arama",
    subject: "",
    note: "",
    contactId: "",
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    priority: "Orta",
    assignedTo: "Ayse Demir",
    dueDate: "",
    note: "",
  });
  const [opportunityForm, setOpportunityForm] = useState({
    title: "",
    stage: "Yeni",
    amount: "",
    probability: 20,
    expectedCloseDate: "",
    owner: "Ayse Demir",
    productType: "Deneme sinavi paketi",
    note: "",
  });

  useEffect(() => {
    setEditForm(selectedAccount || emptyCrmAccount);
    setInteractionForm((current) => ({ ...current, contactId: "" }));
  }, [selectedAccount]);

  const filteredAccounts = accounts.filter((account) =>
    `${account.name} ${account.city} ${account.owner} ${account.status}`
      .toLocaleLowerCase("tr")
      .includes(query.toLocaleLowerCase("tr")),
  );
  const accountContacts = contacts.filter((contact) => contact.accountId === selectedAccount?.id);
  const accountInteractions = interactions.filter(
    (interaction) => interaction.accountId === selectedAccount?.id,
  );
  const accountTasks = tasks.filter((task) => task.accountId === selectedAccount?.id);
  const accountOpportunities = opportunities.filter(
    (opportunity) => opportunity.accountId === selectedAccount?.id,
  );
  const openTasks = tasks.filter((task) => task.status !== "Tamamlandi" && task.status !== "Iptal");
  const overdueTasks = openTasks.filter(
    (task) => task.dueDate && new Date(`${task.dueDate}T23:59:00`) < today,
  );
  const activeOpportunities = opportunities.filter(
    (opportunity) => opportunity.stage !== "Kazanildi" && opportunity.stage !== "Kaybedildi",
  );
  const accountPipelineValue = accountOpportunities
    .filter((opportunity) => opportunity.stage !== "Kazanildi" && opportunity.stage !== "Kaybedildi")
    .reduce((sum, opportunity) => sum + Number(opportunity.amount || 0), 0);
  const weightedValue = activeOpportunities.reduce(
    (sum, opportunity) =>
      sum + Number(opportunity.amount || 0) * (Number(opportunity.probability || 0) / 100),
    0,
  );

  function submitAccount(event) {
    event.preventDefault();
    onAddAccount(accountForm);
    setAccountForm(emptyCrmAccount);
    setShowAccountForm(false);
  }

  function submitContact(event) {
    event.preventDefault();
    onAddContact({ ...contactForm, accountId: selectedAccount.id });
    setContactForm({ name: "", title: "", phone: "", email: "", isPrimary: false });
  }

  function submitInteraction(event) {
    event.preventDefault();
    onAddInteraction({ ...interactionForm, accountId: selectedAccount.id });
    setInteractionForm({ type: "Arama", subject: "", note: "", contactId: "" });
  }

  function submitTask(event) {
    event.preventDefault();
    onAddTask({ ...taskForm, accountId: selectedAccount.id, status: "Acik" });
    setTaskForm({ title: "", priority: "Orta", assignedTo: "Ayse Demir", dueDate: "", note: "" });
  }

  function submitOpportunity(event) {
    event.preventDefault();
    onAddOpportunity({
      ...opportunityForm,
      accountId: selectedAccount.id,
      amount: Number(opportunityForm.amount || 0),
      probability: Number(opportunityForm.probability || 0),
    });
    setOpportunityForm({
      title: "",
      stage: "Yeni",
      amount: "",
      probability: 20,
      expectedCloseDate: "",
      owner: "Ayse Demir",
      productType: "Deneme sinavi paketi",
      note: "",
    });
  }

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-5 gap-3.5 max-[1200px]:grid-cols-3 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
        <MetricCard label="CRM kurumu" value={accounts.length} helper="Aday ve aktif kurumlar" compact />
        <MetricCard
          label="Aktif musteri"
          value={accounts.filter((account) => account.status === "Aktif").length}
          helper="Calisilan kurumlar"
          compact
        />
        <MetricCard label="Acik takip" value={openTasks.length} helper="Tamamlanmamis gorevler" compact />
        <MetricCard label="Geciken" value={overdueTasks.length} helper="Son tarihi gecen takipler" compact />
        <MetricCard
          label="Agirlikli satis"
          value={new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
            maximumFractionDigits: 0,
          }).format(weightedValue)}
          helper={`${activeOpportunities.length} aktif firsat`}
          compact
        />
      </div>

      <Panel className="bg-blue-50">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Eyebrow>CRM veri yonetimi</Eyebrow>
            <h2 className="text-2xl font-extrabold">Kurum iliskileri tek calisma alaninda</h2>
            <p className="mb-0 mt-2 text-sm text-muted">{message}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PlainChip tone={databaseState.status === "ready" ? "green" : "amber"}>
              {databaseState.status === "ready" ? "Supabase aktif" : "Yerel mod"}
            </PlainChip>
            <button
              type="button"
              onClick={onLoadCloud}
              disabled={databaseBusy}
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-extrabold disabled:opacity-50"
            >
              {databaseBusy ? "Yukleniyor" : "Buluttan oku"}
            </button>
            <button
              type="button"
              onClick={() => setShowAccountForm((current) => !current)}
              className="rounded-lg bg-accent px-3 py-2 text-sm font-extrabold text-white"
            >
              Yeni kurum
            </button>
          </div>
        </div>
      </Panel>

      {showAccountForm ? (
        <Panel>
          <form onSubmit={submitAccount} className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <Eyebrow>Create</Eyebrow>
                <h2 className="text-xl font-extrabold">Yeni CRM kurum kaydi</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAccountForm(false)}
                className="rounded-lg bg-paper px-3 py-2 text-sm font-extrabold"
              >
                Kapat
              </button>
            </div>
            <div className="grid grid-cols-4 gap-3 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
              <FormLabel label="Kurum adi">
                <input
                  className="input"
                  required
                  value={accountForm.name}
                  onChange={(event) => setAccountForm((current) => ({ ...current, name: event.target.value }))}
                />
              </FormLabel>
              <FormLabel label="Bagli kurum karti">
                <select
                  className="input"
                  value={accountForm.institutionId}
                  onChange={(event) =>
                    setAccountForm((current) => ({ ...current, institutionId: event.target.value }))
                  }
                >
                  <option value="">Baglantisiz aday</option>
                  {institutions.map((institution) => (
                    <option key={institution.id} value={institution.id}>{institution.name}</option>
                  ))}
                </select>
              </FormLabel>
              <FormLabel label="Segment">
                <input
                  className="input"
                  value={accountForm.segment}
                  onChange={(event) =>
                    setAccountForm((current) => ({ ...current, segment: event.target.value }))
                  }
                />
              </FormLabel>
              <FormLabel label="Durum">
                <select
                  className="input"
                  value={accountForm.status}
                  onChange={(event) => setAccountForm((current) => ({ ...current, status: event.target.value }))}
                >
                  <option>Aday</option>
                  <option>Aktif</option>
                  <option>Pasif</option>
                </select>
              </FormLabel>
              <FormLabel label="Sorumlu">
                <input
                  className="input"
                  value={accountForm.owner}
                  onChange={(event) => setAccountForm((current) => ({ ...current, owner: event.target.value }))}
                />
              </FormLabel>
              <FormLabel label="Sehir">
                <input
                  className="input"
                  value={accountForm.city}
                  onChange={(event) => setAccountForm((current) => ({ ...current, city: event.target.value }))}
                />
              </FormLabel>
              <FormLabel label="Telefon">
                <input
                  className="input"
                  value={accountForm.phone}
                  onChange={(event) => setAccountForm((current) => ({ ...current, phone: event.target.value }))}
                />
              </FormLabel>
              <FormLabel label="E-posta">
                <input
                  className="input"
                  type="email"
                  value={accountForm.email}
                  onChange={(event) => setAccountForm((current) => ({ ...current, email: event.target.value }))}
                />
              </FormLabel>
            </div>
            <button className="w-fit rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white">
              Kurum kaydini olustur
            </button>
          </form>
        </Panel>
      ) : null}

      <div className="grid grid-cols-[320px_minmax(0,1fr)] gap-5 max-[1040px]:grid-cols-1">
        <Panel>
          <div className="mb-4">
            <Eyebrow>Read</Eyebrow>
            <h2 className="text-xl font-extrabold">Kurum havuzu</h2>
          </div>
          <input
            className="input mb-3"
            type="search"
            placeholder="Kurum, sehir veya sorumlu ara"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="grid max-h-[720px] gap-2 overflow-y-auto pr-1">
            {filteredAccounts.map((account) => (
              <button
                key={account.id}
                type="button"
                onClick={() => onSelectAccount(account.id)}
                className={`rounded-lg border p-3 text-left transition ${
                  selectedAccount?.id === account.id
                    ? "border-accent bg-blue-50"
                    : "border-line bg-white hover:bg-paper"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <strong>{account.name}</strong>
                  <PlainChip tone={account.status === "Aktif" ? "green" : account.status === "Aday" ? "amber" : "neutral"}>
                    {account.status}
                  </PlainChip>
                </div>
                <span className="mt-1 block text-sm text-muted">{account.city || "Sehir yok"} · {account.owner}</span>
                <span className="mt-2 block text-xs font-bold text-accent-strong">
                  Sonraki aksiyon: {formatDate(account.nextActionDate)}
                </span>
              </button>
            ))}
            {filteredAccounts.length === 0 ? <EmptyState>Kurum bulunamadi.</EmptyState> : null}
          </div>
        </Panel>

        {selectedAccount ? (
          <div className="grid gap-5">
            <Panel>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  onSaveAccount(editForm);
                }}
                className="grid gap-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Eyebrow>Manage</Eyebrow>
                    <h2 className="text-2xl font-extrabold">{selectedAccount.name}</h2>
                    <p className="mb-0 mt-1 text-sm text-muted">
                      Kurum bilgisi, iliski durumu ve sonraki aksiyon tarihi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`${selectedAccount.name} CRM kaydi silinsin mi?`)) {
                        onDeleteAccount(selectedAccount.id);
                      }
                    }}
                    className="rounded-lg bg-red-50 px-3 py-2 text-sm font-extrabold text-red-700"
                  >
                    Kurumu sil
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
                  <FormLabel label="Kurum adi">
                    <input
                      className="input"
                      value={editForm.name}
                      onChange={(event) => setEditForm((current) => ({ ...current, name: event.target.value }))}
                    />
                  </FormLabel>
                  <FormLabel label="Durum">
                    <select
                      className="input"
                      value={editForm.status}
                      onChange={(event) => setEditForm((current) => ({ ...current, status: event.target.value }))}
                    >
                      <option>Aday</option>
                      <option>Aktif</option>
                      <option>Pasif</option>
                    </select>
                  </FormLabel>
                  <FormLabel label="Sorumlu">
                    <input
                      className="input"
                      value={editForm.owner}
                      onChange={(event) => setEditForm((current) => ({ ...current, owner: event.target.value }))}
                    />
                  </FormLabel>
                  <FormLabel label="Telefon">
                    <input
                      className="input"
                      value={editForm.phone}
                      onChange={(event) => setEditForm((current) => ({ ...current, phone: event.target.value }))}
                    />
                  </FormLabel>
                  <FormLabel label="E-posta">
                    <input
                      className="input"
                      type="email"
                      value={editForm.email}
                      onChange={(event) => setEditForm((current) => ({ ...current, email: event.target.value }))}
                    />
                  </FormLabel>
                  <FormLabel label="Sonraki aksiyon">
                    <input
                      className="input"
                      type="date"
                      value={editForm.nextActionDate}
                      onChange={(event) =>
                        setEditForm((current) => ({ ...current, nextActionDate: event.target.value }))
                      }
                    />
                  </FormLabel>
                </div>
                <FormLabel label="Notlar">
                  <textarea
                    className="input min-h-20"
                    value={editForm.notes}
                    onChange={(event) => setEditForm((current) => ({ ...current, notes: event.target.value }))}
                  />
                </FormLabel>
                <button className="w-fit rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white">
                  Degisiklikleri kaydet
                </button>
              </form>
            </Panel>

            <Panel>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Eyebrow>Faz 8 satis hatti</Eyebrow>
                  <h3 className="text-xl font-extrabold">Firsat ve teklif yonetimi</h3>
                  <p className="mb-0 mt-1 text-sm text-muted">
                    Toplam aktif hat{" "}
                    <strong className="text-ink">
                      {new Intl.NumberFormat("tr-TR", {
                        style: "currency",
                        currency: "TRY",
                        maximumFractionDigits: 0,
                      }).format(accountPipelineValue)}
                    </strong>
                  </p>
                </div>
                <PlainChip tone={accountOpportunities.length ? "green" : "neutral"}>
                  {accountOpportunities.length} firsat
                </PlainChip>
              </div>

              <div className="mb-5 grid grid-cols-3 gap-3 max-[1200px]:grid-cols-2 max-sm:grid-cols-1">
                {accountOpportunities.map((opportunity) => (
                  <article key={opportunity.id} className="rounded-lg border border-line bg-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <strong className="block">{opportunity.title}</strong>
                        <span className="mt-1 block text-xs text-muted">{opportunity.productType}</span>
                      </div>
                      <PlainChip
                        tone={
                          opportunity.stage === "Kazanildi"
                            ? "green"
                            : opportunity.stage === "Kaybedildi"
                              ? "red"
                              : opportunity.stage === "Teklif"
                                ? "amber"
                                : "neutral"
                        }
                      >
                        {opportunity.stage}
                      </PlainChip>
                    </div>
                    <strong className="mt-4 block text-2xl">
                      {new Intl.NumberFormat("tr-TR", {
                        style: "currency",
                        currency: "TRY",
                        maximumFractionDigits: 0,
                      }).format(opportunity.amount)}
                    </strong>
                    <span className="mt-1 block text-sm text-muted">
                      %{opportunity.probability} olasilik · {formatDate(opportunity.expectedCloseDate)}
                    </span>
                    <select
                      className="input mt-3"
                      value={opportunity.stage}
                      onChange={(event) => {
                        const stage = event.target.value;
                        const probabilities = {
                          Yeni: 20,
                          Gorusme: 45,
                          Teklif: 70,
                          Kazanildi: 100,
                          Kaybedildi: 0,
                        };
                        onChangeOpportunity(opportunity, {
                          stage,
                          probability: probabilities[stage],
                        });
                      }}
                      aria-label={`${opportunity.title} asamasi`}
                    >
                      <option>Yeni</option>
                      <option>Gorusme</option>
                      <option>Teklif</option>
                      <option>Kazanildi</option>
                      <option>Kaybedildi</option>
                    </select>
                    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
                      <span>{opportunity.owner}</span>
                      <button
                        type="button"
                        onClick={() => onDeleteOpportunity(opportunity.id)}
                        className="rounded-lg bg-red-50 px-2 py-1.5 font-extrabold text-red-700"
                      >
                        Sil
                      </button>
                    </div>
                  </article>
                ))}
                {accountOpportunities.length === 0 ? (
                  <EmptyState>Bu kurum icin henuz firsat acilmadi.</EmptyState>
                ) : null}
              </div>

              <form onSubmit={submitOpportunity} className="grid gap-3 rounded-lg bg-paper p-4">
                <div className="grid grid-cols-4 gap-3 max-[1200px]:grid-cols-2 max-sm:grid-cols-1">
                  <FormLabel label="Firsat adi">
                    <input
                      className="input"
                      required
                      value={opportunityForm.title}
                      onChange={(event) =>
                        setOpportunityForm((current) => ({ ...current, title: event.target.value }))
                      }
                      placeholder="Yeni donem anlasmasi"
                    />
                  </FormLabel>
                  <FormLabel label="Urun / operasyon">
                    <select
                      className="input"
                      value={opportunityForm.productType}
                      onChange={(event) =>
                        setOpportunityForm((current) => ({ ...current, productType: event.target.value }))
                      }
                    >
                      {allTemplates.map((template) => (
                        <option key={template}>{template}</option>
                      ))}
                    </select>
                  </FormLabel>
                  <FormLabel label="Tahmini tutar">
                    <input
                      className="input"
                      type="number"
                      min="0"
                      required
                      value={opportunityForm.amount}
                      onChange={(event) =>
                        setOpportunityForm((current) => ({ ...current, amount: event.target.value }))
                      }
                      placeholder="0"
                    />
                  </FormLabel>
                  <FormLabel label="Kapanis tarihi">
                    <input
                      className="input"
                      type="date"
                      value={opportunityForm.expectedCloseDate}
                      onChange={(event) =>
                        setOpportunityForm((current) => ({
                          ...current,
                          expectedCloseDate: event.target.value,
                        }))
                      }
                    />
                  </FormLabel>
                </div>
                <div className="grid grid-cols-[minmax(220px,0.6fr)_minmax(0,1.4fr)_auto] items-end gap-3 max-sm:grid-cols-1">
                  <FormLabel label="Sorumlu">
                    <input
                      className="input"
                      value={opportunityForm.owner}
                      onChange={(event) =>
                        setOpportunityForm((current) => ({ ...current, owner: event.target.value }))
                      }
                    />
                  </FormLabel>
                  <FormLabel label="Not">
                    <input
                      className="input"
                      value={opportunityForm.note}
                      onChange={(event) =>
                        setOpportunityForm((current) => ({ ...current, note: event.target.value }))
                      }
                      placeholder="Teklif veya gorusme notu"
                    />
                  </FormLabel>
                  <button className="min-h-11 rounded-lg bg-accent px-4 font-extrabold text-white">
                    Firsat ekle
                  </button>
                </div>
              </form>
            </Panel>

            <div className="grid grid-cols-2 gap-5 max-sm:grid-cols-1">
              <Panel>
                <div className="mb-4">
                  <Eyebrow>Kisiler</Eyebrow>
                  <h3 className="text-xl font-extrabold">Kurum yetkilileri</h3>
                </div>
                <div className="mb-4 grid gap-2">
                  {accountContacts.map((contact) => (
                    <article key={contact.id} className="rounded-lg border border-line p-3">
                      <div className="flex justify-between gap-3">
                        <div>
                          <strong>{contact.name}</strong>
                          <span className="block text-sm text-muted">{contact.title || "Yetkili"}</span>
                          <span className="mt-1 block text-xs text-muted">{contact.phone || contact.email}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteContact(contact.id)}
                          className="h-9 rounded-lg bg-paper px-2 text-xs font-extrabold text-red-700"
                        >
                          Sil
                        </button>
                      </div>
                    </article>
                  ))}
                  {accountContacts.length === 0 ? <EmptyState>Henuz kisi eklenmedi.</EmptyState> : null}
                </div>
                <form onSubmit={submitContact} className="grid gap-2">
                  <input
                    className="input"
                    required
                    placeholder="Ad soyad"
                    value={contactForm.name}
                    onChange={(event) => setContactForm((current) => ({ ...current, name: event.target.value }))}
                  />
                  <input
                    className="input"
                    placeholder="Gorev / unvan"
                    value={contactForm.title}
                    onChange={(event) => setContactForm((current) => ({ ...current, title: event.target.value }))}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className="input"
                      placeholder="Telefon"
                      value={contactForm.phone}
                      onChange={(event) => setContactForm((current) => ({ ...current, phone: event.target.value }))}
                    />
                    <input
                      className="input"
                      type="email"
                      placeholder="E-posta"
                      value={contactForm.email}
                      onChange={(event) => setContactForm((current) => ({ ...current, email: event.target.value }))}
                    />
                  </div>
                  <button className="rounded-lg bg-paper px-3 py-2 text-sm font-extrabold">Kisi ekle</button>
                </form>
              </Panel>

              <Panel>
                <div className="mb-4">
                  <Eyebrow>Takip gorevleri</Eyebrow>
                  <h3 className="text-xl font-extrabold">Aksiyon listesi</h3>
                </div>
                <div className="mb-4 grid gap-2">
                  {accountTasks.map((task) => (
                    <article key={task.id} className="rounded-lg border border-line p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <strong className={task.status === "Tamamlandi" ? "text-muted line-through" : ""}>
                            {task.title}
                          </strong>
                          <span className="mt-1 block text-xs text-muted">
                            {task.assignedTo} · {formatDate(task.dueDate)}
                          </span>
                        </div>
                        <PlainChip tone={task.priority === "Yuksek" ? "red" : "neutral"}>{task.priority}</PlainChip>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeTask(task, {
                              status: task.status === "Tamamlandi" ? "Acik" : "Tamamlandi",
                            })
                          }
                          className="rounded-lg bg-emerald-50 px-2 py-1.5 text-xs font-extrabold text-emerald-700"
                        >
                          {task.status === "Tamamlandi" ? "Tekrar ac" : "Tamamla"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          className="rounded-lg bg-paper px-2 py-1.5 text-xs font-extrabold text-red-700"
                        >
                          Sil
                        </button>
                      </div>
                    </article>
                  ))}
                  {accountTasks.length === 0 ? <EmptyState>Acik takip gorevi yok.</EmptyState> : null}
                </div>
                <form onSubmit={submitTask} className="grid gap-2">
                  <input
                    className="input"
                    required
                    placeholder="Yeni takip gorevi"
                    value={taskForm.title}
                    onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      className="input"
                      value={taskForm.priority}
                      onChange={(event) => setTaskForm((current) => ({ ...current, priority: event.target.value }))}
                    >
                      <option>Dusuk</option>
                      <option>Orta</option>
                      <option>Yuksek</option>
                    </select>
                    <input
                      className="input"
                      type="date"
                      value={taskForm.dueDate}
                      onChange={(event) => setTaskForm((current) => ({ ...current, dueDate: event.target.value }))}
                    />
                  </div>
                  <input
                    className="input"
                    placeholder="Sorumlu"
                    value={taskForm.assignedTo}
                    onChange={(event) =>
                      setTaskForm((current) => ({ ...current, assignedTo: event.target.value }))
                    }
                  />
                  <button className="rounded-lg bg-paper px-3 py-2 text-sm font-extrabold">Gorev ekle</button>
                </form>
              </Panel>
            </div>

            <Panel>
              <div className="grid grid-cols-[minmax(280px,0.75fr)_minmax(0,1.25fr)] gap-5 max-sm:grid-cols-1">
                <form onSubmit={submitInteraction} className="grid content-start gap-3">
                  <div>
                    <Eyebrow>Gorusme ekle</Eyebrow>
                    <h3 className="text-xl font-extrabold">Yeni iletisim kaydi</h3>
                  </div>
                  <select
                    className="input"
                    value={interactionForm.type}
                    onChange={(event) =>
                      setInteractionForm((current) => ({ ...current, type: event.target.value }))
                    }
                  >
                    <option>Arama</option>
                    <option>E-posta</option>
                    <option>Toplanti</option>
                    <option>Ziyaret</option>
                    <option>Not</option>
                  </select>
                  <select
                    className="input"
                    value={interactionForm.contactId}
                    onChange={(event) =>
                      setInteractionForm((current) => ({ ...current, contactId: event.target.value }))
                    }
                  >
                    <option value="">Genel kurum gorusmesi</option>
                    {accountContacts.map((contact) => (
                      <option key={contact.id} value={contact.id}>{contact.name}</option>
                    ))}
                  </select>
                  <input
                    className="input"
                    required
                    placeholder="Konu"
                    value={interactionForm.subject}
                    onChange={(event) =>
                      setInteractionForm((current) => ({ ...current, subject: event.target.value }))
                    }
                  />
                  <textarea
                    className="input min-h-24"
                    placeholder="Gorusme notu"
                    value={interactionForm.note}
                    onChange={(event) =>
                      setInteractionForm((current) => ({ ...current, note: event.target.value }))
                    }
                  />
                  <button className="rounded-lg bg-accent px-3 py-2 text-sm font-extrabold text-white">
                    Gorusmeyi kaydet
                  </button>
                </form>
                <div>
                  <div className="mb-4">
                    <Eyebrow>Gecmis</Eyebrow>
                    <h3 className="text-xl font-extrabold">Iletisim zaman cizelgesi</h3>
                  </div>
                  <div className="grid gap-3">
                    {accountInteractions.map((interaction) => (
                      <article key={interaction.id} className="border-l-2 border-accent pl-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <PlainChip>{interaction.type}</PlainChip>
                          <span className="text-xs text-muted">
                            {new Intl.DateTimeFormat("tr-TR", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            }).format(new Date(interaction.interactionAt))}
                          </span>
                        </div>
                        <strong className="mt-2 block">{interaction.subject}</strong>
                        <p className="mb-0 mt-1 text-sm text-muted">{interaction.note || "Not girilmedi."}</p>
                        <span className="mt-1 block text-xs font-bold text-muted">{interaction.actorName}</span>
                      </article>
                    ))}
                    {accountInteractions.length === 0 ? <EmptyState>Gorusme gecmisi bos.</EmptyState> : null}
                  </div>
                </div>
              </div>
            </Panel>
          </div>
        ) : (
          <Panel>
            <EmptyState>Detaylari yonetmek icin bir kurum secin veya yeni kurum olusturun.</EmptyState>
          </Panel>
        )}
      </div>
    </div>
  );
}

function AccountsView({
  users,
  institutions,
  currentUser,
  newInstitutionForm,
  setNewInstitutionForm,
  newUserForm,
  setNewUserForm,
  onAddInstitution,
  onAddUser,
}) {
  const stationeryOwners = users.filter((user) => user.role === "admin");
  const stationeryStaff = users.filter((user) => user.role === "trial_staff" || user.role === "order_staff");
  const institutionUsers = users.filter((user) => user.role === "institution");

  return (
    <div className="grid gap-5">
      <Panel className="bg-blue-50">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 max-sm:grid-cols-1">
          <div>
            <Eyebrow>Faz 1-2 kurulum akisi</Eyebrow>
            <h2 className="text-2xl font-extrabold">Kurum ve kirtasiye hesaplarini ayni yerden yonet</h2>
            <p className="mb-0 mt-2 max-w-3xl text-sm text-muted">
              Local calisma icin kurum kartini ac, kuruma giris hesabi ver, sonra Ayse Demir altinda deneme veya
              siparis takip elemani olustur.
            </p>
          </div>
          <div className="grid min-w-64 gap-2 text-sm font-extrabold">
            <span className="rounded-lg bg-white px-3 py-2">1. Kurum karti</span>
            <span className="rounded-lg bg-white px-3 py-2">2. Kurum hesabi</span>
            <span className="rounded-lg bg-white px-3 py-2">3. Kirtasiye elemani</span>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] gap-5 max-[1040px]:grid-cols-1">
        <Panel>
          <div className="mb-4">
            <Eyebrow>Kurum ekle</Eyebrow>
            <h2 className="text-2xl font-extrabold">Yeni kurum karti</h2>
            <p className="mb-0 mt-2 text-sm text-muted">
              Kurum karti operasyon, teslimat ve kurum kullanicisi baglantisinin ana kaydi olur.
            </p>
          </div>
          <form onSubmit={onAddInstitution} className="grid gap-3.5">
            <FormLabel label="Kurum adi">
              <input
                value={newInstitutionForm.name}
                onChange={(event) => setNewInstitutionForm((current) => ({ ...current, name: event.target.value }))}
                className="input"
                placeholder="Ornek Koleji"
                required
              />
            </FormLabel>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <FormLabel label="Bolge">
                <input
                  value={newInstitutionForm.city}
                  onChange={(event) => setNewInstitutionForm((current) => ({ ...current, city: event.target.value }))}
                  className="input"
                  placeholder="Kadikoy"
                />
              </FormLabel>
              <FormLabel label="Kapasite">
                <input
                  value={newInstitutionForm.capacity}
                  onChange={(event) =>
                    setNewInstitutionForm((current) => ({ ...current, capacity: event.target.value }))
                  }
                  className="input"
                  type="number"
                  min="0"
                />
              </FormLabel>
            </div>
            <FormLabel label="Yetkili">
              <input
                value={newInstitutionForm.contact}
                onChange={(event) => setNewInstitutionForm((current) => ({ ...current, contact: event.target.value }))}
                className="input"
                placeholder="Kurum yetkilisi"
              />
            </FormLabel>
            <FormLabel label="Ekip">
              <input
                value={newInstitutionForm.team}
                onChange={(event) => setNewInstitutionForm((current) => ({ ...current, team: event.target.value }))}
                className="input"
                placeholder="Anadolu ekibi"
              />
            </FormLabel>
            <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white hover:bg-accent-strong">
              Kurum ekle
            </button>
          </form>
        </Panel>

        <Panel>
          <div className="mb-4">
            <Eyebrow>Kullanici ekle</Eyebrow>
            <h2 className="text-2xl font-extrabold">Kirtasiye / kurum hesabi</h2>
            <p className="mb-0 mt-2 text-sm text-muted">
              Kirtasiye elemanlari Ayse Demir altinda rol bazli is havuzuna dusurulur.
            </p>
          </div>
          <form onSubmit={onAddUser} className="grid gap-3.5">
            <FormLabel label="Hesap tipi">
              <select
                value={newUserForm.accountType}
                onChange={(event) =>
                  setNewUserForm((current) => ({ ...current, accountType: event.target.value }))
                }
                className="input"
              >
                <option value="stationery_owner">Kirtasiye hesabi</option>
                <option value="stationery_staff">Kirtasiye elemani</option>
                <option value="institution_user">Kurum hesabi</option>
              </select>
            </FormLabel>
            <FormLabel label="Ad soyad">
              <input
                value={newUserForm.name}
                onChange={(event) => setNewUserForm((current) => ({ ...current, name: event.target.value }))}
                className="input"
                placeholder="Kullanici adi"
                required
              />
            </FormLabel>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <FormLabel label="E-posta">
                <input
                  value={newUserForm.email}
                  onChange={(event) => setNewUserForm((current) => ({ ...current, email: event.target.value }))}
                  className="input"
                  type="email"
                  placeholder="kullanici@local"
                  required
                />
              </FormLabel>
              <FormLabel label="Sifre">
                <input
                  value={newUserForm.password}
                  onChange={(event) => setNewUserForm((current) => ({ ...current, password: event.target.value }))}
                  className="input"
                  placeholder="local sifre"
                  required
                />
              </FormLabel>
            </div>

            {newUserForm.accountType === "stationery_staff" ? (
              <>
                <FormLabel label="Eleman tipi">
                  <select
                    value={newUserForm.staffRole}
                    onChange={(event) =>
                      setNewUserForm((current) => ({ ...current, staffRole: event.target.value }))
                    }
                    className="input"
                  >
                    <option value="trial_staff">Deneme takip elemani</option>
                    <option value="order_staff">Siparis takip elemani</option>
                  </select>
                </FormLabel>
                <FormLabel label="Ust kullanici">
                  <select
                    value={newUserForm.parentId || currentUser.id}
                    onChange={(event) =>
                      setNewUserForm((current) => ({ ...current, parentId: event.target.value }))
                    }
                    className="input"
                  >
                    {stationeryOwners.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </FormLabel>
              </>
            ) : null}

            {newUserForm.accountType === "institution_user" ? (
              <FormLabel label="Bagli kurum">
                <select
                  value={newUserForm.institutionId}
                  onChange={(event) =>
                    setNewUserForm((current) => ({ ...current, institutionId: event.target.value }))
                  }
                  className="input"
                >
                  {institutions.map((institution) => (
                    <option key={institution.id} value={institution.id}>
                      {institution.name}
                    </option>
                  ))}
                </select>
              </FormLabel>
            ) : null}

            <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white hover:bg-accent-strong">
              Kullanici ekle
            </button>
          </form>
        </Panel>
      </div>

      <div className="grid grid-cols-3 gap-5 max-[1180px]:grid-cols-1">
        <AccountList title="Kirtasiye hesaplari" users={stationeryOwners} />
        <AccountList title="Kirtasiye elemanlari" users={stationeryStaff} />
        <AccountList title="Kurum hesaplari" users={institutionUsers} />
      </div>

      <InstitutionsView />
    </div>
  );
}

function AccountList({ title, users }) {
  return (
    <Panel>
      <div className="mb-4">
        <Eyebrow>Local hesaplar</Eyebrow>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <PlainChip>{users.length} hesap</PlainChip>
        </div>
      </div>
      <div className="grid gap-3">
        {users.map((user) => (
          <article key={user.id} className="rounded-lg border border-line bg-white p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <strong className="block">{user.name}</strong>
                <span className="block text-sm text-muted">{user.email}</span>
              </div>
              <PlainChip tone={user.local ? "green" : "neutral"}>{roleLabel(user)}</PlainChip>
            </div>
            {user.parentId ? <p className="mb-0 mt-2 text-xs text-muted">Ust: {runtimeUsers.find((item) => item.id === user.parentId)?.name || "Ayse Demir"}</p> : null}
            {user.institutionId ? <p className="mb-0 mt-2 text-xs text-muted">Kurum: {institutionById(user.institutionId).name}</p> : null}
          </article>
        ))}
      </div>
    </Panel>
  );
}

function InstitutionsView() {
  return (
    <Panel>
      <div className="mb-4">
        <Eyebrow>Kurum kartlari</Eyebrow>
        <h2 className="text-2xl font-extrabold">Kurum listesi</h2>
      </div>
      <div className="grid grid-cols-3 gap-3.5 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
        {runtimeInstitutions.map((institution) => (
          <article key={institution.id} className="rounded-lg border border-line bg-white p-4">
            <h3 className="mb-2 text-lg font-extrabold">{institution.name}</h3>
            <PlainChip>{institution.team}</PlainChip>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <dt className="text-muted">Bolge</dt>
              <dd className="m-0 font-bold">{institution.city}</dd>
              <dt className="text-muted">Irtibat</dt>
              <dd className="m-0 font-bold">{institution.contact}</dd>
              <dt className="text-muted">Kapasite</dt>
              <dd className="m-0 font-bold">{institution.capacity}</dd>
              <dt className="text-muted">Acik is</dt>
              <dd className="m-0 font-bold">{institution.open}</dd>
            </dl>
          </article>
        ))}
      </div>
    </Panel>
  );
}

function ShippingTrackingView({
  institutions,
  bookOrders,
  providers,
  shipments,
  shipmentEvents,
  onAddShipment,
  onChangeStatus,
  onSyncShipment,
}) {
  const [filter, setFilter] = useState("Aktif");
  const [selectedShipmentId, setSelectedShipmentId] = useState(shipments[0]?.id || "");
  const [shipmentForm, setShipmentForm] = useState({
    bookOrderId: bookOrders[0]?.id || "",
    providerId: providers[0]?.id || "manual",
    trackingNumber: "",
    recipientName: "",
    recipientCity: "",
    estimatedDeliveryAt: "",
  });
  const [eventForm, setEventForm] = useState({
    status: "Transfer merkezinde",
    description: "",
    location: "",
  });
  const [providerStates, setProviderStates] = useState([]);
  const [syncMessage, setSyncMessage] = useState("");
  const [syncBusy, setSyncBusy] = useState(false);

  useEffect(() => {
    let active = true;
    loadShippingProviderStates().then((result) => {
      if (active && result.status === "ready") setProviderStates(result.data);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeStatuses = new Set([
    "Kayit olusturuldu",
    "Kargoya verildi",
    "Transfer merkezinde",
    "Dagitimda",
    "Teslim edilemedi",
    "Iade surecinde",
  ]);
  const filteredShipments = shipments.filter((shipment) => {
    if (filter === "Aktif") return activeStatuses.has(shipment.status);
    if (filter === "Sorunlu") return ["Teslim edilemedi", "Iade surecinde", "Iade edildi"].includes(shipment.status);
    if (filter === "Tamamlanan") return shipment.status === "Teslim edildi";
    return true;
  });
  const selectedShipment =
    shipments.find((shipment) => shipment.id === selectedShipmentId) || filteredShipments[0] || shipments[0];
  const selectedEvents = shipmentEvents
    .filter((event) => event.shipmentId === selectedShipment?.id)
    .sort((a, b) => new Date(b.eventAt) - new Date(a.eventAt));
  const deliveredCount = shipments.filter((shipment) => shipment.status === "Teslim edildi").length;
  const problemCount = shipments.filter((shipment) =>
    ["Teslim edilemedi", "Iade surecinde", "Iade edildi"].includes(shipment.status),
  ).length;

  function providerName(providerId) {
    return providers.find((provider) => provider.id === providerId)?.name || providerId;
  }

  function providerReady(providerId) {
    if (providerId === "manual") return false;
    return Boolean(providerStates.find((provider) => provider.id === providerId)?.configured);
  }

  function orderLabel(bookOrderId) {
    const order = bookOrders.find((item) => item.id === bookOrderId);
    if (!order) return "Siparis bulunamadi";
    return `${order.orderNo} - ${order.title}`;
  }

  function institutionName(institutionId) {
    return institutions.find((institution) => institution.id === institutionId)?.name || "Kurum";
  }

  return (
    <div className="grid gap-5">
      <Panel className="bg-blue-50">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 max-sm:grid-cols-1">
          <div>
            <Eyebrow>Faz 10 kargo takibi</Eyebrow>
            <h2 className="text-2xl font-extrabold">Siparis gonderi masasi</h2>
            <p className="mb-0 mt-2 max-w-3xl text-sm text-muted">
              Kitap siparislerini kargo firmasi ve takip numarasi ile eslestirin; hareketleri ve sorunlu
              gonderileri tek ekrandan yonetin.
            </p>
          </div>
          <PlainChip tone="amber">API baglantilari bekliyor</PlainChip>
        </div>
      </Panel>

      <div className="grid grid-cols-4 gap-3 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
        <MetricCard label="Toplam gonderi" value={shipments.length} helper="Kayitli kargo" compact />
        <MetricCard
          label="Aktif takip"
          value={shipments.filter((shipment) => activeStatuses.has(shipment.status)).length}
          helper="Hareket bekleyen"
          compact
        />
        <MetricCard label="Teslim edildi" value={deliveredCount} helper="Tamamlanan gonderi" compact />
        <MetricCard label="Sorunlu" value={problemCount} helper="Mudahale gerekiyor" compact />
      </div>

      <div className="grid grid-cols-[minmax(340px,0.8fr)_minmax(0,1.2fr)] gap-5 max-[1040px]:grid-cols-1">
        <Panel>
          <div className="mb-4">
            <Eyebrow>Yeni gonderi</Eyebrow>
            <h3 className="text-xl font-extrabold">Takip numarasi bagla</h3>
          </div>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const order = bookOrders.find((item) => item.id === shipmentForm.bookOrderId);
              if (!order) return;
              onAddShipment({
                ...shipmentForm,
                institutionId: order.institutionId,
                recipientName: shipmentForm.recipientName || institutionName(order.institutionId),
              });
              setShipmentForm((current) => ({ ...current, trackingNumber: "", estimatedDeliveryAt: "" }));
            }}
          >
            <FormLabel label="Kitap siparisi">
              <select
                className="input"
                required
                value={shipmentForm.bookOrderId}
                onChange={(event) => {
                  const order = bookOrders.find((item) => item.id === event.target.value);
                  setShipmentForm((current) => ({
                    ...current,
                    bookOrderId: event.target.value,
                    recipientName: order ? institutionName(order.institutionId) : "",
                  }));
                }}
              >
                {bookOrders.map((order) => (
                  <option key={order.id} value={order.id}>{orderLabel(order.id)}</option>
                ))}
              </select>
            </FormLabel>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <FormLabel label="Kargo firmasi">
                <select
                  className="input"
                  value={shipmentForm.providerId}
                  onChange={(event) =>
                    setShipmentForm((current) => ({ ...current, providerId: event.target.value }))
                  }
                >
                  {providers.map((provider) => (
                    <option key={provider.id} value={provider.id}>{provider.name}</option>
                  ))}
                </select>
              </FormLabel>
              <FormLabel label="Takip numarasi">
                <input
                  className="input"
                  required
                  value={shipmentForm.trackingNumber}
                  onChange={(event) =>
                    setShipmentForm((current) => ({ ...current, trackingNumber: event.target.value }))
                  }
                  placeholder="Kargo takip numarasi"
                />
              </FormLabel>
              <FormLabel label="Alici">
                <input
                  className="input"
                  value={shipmentForm.recipientName}
                  onChange={(event) =>
                    setShipmentForm((current) => ({ ...current, recipientName: event.target.value }))
                  }
                />
              </FormLabel>
              <FormLabel label="Alici sehir">
                <input
                  className="input"
                  value={shipmentForm.recipientCity}
                  onChange={(event) =>
                    setShipmentForm((current) => ({ ...current, recipientCity: event.target.value }))
                  }
                />
              </FormLabel>
            </div>
            <FormLabel label="Tahmini teslimat">
              <input
                className="input"
                type="datetime-local"
                value={shipmentForm.estimatedDeliveryAt}
                onChange={(event) =>
                  setShipmentForm((current) => ({ ...current, estimatedDeliveryAt: event.target.value }))
                }
              />
            </FormLabel>
            <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white">
              Gonderi takibini baslat
            </button>
          </form>
        </Panel>

        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Eyebrow>Takip kuyrugu</Eyebrow>
              <h3 className="text-xl font-extrabold">Gonderiler</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {["Aktif", "Sorunlu", "Tamamlanan", "Tumu"].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`rounded-lg px-3 py-2 text-sm font-extrabold ${
                    filter === item ? "bg-accent text-white" : "bg-paper text-ink"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3">
            {filteredShipments.map((shipment) => (
              <button
                type="button"
                key={shipment.id}
                onClick={() => setSelectedShipmentId(shipment.id)}
                className={`w-full rounded-lg border p-4 text-left ${
                  selectedShipment?.id === shipment.id ? "border-accent bg-blue-50" : "border-line bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <strong className="block">{orderLabel(shipment.bookOrderId)}</strong>
                    <span className="mt-1 block text-sm text-muted">
                      {providerName(shipment.providerId)} - {shipment.trackingNumber}
                    </span>
                  </div>
                  <PlainChip
                    tone={
                      shipment.status === "Teslim edildi"
                        ? "green"
                        : ["Teslim edilemedi", "Iade surecinde", "Iade edildi"].includes(shipment.status)
                          ? "amber"
                          : undefined
                    }
                  >
                    {shipment.status}
                  </PlainChip>
                </div>
                <span className="mt-3 block text-sm text-muted">
                  {shipment.lastEventDescription || "Henuz hareket bilgisi yok."}
                </span>
              </button>
            ))}
            {filteredShipments.length === 0 ? <EmptyState>Bu filtrede gonderi yok.</EmptyState> : null}
          </div>
        </Panel>
      </div>

      {selectedShipment ? (
        <Panel>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(320px,0.75fr)] gap-5 max-[1040px]:grid-cols-1">
            <div>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Eyebrow>Gonderi detayi</Eyebrow>
                  <h3 className="text-xl font-extrabold">{selectedShipment.trackingNumber}</h3>
                  <p className="mb-0 mt-1 text-sm text-muted">
                    {providerName(selectedShipment.providerId)} - {institutionName(selectedShipment.institutionId)}
                  </p>
                </div>
                <PlainChip>{selectedShipment.status}</PlainChip>
              </div>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={syncBusy || selectedShipment.providerId === "manual"}
                  onClick={async () => {
                    setSyncBusy(true);
                    setSyncMessage("");
                    const result = await onSyncShipment(selectedShipment);
                    setSyncMessage(result.message || "Kargo senkronizasyonu tamamlandi.");
                    setSyncBusy(false);
                  }}
                  className="rounded-lg bg-accent px-3 py-2 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {syncBusy ? "Yenileniyor..." : "API'den yenile"}
                </button>
                <PlainChip tone={providerReady(selectedShipment.providerId) ? "green" : "amber"}>
                  {selectedShipment.providerId === "manual"
                    ? "Manuel takip"
                    : providerReady(selectedShipment.providerId)
                      ? "API hazir"
                      : "API bilgisi gerekli"}
                </PlainChip>
                {syncMessage ? <span className="text-sm text-muted">{syncMessage}</span> : null}
              </div>
              <div className="grid gap-3">
                {selectedEvents.map((event) => (
                  <article key={event.id} className="rounded-lg border border-line bg-paper p-3">
                    <div className="flex flex-wrap justify-between gap-2">
                      <strong>{event.status}</strong>
                      <span className="text-sm text-muted">{formatDate(event.eventAt)}</span>
                    </div>
                    <p className="mb-0 mt-1 text-sm">{event.description}</p>
                    {event.location ? <span className="mt-1 block text-xs text-muted">{event.location}</span> : null}
                  </article>
                ))}
                {selectedEvents.length === 0 ? <EmptyState>Henuz kargo hareketi yok.</EmptyState> : null}
              </div>
            </div>

            <form
              className="grid content-start gap-3 rounded-lg border border-line bg-paper p-4"
              onSubmit={(event) => {
                event.preventDefault();
                onChangeStatus(
                  selectedShipment,
                  eventForm.status,
                  eventForm.description,
                  eventForm.location,
                );
                setEventForm((current) => ({ ...current, description: "", location: "" }));
              }}
            >
              <div>
                <Eyebrow>Manuel hareket</Eyebrow>
                <h3 className="text-lg font-extrabold">Durum guncelle</h3>
              </div>
              <FormLabel label="Yeni durum">
                <select
                  className="input"
                  value={eventForm.status}
                  onChange={(event) => setEventForm((current) => ({ ...current, status: event.target.value }))}
                >
                  {shippingStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </FormLabel>
              <FormLabel label="Hareket aciklamasi">
                <textarea
                  className="input min-h-24"
                  required
                  value={eventForm.description}
                  onChange={(event) =>
                    setEventForm((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder="Gonderi dagitim subesine ulasti."
                />
              </FormLabel>
              <FormLabel label="Konum">
                <input
                  className="input"
                  value={eventForm.location}
                  onChange={(event) => setEventForm((current) => ({ ...current, location: event.target.value }))}
                />
              </FormLabel>
              <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white">
                Hareketi kaydet
              </button>
              <p className="mb-0 text-xs text-muted">
                Firma API bilgileri eklendiginde bu hareketler otomatik senkronize edilecek.
              </p>
            </form>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}

function InstitutionPagesView({
  institutions,
  operations,
  trialSchedules,
  bookOrders,
  onAddTrialSchedule,
  onAddBookOrder,
  onCreateBookOperation,
  onChangeBookStatus,
  onDetail,
}) {
  const [trialForm, setTrialForm] = useState({
    institutionId: institutions[0]?.id || "",
    title: "",
    grade: "8. sinif",
    examDate: "",
    preparationDeadline: "",
    quantity: institutions[0]?.capacity || 0,
    notes: "",
  });
  const [bookForm, setBookForm] = useState({
    institutionId: institutions[0]?.id || "",
    title: "",
    publisher: "",
    quantity: institutions[0]?.capacity || 0,
    deadline: "",
    notes: "",
  });
  const [actionModal, setActionModal] = useState("");

  return (
    <div className="grid gap-5">
      <Panel className="bg-blue-50">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 max-sm:grid-cols-1">
          <div>
            <Eyebrow>Kurum sayfalari</Eyebrow>
            <h2 className="text-2xl font-extrabold">Kurum bazli deneme ve kitap operasyonlari</h2>
            <p className="mb-0 mt-2 max-w-3xl text-sm text-muted">
              Her kurum sayfasinda deneme takvimi, aktif operasyonlar ve kitap teslimati aksiyonu birlikte durur.
            </p>
          </div>
          <PlainChip>{institutions.length} kurum</PlainChip>
        </div>
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Eyebrow>Yeni kayit</Eyebrow>
            <h2 className="text-xl font-extrabold">Kurum islemleri</h2>
            <p className="mb-0 mt-1 text-sm text-muted">
              Deneme takvimi veya kitap talebi olusturmak icin ilgili islemi secin.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            <button
              type="button"
              onClick={() => setActionModal("trial")}
              className="flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white max-sm:flex-1"
            >
              <NavIcon name="plus" />
              Deneme takvimi olustur
            </button>
            <button
              type="button"
              onClick={() => setActionModal("book")}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 font-extrabold text-accent-strong max-sm:flex-1"
            >
              <NavIcon name="plus" />
              Kitap talebi olustur
            </button>
          </div>
        </div>
      </Panel>

      {actionModal === "trial" ? (
        <ActionDialog
          eyebrow="Faz 9 deneme planlama"
          title="Kurum deneme takvimi olustur"
          description="Kaydedilen takvim satiri icin deneme operasyonu otomatik acilir."
          onClose={() => setActionModal("")}
        >
          <form
            className="grid gap-3"
            onSubmit={async (event) => {
              event.preventDefault();
              await onAddTrialSchedule(trialForm);
              setTrialForm((current) => ({ ...current, title: "", examDate: "", preparationDeadline: "", notes: "" }));
              setActionModal("");
            }}
          >
            <FormLabel label="Kurum">
              <select
                className="input"
                value={trialForm.institutionId}
                onChange={(event) => {
                  const institution = institutions.find((item) => item.id === event.target.value);
                  setTrialForm((current) => ({
                    ...current,
                    institutionId: event.target.value,
                    quantity: institution?.capacity || 0,
                  }));
                }}
              >
                {institutions.map((institution) => (
                  <option key={institution.id} value={institution.id}>{institution.name}</option>
                ))}
              </select>
            </FormLabel>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <FormLabel label="Deneme adi">
                <input
                  className="input"
                  required
                  value={trialForm.title}
                  onChange={(event) => setTrialForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="LGS genel prova"
                />
              </FormLabel>
              <FormLabel label="Sinif">
                <input
                  className="input"
                  value={trialForm.grade}
                  onChange={(event) => setTrialForm((current) => ({ ...current, grade: event.target.value }))}
                />
              </FormLabel>
              <FormLabel label="Deneme tarihi">
                <input
                  className="input"
                  type="date"
                  required
                  value={trialForm.examDate}
                  onChange={(event) => setTrialForm((current) => ({ ...current, examDate: event.target.value }))}
                />
              </FormLabel>
              <FormLabel label="Hazirlik son tarihi">
                <input
                  className="input"
                  type="date"
                  required
                  value={trialForm.preparationDeadline}
                  onChange={(event) =>
                    setTrialForm((current) => ({ ...current, preparationDeadline: event.target.value }))
                  }
                />
              </FormLabel>
            </div>
            <FormLabel label="Adet">
              <input
                className="input"
                type="number"
                min="0"
                required
                value={trialForm.quantity}
                onChange={(event) => setTrialForm((current) => ({ ...current, quantity: event.target.value }))}
              />
            </FormLabel>
            <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white">
              Takvime ekle ve operasyon ac
            </button>
          </form>
        </ActionDialog>
      ) : null}

      {actionModal === "book" ? (
        <ActionDialog
          eyebrow="Bagimsiz kitap siparisi"
          title="Kurum kitap talebi olustur"
          description="Kitap talebi deneme takviminden bagimsiz izlenir; hazir olunca operasyona donusturulur."
          onClose={() => setActionModal("")}
        >
          <form
            className="grid gap-3"
            onSubmit={async (event) => {
              event.preventDefault();
              await onAddBookOrder(bookForm);
              setBookForm((current) => ({ ...current, title: "", publisher: "", deadline: "", notes: "" }));
              setActionModal("");
            }}
          >
            <FormLabel label="Kurum">
              <select
                className="input"
                value={bookForm.institutionId}
                onChange={(event) => {
                  const institution = institutions.find((item) => item.id === event.target.value);
                  setBookForm((current) => ({
                    ...current,
                    institutionId: event.target.value,
                    quantity: institution?.capacity || 0,
                  }));
                }}
              >
                {institutions.map((institution) => (
                  <option key={institution.id} value={institution.id}>{institution.name}</option>
                ))}
              </select>
            </FormLabel>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <FormLabel label="Kitap / set adi">
                <input
                  className="input"
                  required
                  value={bookForm.title}
                  onChange={(event) => setBookForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="8. sinif kaynak kitap seti"
                />
              </FormLabel>
              <FormLabel label="Yayinevi">
                <input
                  className="input"
                  value={bookForm.publisher}
                  onChange={(event) => setBookForm((current) => ({ ...current, publisher: event.target.value }))}
                />
              </FormLabel>
              <FormLabel label="Adet">
                <input
                  className="input"
                  type="number"
                  min="0"
                  required
                  value={bookForm.quantity}
                  onChange={(event) => setBookForm((current) => ({ ...current, quantity: event.target.value }))}
                />
              </FormLabel>
              <FormLabel label="Teslim hedefi">
                <input
                  className="input"
                  type="date"
                  value={bookForm.deadline}
                  onChange={(event) => setBookForm((current) => ({ ...current, deadline: event.target.value }))}
                />
              </FormLabel>
            </div>
            <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white">
              Kitap talebi olustur
            </button>
          </form>
        </ActionDialog>
      ) : null}

      <div className="grid gap-5">
        {institutions.map((institution) => {
          const institutionOperations = operations.filter((operation) => operation.institutionId === institution.id);
          const activeOperations = institutionOperations.filter((operation) => operation.status !== "Kapanis tamamlandi");
          const trialOperations = institutionOperations.filter((operation) => operation.template === "Deneme sinavi paketi");
          const bookOperations = institutionOperations.filter((operation) => operation.template === "Toplu kitap teslimati");
          const institutionTrials = trialSchedules.filter((item) => item.institutionId === institution.id);
          const institutionBookOrders = bookOrders.filter((item) => item.institutionId === institution.id);

          return (
            <Panel key={institution.id}>
              <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] gap-4 max-sm:grid-cols-1">
                <div>
                  <Eyebrow>Kurum sayfasi</Eyebrow>
                  <h2 className="text-2xl font-extrabold">{institution.name}</h2>
                  <p className="mb-0 mt-2 text-sm text-muted">
                    {institution.city} - {institution.team} - {institution.contact}
                  </p>
                </div>
                <PlainChip tone="green">{institutionTrials.length} takvim / {institutionBookOrders.length} siparis</PlainChip>
              </div>

              <div className="mb-4 grid grid-cols-4 gap-3 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
                <MetricCard label="Kapasite" value={institution.capacity} helper="Otomatik adet onerisi" compact />
                <MetricCard label="Aktif is" value={activeOperations.length} helper="Kapanmamis operasyon" compact />
                <MetricCard label="Deneme" value={trialOperations.length} helper="Deneme operasyonu" compact />
                <MetricCard label="Kitap" value={bookOperations.length} helper="Kitap teslimati" compact />
              </div>

              <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] gap-4 max-[1040px]:grid-cols-1">
                <div className="rounded-lg border border-line bg-white p-4">
                  <div className="mb-3">
                    <Eyebrow>Deneme takvimi</Eyebrow>
                    <h3 className="text-xl font-extrabold">Takvimden operasyon hazirla</h3>
                  </div>
                  <div className="grid gap-3">
                    {institutionTrials.map((item) => {
                      const relatedOperation = operations.find((operation) => operation.id === item.operationId);
                      return (
                        <article key={item.id} className="rounded-lg border border-line bg-paper p-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <strong className="block">{item.title}</strong>
                              <span className="mt-1 block text-sm text-muted">
                                {formatDate(item.examDate)} - {item.grade} - Son hazirlik {formatDate(item.preparationDeadline)}
                              </span>
                            </div>
                            <PlainChip tone={item.operationId ? "green" : "amber"}>{item.status}</PlainChip>
                          </div>
                          {relatedOperation ? (
                            <button
                              type="button"
                              onClick={() => onDetail(relatedOperation)}
                              className="mt-3 rounded-lg bg-white px-3 py-2 text-sm font-extrabold text-accent-strong"
                            >
                              Bagli operasyon
                            </button>
                          ) : null}
                        </article>
                      );
                    })}
                    {institutionTrials.length === 0 ? <EmptyState>Bu kurum icin deneme takvimi yok.</EmptyState> : null}
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-white p-4">
                  <div className="mb-3">
                    <Eyebrow>Kitap siparisleri</Eyebrow>
                    <h3 className="text-xl font-extrabold">Bagimsiz siparis takibi</h3>
                  </div>
                  <div className="grid gap-3">
                    {institutionBookOrders.length === 0 ? (
                      <EmptyState>Bu kurum icin kitap siparisi yok.</EmptyState>
                    ) : (
                      institutionBookOrders.map((order) => (
                        <article key={order.id} className="rounded-lg border border-line bg-paper p-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <strong className="block">{order.title}</strong>
                              <span className="mt-1 block text-sm text-muted">
                                {order.orderNo} - {order.quantity} adet - {order.publisher || "Yayinevi yok"}
                              </span>
                            </div>
                            <PlainChip tone={order.status === "Teslim edildi" ? "green" : "amber"}>
                              {order.status}
                            </PlainChip>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {!order.operationId ? (
                              <button
                                type="button"
                                onClick={() => onCreateBookOperation(order)}
                                className="rounded-lg bg-white px-3 py-2 text-sm font-extrabold text-accent-strong"
                              >
                                Operasyona donustur
                              </button>
                            ) : null}
                            <select
                              className="rounded-lg border border-line bg-white px-2 py-2 text-sm font-bold"
                              value={order.status}
                              onChange={(event) => onChangeBookStatus(order, event.target.value)}
                              aria-label={`${order.orderNo} durumu`}
                            >
                              {["Talep alindi", "Onaylandi", "Hazirlaniyor", "Kargoda", "Teslim edildi", "Iptal"].map(
                                (status) => <option key={status}>{status}</option>,
                              )}
                            </select>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

function CreateOperationView({
  compact = false,
  formState,
  selectedInstitution,
  availableTemplates,
  updateForm,
  createOperation,
  onCreateBookDelivery,
}) {
  return (
    <div
      className={
        compact
          ? "grid gap-4"
          : "grid grid-cols-[minmax(0,1.8fr)_minmax(320px,0.8fr)] gap-5 max-[1040px]:grid-cols-1"
      }
    >
      <Panel className={compact ? "border-0 p-0 shadow-none" : ""}>
        <div className={compact ? "sr-only" : "mb-4"}>
          <Eyebrow>Kayit ac</Eyebrow>
          <h2 className="text-2xl font-extrabold">Yeni islem olustur</h2>
        </div>
        <form onSubmit={createOperation} className="grid gap-3.5">
          <FormLabel label="Kurum">
            <select
              value={formState.institutionId}
              onChange={(event) => updateForm("institutionId", event.target.value)}
              className="input"
              required
            >
              {runtimeInstitutions.map((institution) => (
                <option key={institution.id} value={institution.id}>
                  {institution.name}
                </option>
              ))}
            </select>
          </FormLabel>
          <FormLabel label="Islem tipi">
            <select
              value={formState.template}
              onChange={(event) => updateForm("template", event.target.value)}
              className="input"
              required
            >
              {availableTemplates.map((template) => (
                <option key={template}>{template}</option>
              ))}
            </select>
          </FormLabel>
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <FormLabel label="Planlanan tarih">
              <input
                value={formState.plannedDate}
                onChange={(event) => updateForm("plannedDate", event.target.value)}
                className="input"
                type="date"
                required
              />
            </FormLabel>
            <FormLabel label="Son tarih">
              <input
                value={formState.deadline}
                onChange={(event) => updateForm("deadline", event.target.value)}
                className="input"
                type="date"
                required
              />
            </FormLabel>
          </div>
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <FormLabel label="Otomatik adet">
              <input
                value={formState.autoQuantity}
                onChange={(event) => updateForm("autoQuantity", event.target.value)}
                className="input"
                type="number"
                min="0"
                required
              />
            </FormLabel>
            <FormLabel label="Manuel adet">
              <input
                value={formState.manualQuantity}
                onChange={(event) => updateForm("manualQuantity", event.target.value)}
                className="input"
                type="number"
                min="0"
                placeholder="Opsiyonel"
              />
            </FormLabel>
          </div>
          <FormLabel label="Sorumlu">
            <select
              value={formState.owner}
              onChange={(event) => updateForm("owner", event.target.value)}
              className="input"
              required
            >
              <option>Ayse Demir</option>
              <option>Mert Kaya</option>
              <option>Selin Arslan</option>
            </select>
          </FormLabel>
          <FormLabel label="Not">
            <textarea
              value={formState.notes}
              onChange={(event) => updateForm("notes", event.target.value)}
              className="input min-h-28 resize-y"
              placeholder="Teslimat, onay veya kapanis icin not"
            />
          </FormLabel>
          <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white hover:bg-accent-strong">
            Islem ac
          </button>
        </form>
      </Panel>

      <Panel className={compact ? "hidden" : ""}>
        <div className="mb-4">
          <Eyebrow>Adet onerisi</Eyebrow>
          <h2 className="text-2xl font-extrabold">Kontrol</h2>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
          <strong>
            {selectedInstitution.name} icin onerilen adet: {selectedInstitution.capacity}
          </strong>
          <p className="mb-0 mt-2 text-muted">
            {selectedInstitution.team} tarafindan takip ediliyor. Manuel adet girilirse onay kuyrugunda fark gorunur.
          </p>
        </div>

        <div className="mt-4 rounded-lg border border-line bg-white p-4">
          <Eyebrow>Kitap operasyonu</Eyebrow>
          <h3 className="text-lg font-extrabold">Secili kurum icin kitap teslimati</h3>
          <p className="mb-3 mt-2 text-sm text-muted">
            {selectedInstitution.name} icin kaynak kitap teslimatini bugunden planlayip operasyon masasına ekler.
          </p>
          <button
            type="button"
            onClick={() => onCreateBookDelivery(selectedInstitution.id)}
            className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white hover:bg-accent-strong"
          >
            Kitap teslimati ac
          </button>
        </div>
      </Panel>
    </div>
  );
}

function InstitutionPortal({
  currentInstitution,
  operations,
  results,
  uploads,
  trialSchedules,
  bookOrders,
  uploadForm,
  setUploadForm,
  onUpload,
  onAddBookOrder,
  onDetail,
}) {
  const open = operations.filter((operation) => operation.status !== "Kapanis tamamlandi").length;
  const readyResults = results.filter((result) => result.status === "Sonuc hazir").length;
  const waitingUploads = uploads.filter((upload) => upload.status === "Dogrulama bekliyor").length;
  const lastOperation = operations[0];
  const [bookRequest, setBookRequest] = useState({
    institutionId: currentInstitution.id,
    title: "",
    publisher: "",
    quantity: currentInstitution.capacity,
    deadline: "",
    notes: "",
  });

  useEffect(() => {
    setBookRequest((current) => ({
      ...current,
      institutionId: currentInstitution.id,
      quantity: currentInstitution.capacity,
    }));
  }, [currentInstitution.capacity, currentInstitution.id]);

  return (
    <section className="grid gap-5">
      <Panel className="bg-blue-50">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 max-sm:grid-cols-1">
          <div>
            <Eyebrow>Faz 2 kurum gorunumu</Eyebrow>
            <h2 className="text-2xl font-extrabold">{currentInstitution.name}</h2>
            <p className="mb-0 mt-2 max-w-3xl text-sm text-muted">
              Kurum tarafinda yalnizca kendi operasyonlari, yukledigi dosyalar ve hazir sonuc kayitlari gorunur.
            </p>
          </div>
          <div className="rounded-lg bg-white p-3 text-sm">
            <span className="block font-bold text-muted">Irtibat</span>
            <strong className="mt-1 block">{currentInstitution.contact}</strong>
            <span className="mt-1 block text-muted">{currentInstitution.city} / {currentInstitution.team}</span>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-4 gap-3.5 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
        <MetricCard label="Kurum" value={currentInstitution.name} helper={currentInstitution.contact} compact />
        <MetricCard label="Acik is" value={open} helper="Kurumunuze ait aktif kayit" />
        <MetricCard label="Sonuc" value={readyResults} helper="Hazir kapanis kaydi" />
        <MetricCard label="Dogrulama" value={waitingUploads} helper="Operasyon kontrolunde" />
      </div>

      <Panel>
        <div className="mb-4">
          <Eyebrow>Deneme takvimi</Eyebrow>
          <h2 className="text-2xl font-extrabold">Planlanan denemeler</h2>
        </div>
        <div className="grid grid-cols-3 gap-3 max-[1040px]:grid-cols-1">
          {trialSchedules.map((item) => {
            const relatedOperation = operations.find((operation) => operation.id === item.operationId);

            return (
              <article key={item.id} className="rounded-lg border border-line bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <strong className="block">{item.title}</strong>
                    <span className="mt-1 block text-sm text-muted">
                      {formatDate(item.examDate)} - {item.grade}
                    </span>
                  </div>
                  <PlainChip tone={relatedOperation ? "green" : "amber"}>
                    {item.status}
                  </PlainChip>
                </div>
                {relatedOperation ? (
                  <button
                    type="button"
                    onClick={() => onDetail(relatedOperation)}
                    className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm font-extrabold text-accent-strong"
                  >
                    Operasyon detayi
                  </button>
                ) : null}
              </article>
            );
          })}
          {trialSchedules.length === 0 ? <EmptyState>Kurum icin planlanan deneme yok.</EmptyState> : null}
        </div>
      </Panel>

      <div className="grid grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)] gap-5 max-[1040px]:grid-cols-1">
        <Panel>
          <div className="mb-4">
            <Eyebrow>Kitap talebi</Eyebrow>
            <h2 className="text-xl font-extrabold">Yeni kitap siparisi bildir</h2>
            <p className="mb-0 mt-1 text-sm text-muted">Bu talep deneme takviminden bagimsiz takip edilir.</p>
          </div>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              onAddBookOrder(bookRequest);
              setBookRequest((current) => ({ ...current, title: "", publisher: "", deadline: "", notes: "" }));
            }}
          >
            <FormLabel label="Kitap / set adi">
              <input
                className="input"
                required
                value={bookRequest.title}
                onChange={(event) => setBookRequest((current) => ({ ...current, title: event.target.value }))}
              />
            </FormLabel>
            <div className="grid grid-cols-2 gap-3">
              <FormLabel label="Yayinevi">
                <input
                  className="input"
                  value={bookRequest.publisher}
                  onChange={(event) =>
                    setBookRequest((current) => ({ ...current, publisher: event.target.value }))
                  }
                />
              </FormLabel>
              <FormLabel label="Adet">
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={bookRequest.quantity}
                  onChange={(event) =>
                    setBookRequest((current) => ({ ...current, quantity: event.target.value }))
                  }
                />
              </FormLabel>
            </div>
            <FormLabel label="Teslim hedefi">
              <input
                className="input"
                type="date"
                value={bookRequest.deadline}
                onChange={(event) => setBookRequest((current) => ({ ...current, deadline: event.target.value }))}
              />
            </FormLabel>
            <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white">
              Kitap talebi gonder
            </button>
          </form>
        </Panel>

        <Panel>
          <div className="mb-4">
            <Eyebrow>Kitap takibi</Eyebrow>
            <h2 className="text-xl font-extrabold">Siparisleriniz</h2>
          </div>
          <div className="grid gap-3">
            {bookOrders.map((order) => (
              <article key={order.id} className="rounded-lg border border-line bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <strong>{order.title}</strong>
                    <span className="mt-1 block text-sm text-muted">
                      {order.orderNo} - {order.quantity} adet - Teslim {formatDate(order.deadline)}
                    </span>
                  </div>
                  <PlainChip tone={order.status === "Teslim edildi" ? "green" : "amber"}>{order.status}</PlainChip>
                </div>
              </article>
            ))}
            {bookOrders.length === 0 ? <EmptyState>Henuz kitap talebi yok.</EmptyState> : null}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(340px,0.9fr)] gap-5 max-[1040px]:grid-cols-1">
        <Panel>
          <div className="mb-4">
            <Eyebrow>Size ait kayitlar</Eyebrow>
            <h2 className="text-2xl font-extrabold">Tek sayfa kurum paneli</h2>
          </div>
          <div className="grid gap-3">
            {operations.length === 0 ? (
              <EmptyState>Bu kurum icin operasyon kaydi yok.</EmptyState>
            ) : (
              operations.map((operation) => (
                <OperationCard
                  key={operation.id}
                  operation={operation}
                  onAdvance={() => {}}
                  onDetail={onDetail}
                  readOnly
                />
              ))
            )}
          </div>
        </Panel>

        <Panel>
          <div className="mb-4">
            <Eyebrow>Dosya yukleme</Eyebrow>
            <h2 className="text-2xl font-extrabold">Manuel dogrulamaya gonder</h2>
          </div>
          <form onSubmit={onUpload} className="grid gap-3.5">
            <FormLabel label="Ilgili operasyon">
              <select
                value={uploadForm.operationId || lastOperation?.id || ""}
                onChange={(event) => setUploadForm((current) => ({ ...current, operationId: event.target.value }))}
                className="input"
              >
                {operations.map((operation) => (
                  <option key={operation.id} value={operation.id}>
                    {operation.id} - {operation.template}
                  </option>
                ))}
              </select>
            </FormLabel>
            <FormLabel label="Dosya adi">
              <input
                value={uploadForm.fileName}
                onChange={(event) => setUploadForm((current) => ({ ...current, fileName: event.target.value }))}
                className="input"
                placeholder="sonuc-listesi.xlsx"
              />
            </FormLabel>
            <FormLabel label="Dosya tipi">
              <select
                value={uploadForm.type}
                onChange={(event) => setUploadForm((current) => ({ ...current, type: event.target.value }))}
                className="input"
              >
                <option>Sonuc dosyasi</option>
                <option>Kayit listesi</option>
                <option>Kapanis raporu</option>
              </select>
            </FormLabel>
            <FormLabel label="Not">
              <textarea
                value={uploadForm.note}
                onChange={(event) => setUploadForm((current) => ({ ...current, note: event.target.value }))}
                className="input min-h-24 resize-y"
                placeholder="Operasyon ekibi icin not"
              />
            </FormLabel>
            <button className="rounded-lg bg-accent px-4 py-2.5 font-extrabold text-white hover:bg-accent-strong">
              Dogrulamaya gonder
            </button>
          </form>
        </Panel>
      </div>

      <div className="grid grid-cols-2 gap-5 max-[1040px]:grid-cols-1">
        <Panel>
          <div className="mb-4">
            <Eyebrow>Sonuc ve kapanis</Eyebrow>
            <h2 className="text-2xl font-extrabold">Hazir kayitlar</h2>
          </div>
          <div className="grid gap-3">
            {results.length === 0 ? (
              <EmptyState>Hazir sonuc kaydi yok.</EmptyState>
            ) : (
              results.map((result) => <ResultCard key={result.id} result={result} />)
            )}
          </div>
        </Panel>

        <Panel>
          <div className="mb-4">
            <Eyebrow>Dosya durumu</Eyebrow>
            <h2 className="text-2xl font-extrabold">Yuklenen dosyalar</h2>
          </div>
          <div className="grid gap-3">
            {uploads.length === 0 ? (
              <EmptyState>Yuklenen dosya yok.</EmptyState>
            ) : (
              uploads.map((upload) => <UploadCard key={upload.id} upload={upload} />)
            )}
          </div>
        </Panel>
      </div>
    </section>
  );
}

function VerificationView({ items, onVerify }) {
  return (
    <Panel>
      <div className="mb-4">
        <Eyebrow>Dosya sonrasi manuel kontrol</Eyebrow>
        <h2 className="text-2xl font-extrabold">Dogrulama kuyrugu</h2>
      </div>
      <div className="grid gap-3">
        {items.length === 0 ? (
          <EmptyState>Dogrulama bekleyen dosya yok.</EmptyState>
        ) : (
          items.map((upload) => (
            <article key={upload.id} className="grid gap-3 rounded-lg border border-line bg-white p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 max-sm:grid-cols-1">
                <div>
                  <h3 className="text-lg font-extrabold">{upload.fileName}</h3>
                  <div className="mt-1 flex flex-wrap gap-2 text-sm text-muted">
                    <span>{institutionById(upload.institutionId).name}</span>
                    <span>{upload.operationId}</span>
                    <span>{upload.type}</span>
                    <span>{formatDate(upload.uploadedAt)}</span>
                  </div>
                </div>
                <PlainChip tone="amber">{upload.status}</PlainChip>
              </div>
              <p className="m-0 text-sm text-muted">{upload.note}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onVerify(upload.id, "approved")}
                  className="rounded-lg bg-accent px-3 py-2 font-extrabold text-white hover:bg-accent-strong"
                >
                  Dogrula
                </button>
                <button
                  type="button"
                  onClick={() => onVerify(upload.id, "rejected")}
                  className="rounded-lg bg-red-50 px-3 py-2 font-extrabold text-red-700"
                >
                  Revize iste
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </Panel>
  );
}

function FinanceStockView({ operations, financeRecords, stockItems, onUpdateFinance, onAdjustStock }) {
  const completedOperations = operations.filter(
    (operation) => operation.status === "Teslim edildi" || operation.status === "Kapanis tamamlandi",
  );
  const billableOperations = operations.filter((operation) => statusIndex(operation.status) >= statusIndex("Hazirlandi"));
  const openReceivableOperations = operations.filter((operation) => operation.status !== "Kapanis tamamlandi");

  const financeRows = billableOperations.map((operation) => {
    const economics = templateEconomics[operation.template] || { unitPrice: 0, costPrice: 0, stockItem: "Genel stok" };
    const record = financeRecords.find((item) => item.operationId === operation.id);
    const quantity = record?.quantity ?? finalQuantity(operation);
    const unitPrice = record?.unitPrice ?? economics.unitPrice;
    const costPrice = record?.costPrice ?? economics.costPrice;
    const revenue = quantity * unitPrice;
    const cost = quantity * costPrice;
    const paymentStatus = record?.paymentStatus || "Bekliyor";

    return {
      operation,
      record,
      quantity,
      unitPrice,
      costPrice,
      revenue,
      cost,
      profit: revenue - cost,
      paymentStatus,
      paidAmount: record?.paidAmount || 0,
      invoiceNo: record?.invoiceNo || "",
      dueDate: record?.dueDate || operation.deadline,
      stockItem: economics.stockItem,
    };
  });

  const totalRevenue = financeRows.reduce((sum, row) => sum + row.revenue, 0);
  const totalCost = financeRows.reduce((sum, row) => sum + row.cost, 0);
  const openReceivable = financeRows
    .filter((row) => row.paymentStatus !== "Tahsil edildi" && row.paymentStatus !== "Iptal")
    .reduce((sum, row) => sum + Math.max(row.revenue - row.paidAmount, 0), 0);
  const profit = totalRevenue - totalCost;

  const stockRows = stockItems.map((item) => {
    const reserved = operations
      .filter((operation) => operation.template === item.template && operation.status !== "Kapanis tamamlandi")
      .reduce((sum, operation) => sum + finalQuantity(operation), 0);
    return {
      ...item,
      reserved,
      available: Math.max(item.onHand - reserved, 0),
    };
  });

  const money = (value) =>
    new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: "TRY",
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <div className="grid gap-5">
      <Panel className="bg-blue-50">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 max-sm:grid-cols-1">
          <div>
            <Eyebrow>Faz 4</Eyebrow>
            <h2 className="text-2xl font-extrabold">Finans, stok ve raporlama ozeti</h2>
            <p className="mb-0 mt-2 max-w-3xl text-sm text-muted">
              Fatura, tahsilat, maliyet ve stok hareketleri operasyonlarla baglantili olarak yonetilir.
            </p>
          </div>
          <PlainChip tone={completedOperations.length ? "green" : "amber"}>
            {completedOperations.length} teslim/kapanis
          </PlainChip>
        </div>
      </Panel>

      <div className="grid grid-cols-4 gap-3.5 max-[1040px]:grid-cols-2 max-sm:grid-cols-1">
        <MetricCard label="Ciro" value={money(totalRevenue)} helper="Faturalandirilabilir operasyonlar" compact />
        <MetricCard label="Maliyet" value={money(totalCost)} helper="Kayitli birim maliyetler" compact />
        <MetricCard label="Kar" value={money(profit)} helper="Ciro ve maliyet farki" compact />
        <MetricCard label="Acik tahsilat" value={money(openReceivable)} helper={`${openReceivableOperations.length} aktif kayit`} compact />
      </div>

      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(340px,0.9fr)] gap-5 max-[1040px]:grid-cols-1">
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Eyebrow>Borc / alacak</Eyebrow>
              <h2 className="text-2xl font-extrabold">Kurum bazli finans kayitlari</h2>
            </div>
            <PlainChip>{financeRows.length} satir</PlainChip>
          </div>
          <div className="grid gap-3">
            {financeRows.length === 0 ? (
              <EmptyState>Finans ozeti icin hazirlanan veya teslim edilen is yok.</EmptyState>
            ) : (
              financeRows.map((row) => (
                <article key={row.operation.id} className="rounded-lg border border-line bg-white p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 max-sm:grid-cols-1">
                    <div>
                      <h3 className="text-lg font-extrabold">
                        {operationDisplayTitle(row.operation)}
                      </h3>
                      <p className="mb-0 mt-1 text-sm text-muted">
                        {row.operation.id} - {row.quantity} adet - {row.stockItem}
                      </p>
                    </div>
                    <PlainChip tone={row.paymentStatus === "Tahsil edildi" ? "green" : "amber"}>
                      {row.paymentStatus}
                    </PlainChip>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-sm max-sm:grid-cols-1">
                    <span className="rounded-lg bg-paper p-3">
                      <strong className="block">{money(row.revenue)}</strong>
                      <span className="text-muted">Tutar</span>
                    </span>
                    <span className="rounded-lg bg-paper p-3">
                      <strong className="block">{money(row.cost)}</strong>
                      <span className="text-muted">Maliyet</span>
                    </span>
                    <span className="rounded-lg bg-paper p-3">
                      <strong className="block">{money(row.profit)}</strong>
                      <span className="text-muted">Kar</span>
                    </span>
                  </div>
                  <form
                    className="mt-3 grid grid-cols-4 gap-2 max-[1180px]:grid-cols-2 max-sm:grid-cols-1"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const data = new FormData(event.currentTarget);
                      onUpdateFinance(row.operation, {
                        invoiceNo: data.get("invoiceNo"),
                        paymentStatus: data.get("paymentStatus"),
                        paidAmount: Number(data.get("paidAmount") || 0),
                        dueDate: data.get("dueDate"),
                      });
                    }}
                  >
                    <input
                      name="invoiceNo"
                      className="input"
                      defaultValue={row.invoiceNo}
                      placeholder="Fatura no"
                      aria-label={`${row.operation.id} fatura numarasi`}
                    />
                    <select
                      name="paymentStatus"
                      className="input"
                      defaultValue={row.paymentStatus}
                      aria-label={`${row.operation.id} tahsilat durumu`}
                    >
                      {["Bekliyor", "Kismi tahsilat", "Tahsil edildi", "Iptal"].map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                    <input
                      name="paidAmount"
                      className="input"
                      type="number"
                      min="0"
                      defaultValue={row.paidAmount}
                      placeholder="Tahsil edilen"
                      aria-label={`${row.operation.id} tahsil edilen tutar`}
                    />
                    <input
                      name="dueDate"
                      className="input"
                      type="date"
                      defaultValue={row.dueDate}
                      aria-label={`${row.operation.id} vade tarihi`}
                    />
                    <button className="col-span-4 rounded-lg bg-accent px-3 py-2 font-extrabold text-white max-[1180px]:col-span-2 max-sm:col-span-1">
                      Finans kaydini guncelle
                    </button>
                  </form>
                </article>
              ))
            )}
          </div>
        </Panel>

        <Panel>
          <div className="mb-4">
            <Eyebrow>Stok hareketi</Eyebrow>
            <h2 className="text-2xl font-extrabold">Rezerv ve elde kalan</h2>
          </div>
          <div className="grid gap-3">
            {stockRows.map((row) => (
              <article key={row.id} className="rounded-lg border border-line bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <strong className="block">{row.name}</strong>
                    <span className="mt-1 block text-sm text-muted">{row.template}</span>
                  </div>
                  <PlainChip tone={row.available < 100 ? "red" : row.available < 300 ? "amber" : "green"}>
                    {row.available} elde
                  </PlainChip>
                </div>
                <div className="mt-3 h-2 rounded-full bg-slate-200">
                  <div
                    className="h-2 rounded-full bg-accent"
                    style={{ width: `${Math.min((row.reserved / Math.max(row.onHand, 1)) * 100, 100)}%` }}
                  />
                </div>
                <p className="mb-0 mt-2 text-sm text-muted">
                  {row.onHand} toplam stok, {row.reserved} aktif ise rezerve. Minimum seviye {row.minimumLevel}.
                </p>
                <form
                  className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const quantity = new FormData(event.currentTarget).get("quantity");
                    onAdjustStock(row, quantity, event.nativeEvent.submitter.value);
                    event.currentTarget.reset();
                  }}
                >
                  <input
                    className="input min-w-0"
                    name="quantity"
                    type="number"
                    min="1"
                    required
                    placeholder="Adet"
                    aria-label={`${row.name} stok adedi`}
                  />
                  <button
                    type="submit"
                    value="Giris"
                    className="rounded-lg bg-accent px-3 py-2 font-extrabold text-white"
                  >
                    Giris
                  </button>
                  <button
                    type="submit"
                    value="Cikis"
                    className="rounded-lg bg-paper px-3 py-2 font-extrabold text-ink"
                  >
                    Cikis
                  </button>
                </form>
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function OnboardingView({ completionRate, completedSetup, toggleSetup }) {
  return (
    <Panel>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <Eyebrow>Ilk kullanim</Eyebrow>
          <h2 className="text-2xl font-extrabold">Kurulum kontrol listesi</h2>
        </div>
        <span className="min-w-14 rounded-full bg-blue-50 px-2.5 py-2 text-center font-extrabold text-accent-strong">
          {completionRate}%
        </span>
      </div>
      <div className="grid gap-3">
        {setupSteps.map(([id, title, helper]) => {
          const checked = completedSetup.includes(id);
          return (
            <label
              key={id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-line bg-white p-3"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => toggleSetup(id, event.target.checked)}
                className="h-5 w-5 accent-accent"
              />
              <span>
                <strong className="block">{title}</strong>
                <span className="mt-1 block text-sm text-muted">{helper}</span>
              </span>
              <PlainChip>{checked ? "Tamam" : "Acik"}</PlainChip>
            </label>
          );
        })}
      </div>
    </Panel>
  );
}

function OperationCard({ operation, onAdvance, onDetail, readOnly = false }) {
  const currentIndex = statusIndex(operation.status);
  const nextStatus = statuses[currentIndex + 1];
  const advanceLabel = nextStatus || "Sonraki durum";
  const stepLabel = `${Math.max(currentIndex + 1, 1)}/${statuses.length}`;
  const advanceTone =
    nextStatus === "Teslim edildi" || nextStatus === "Kapanis tamamlandi"
      ? "bg-accent text-white hover:bg-accent-strong"
      : "bg-paper text-ink hover:bg-blue-50";

  return (
    <article className="grid gap-3.5 border-b border-line py-4 last:border-b-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3.5 max-sm:grid-cols-1">
        <div>
          <h3 className="m-0 text-lg font-extrabold">
            {operationDisplayTitle(operation)}
          </h3>
          <div className="mt-1 flex flex-wrap gap-2 text-sm text-muted">
            <span>{operation.id}</span>
            <span>{operation.owner}</span>
            <span>Son tarih {formatDate(operation.deadline)}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <StatusChip operation={operation} />
          <PlainChip>{finalQuantity(operation)} adet</PlainChip>
          <PlainChip>{stepLabel}</PlainChip>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 max-sm:grid-cols-4" aria-label="Durum ilerlemesi">
        {statuses.map((status, index) => (
          <span
            key={status}
            className={`h-2 rounded-full ${index <= currentIndex ? "bg-accent" : "bg-slate-200"}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-line pt-3 max-sm:grid-cols-1">
        <div>
          <span className="block text-xs font-extrabold uppercase text-muted">Siradaki aksiyon</span>
          <strong className="mt-1 block">{operation.status === "Kapanis tamamlandi" ? "Akis tamamlandi" : advanceLabel}</strong>
        </div>
        <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onDetail(operation)}
          className="rounded-lg bg-blue-50 px-3 py-2 font-extrabold text-accent-strong"
        >
          Detay
        </button>
        {!readOnly && operation.status !== "Kapanis tamamlandi" ? (
          <button
            type="button"
            onClick={() => onAdvance(operation.id)}
            className={`rounded-lg px-3 py-2 font-extrabold ${advanceTone}`}
          >
            {advanceLabel}
          </button>
        ) : null}
        </div>
      </div>
    </article>
  );
}

function QueueView({ eyebrow, title, items, emptyText, onAdvance, onDetail }) {
  return (
    <Panel>
      <div className="mb-4">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="text-2xl font-extrabold">{title}</h2>
      </div>
      <div className="grid gap-3">
        {items.length === 0 ? (
          <EmptyState>{emptyText}</EmptyState>
        ) : (
          items.map((operation) => (
            <article key={operation.id} className="grid gap-3.5 border-b border-line py-4 last:border-b-0">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3.5 max-sm:grid-cols-1">
                <div>
                  <h3 className="m-0 text-lg font-extrabold">
                    {operationDisplayTitle(operation)}
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-2 text-sm text-muted">
                    <span>{operation.id}</span>
                    <span>{finalQuantity(operation)} adet</span>
                    <span>{operation.owner}</span>
                  </div>
                </div>
                <StatusChip operation={operation} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onDetail(operation)}
                  className="rounded-lg bg-blue-50 px-3 py-2 font-extrabold text-accent-strong"
                >
                  Detay
                </button>
                <button
                  type="button"
                  onClick={() => onAdvance(operation.id)}
                  className="rounded-lg bg-accent px-3 py-2 font-extrabold text-white hover:bg-accent-strong"
                >
                  Tamamla
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </Panel>
  );
}

function ResultCard({ result }) {
  return (
    <article className="rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold">{result.title}</h3>
          <p className="mb-0 mt-1 text-sm text-muted">
            {result.operationId} - {result.recordCount} kayit - {formatDate(result.readyAt)}
          </p>
        </div>
        <PlainChip tone={result.status === "Sonuc hazir" ? "green" : "amber"}>{result.status}</PlainChip>
      </div>
      <p className="mb-0 mt-3 text-sm text-muted">{result.note}</p>
    </article>
  );
}

function UploadCard({ upload }) {
  const tone =
    upload.status === "Dogrulandi" ? "green" : upload.status === "Revize istendi" ? "red" : "amber";
  return (
    <article className="rounded-lg border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold">{upload.fileName}</h3>
          <p className="mb-0 mt-1 text-sm text-muted">
            {upload.operationId} - {upload.type} - {formatDate(upload.uploadedAt)}
          </p>
        </div>
        <PlainChip tone={tone}>{upload.status}</PlainChip>
      </div>
      <p className="mb-0 mt-3 text-sm text-muted">{upload.note}</p>
    </article>
  );
}

function ActionDialog({ eyebrow, title, description, onClose, children }) {
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-nav/45 p-4"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-dialog-title"
        className="max-h-[92vh] w-full max-w-2xl overflow-auto rounded-lg border border-line bg-white p-5 shadow-panel"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h2 id="action-dialog-title" className="text-2xl font-extrabold">{title}</h2>
            <p className="mb-0 mt-1 text-sm text-muted">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-paper text-ink"
            aria-label="Kapat"
            title="Kapat"
          >
            <NavIcon name="close" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function DetailDialog({ operation, results, uploads, activityLogs, onClose }) {
  const institution = institutionById(operation.institutionId);
  const details = [
    ["Operasyon no", operation.id],
    ["Kurum", institution.name],
    ["Sorumlu", operation.owner],
    ["Durum", operation.status],
    ["Final adet", finalQuantity(operation)],
    ["Otomatik adet", operation.autoQuantity],
    ["Manuel adet", operation.manualQuantity || "Yok"],
    ["Planlanan tarih", formatDate(operation.plannedDate)],
    ["Son tarih", formatDate(operation.deadline)],
  ];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-nav/45 p-4">
      <section className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-lg border border-line bg-white p-5 shadow-panel">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <Eyebrow>Islem detayi</Eyebrow>
            <h2 className="text-2xl font-extrabold">
              {operationDisplayTitle(operation)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg bg-paper font-extrabold"
            aria-label="Kapat"
          >
            x
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          {details.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-paper p-3">
              <span className="block text-xs font-extrabold uppercase text-muted">{label}</span>
              <strong className="mt-1 block">{value}</strong>
            </div>
          ))}
        </div>
        <p className="mb-0 mt-4 text-muted">{operation.notes || "Not girilmedi."}</p>

        <div className="mt-5 grid gap-3">
          <h3 className="text-lg font-extrabold">Sonuc ve dosya gecmisi</h3>
          {results.length === 0 && uploads.length === 0 ? (
            <EmptyState>Bu isleme bagli dosya veya sonuc kaydi yok.</EmptyState>
          ) : null}
          {results.map((result) => (
            <ResultCard key={result.id} result={result} />
          ))}
          {uploads.map((upload) => (
            <UploadCard key={upload.id} upload={upload} />
          ))}
        </div>

        <div className="mt-5 grid gap-3">
          <h3 className="text-lg font-extrabold">Islem gecmisi</h3>
          <ActivityLogList logs={activityLogs} />
        </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value, helper, compact = false }) {
  return (
    <article className="rounded-lg border border-line bg-white p-5 shadow-panel">
      <span className="text-sm font-bold text-muted">{label}</span>
      <strong className={`mt-2 block leading-tight ${compact ? "text-xl" : "text-3xl"}`}>{value}</strong>
      <small className="mt-2.5 block text-muted">{helper}</small>
    </article>
  );
}

function FormLabel({ label, children }) {
  return (
    <label className="grid gap-1.5 text-sm font-extrabold text-muted">
      {label}
      {children}
    </label>
  );
}

function EmptyState({ children }) {
  return <div className="rounded-lg border border-dashed border-line p-7 text-center text-muted">{children}</div>;
}
