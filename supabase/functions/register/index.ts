// أسر شات — تسجيل حساب بالجوال + كلمة المرور.
// مؤقتاً: بريد اصطناعي مشتق من الجوال (9665XXXXXXXX@phone.asrchat.app) مع تأكيد فوري،
// حتى يُضاف مزوّد SMS لاحقاً (عندها نستبدل هذا بـ signInWithOtp({ phone })).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function normPhone(raw: string): string | null {
  const d = String(raw || "").replace(/[^\d]/g, "");
  let n = d;
  if (/^05\d{8}$/.test(d)) n = "966" + d.slice(1);
  else if (/^5\d{8}$/.test(d)) n = "966" + d;
  else if (/^009665\d{8}$/.test(d)) n = d.slice(2);
  return /^9665\d{8}$/.test(n) ? n : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(400, { error: "bad_json" }); }
  const phone = normPhone(String(body.phone ?? ""));
  const password = String(body.password ?? "");
  const name = String(body.name ?? "").trim().slice(0, 40);
  const role = body.role === "merchant" ? "merchant" : "buyer";
  if (!phone) return json(400, { error: "invalid_phone" });
  if (password.length < 6 || password.length > 72) return json(400, { error: "weak_password" });
  if (name.length < 2) return json(400, { error: "invalid_name" });

  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const email = `${phone}@phone.asrchat.app`;
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { name, role },
  });
  if (error) {
    const msg = String(error.message || "").toLowerCase();
    if (msg.includes("already") || (error as { status?: number }).status === 422) return json(409, { error: "phone_taken" });
    return json(500, { error: "create_failed" });
  }
  return json(200, { ok: true, user_id: data.user?.id, email });
});
