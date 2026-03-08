import { createClient } from "@supabase/supabase-js";

/**
 * ⚠️  서버 전용 — API Route / scripts 에서만 import 할 것
 * Service Role Key 사용 → RLS 우회, 쓰기 가능
 * 절대 브라우저 코드에서 import 하지 마세요.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase 환경변수가 설정되지 않았습니다.\n" +
        "NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 를 .env.local 에 추가하세요.",
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });
}
