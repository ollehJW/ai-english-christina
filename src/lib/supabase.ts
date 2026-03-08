/**
 * @deprecated 새 코드는 경로별로 직접 import 하세요:
 *   브라우저:  "@/lib/supabase/client"  → createClient()
 *   서버 컴포넌트: "@/lib/supabase/server"  → createClient()
 *   API Route:  "@/lib/supabase/admin"   → createAdminClient()
 */
export { createAdminClient } from "./supabase/admin";
export { createClient as createBrowserClient } from "./supabase/client";
