import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const db = createAdminClient();
    const { id } = await params;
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
      .update({ words: normalized, meaning_ko: meaning_ko ?? null })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    console.error("vocabulary PUT error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const db = createAdminClient();
    const { id } = await params;

    const { error } = await db.from("synonym_groups").delete().eq("id", id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("vocabulary DELETE error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}
