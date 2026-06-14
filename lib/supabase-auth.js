import { isSupabaseConfigured, supabase } from "./supabase";

const cloudEmailMap = {
  "admin@operasyon.local": "admin@operasyon.com.tr",
  "deneme@operasyon.local": "deneme@operasyon.com.tr",
  "siparis@operasyon.local": "siparis@operasyon.com.tr",
  "bilge@kurum.local": "bilge@kurum.com.tr",
  "mavi@kurum.local": "mavi@kurum.com.tr",
};

export async function signInToSupabase(email, password) {
  if (!isSupabaseConfigured || !supabase) {
    return { status: "not_configured", message: "Supabase ortam degiskenleri eksik." };
  }

  const cloudEmail = cloudEmailMap[email.toLocaleLowerCase("tr")] || email;
  const { data, error } = await supabase.auth.signInWithPassword({ email: cloudEmail, password });
  if (error) {
    return {
      status: "local_only",
      message: "Yerel oturum acildi. Supabase Auth kullanicisi henuz tanimli degil.",
    };
  }

  return {
    status: "ready",
    message: "Yerel ve Supabase oturumu acildi.",
    user: data.user,
  };
}

export async function signOutFromSupabase() {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.auth.signOut();
}
