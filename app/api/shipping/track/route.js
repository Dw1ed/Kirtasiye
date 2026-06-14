import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { shippingProviderState, trackWithProvider } from "../../../../lib/shipping-adapters";

export const runtime = "nodejs";

async function authorize(request) {
  const authorization = request.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return { error: "Oturum gerekli." };

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } },
  );
  const token = authorization.slice(7);
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return { error: "Gecersiz oturum." };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();
  if (profileError || !["admin", "order_staff"].includes(profile?.role)) {
    return { error: "Kargo API senkronizasyon yetkiniz yok." };
  }
  return { profile };
}

export async function GET(request) {
  const authorization = await authorize(request);
  if (authorization.error) return NextResponse.json({ message: authorization.error }, { status: 401 });
  const providers = ["yurtici", "aras", "mng", "surat"].map((id) => ({
    id,
    ...shippingProviderState(id),
  }));
  return NextResponse.json({ providers });
}

export async function POST(request) {
  try {
    const authorization = await authorize(request);
    if (authorization.error) return NextResponse.json({ message: authorization.error }, { status: 401 });
    const body = await request.json();
    if (!body?.providerId || !body?.trackingNumber) {
      return NextResponse.json(
        { status: "error", message: "Kargo firmasi ve takip numarasi zorunludur." },
        { status: 400 },
      );
    }

    const result = await trackWithProvider(body.providerId, body.trackingNumber);
    const statusCode = result.status === "ready" || result.status === "manual" ? 200 : 422;
    return NextResponse.json(result, { status: statusCode });
  } catch (error) {
    return NextResponse.json(
      { status: "error", message: error?.message || "Kargo servisine ulasilamadi." },
      { status: 500 },
    );
  }
}
