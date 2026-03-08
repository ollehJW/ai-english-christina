import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET() {
  const checks: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    env: {
      NEXT_PUBLIC_SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY:
        !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
  };

  // 환경변수 미설정 시 조기 반환
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return NextResponse.json(
      {
        ...checks,
        status: "error",
        message: "환경변수가 설정되지 않았습니다. .env.local 을 확인하세요.",
      },
      { status: 500 },
    );
  }

  try {
    const db = createAdminClient();

    const [synResult, antResult] = await Promise.all([
      db.from("synonym_groups").select("id", { count: "exact", head: true }),
      db.from("antonym_pairs").select("id", { count: "exact", head: true }),
    ]);

    if (synResult.error) throw synResult.error;
    if (antResult.error) throw antResult.error;

    return NextResponse.json({
      ...checks,
      status: "ok",
      tables: {
        synonym_groups: { count: synResult.count ?? 0 },
        antonym_pairs: { count: antResult.count ?? 0 },
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ...checks,
        status: "error",
        message: error instanceof Error ? error.message : "Supabase 연결 실패",
      },
      { status: 500 },
    );
  }
}
