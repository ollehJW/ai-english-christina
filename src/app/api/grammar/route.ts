import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query");

  try {
    const db = createAdminClient();

    if (query) {
      // 검색 — trigram 유사도 or ILIKE fallback
      const { data, error } = await db
        .from("grammar_formulas")
        .select("id, formula, created_at")
        .ilike("formula", `%${query}%`)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return NextResponse.json(data ?? []);
    }

    // 전체 목록 반환 (삽입 순서 유지)
    const { data, error } = await db
      .from("grammar_formulas")
      .select("id, formula, created_at")
      .order("created_at", { ascending: true });

    if (error) throw error;
    return NextResponse.json(data ?? []);
  } catch (error) {
    console.error("grammar GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const db = createAdminClient();
    const body = await request.json();
    const { formula } = body as { formula: string };

    if (!formula || !formula.trim()) {
      return NextResponse.json(
        { error: "formula 값이 필요합니다" },
        { status: 400 },
      );
    }

    const { data, error } = await db
      .from("grammar_formulas")
      .insert({ formula: formula.trim() })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("grammar POST error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}
