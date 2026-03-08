import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query");

  try {
    const db = createAdminClient();
    if (!query) {
      // 전체 목록 반환 (관리 페이지용)
      const { data, error } = await db
        .from("synonym_groups")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return NextResponse.json(data ?? []);
    }

    // 검색 — DB 함수 사용 (정확 일치 우선, 부분 일치 fallback)
    const { data, error } = await db.rpc("search_synonyms", {
      query: query.toLowerCase(),
    });

    if (error) throw error;

    // VocabularyResult 형태로 변환 (기존 클라이언트 호환)
    return NextResponse.json(
      (data ?? []).map(
        (r: { id: string; words: string[]; meaning_ko: string | null }) => ({
          id: r.id,
          words: r.words,
          meaning: r.meaning_ko,
        }),
      ),
    );
  } catch (error) {
    console.error("vocabulary GET error:", error);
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
    const { words, meaning_ko } = body as {
      words: string[];
      meaning_ko?: string;
    };

    if (!words || words.length === 0) {
      return NextResponse.json(
        { error: "words 배열이 필요합니다" },
        { status: 400 },
      );
    }

    const normalized = words.map((w) => w.trim().toLowerCase()).filter(Boolean);

    const { data, error } = await db
      .from("synonym_groups")
      .insert({ words: normalized, meaning_ko: meaning_ko ?? null })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("vocabulary POST error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}
