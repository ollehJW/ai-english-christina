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
        .from("antonym_pairs")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return NextResponse.json(data ?? []);
    }

    // 검색 — headword 완전 일치 (JSONRenderer 기존 동작 호환)
    const { data, error } = await db
      .from("antonym_pairs")
      .select("id, antonyms, meaning_ko")
      .eq("headword", query.toLowerCase());

    if (error) throw error;

    // VocabularyResult 형태로 변환
    return NextResponse.json(
      (data ?? []).map((r) => ({
        id: r.id,
        words: r.antonyms,
        meaning: r.meaning_ko,
      })),
    );
  } catch (error) {
    console.error("antonym GET error:", error);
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
    const { headword, antonyms, meaning_ko } = body as {
      headword: string;
      antonyms: string[];
      meaning_ko?: string;
    };

    if (!headword || !antonyms || antonyms.length === 0) {
      return NextResponse.json(
        { error: "headword와 antonyms 배열이 필요합니다" },
        { status: 400 },
      );
    }

    const { data, error } = await db
      .from("antonym_pairs")
      .insert({
        headword: headword.trim().toLowerCase(),
        antonyms: antonyms.map((w) => w.trim().toLowerCase()).filter(Boolean),
        meaning_ko: meaning_ko ?? null,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("antonym POST error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}
