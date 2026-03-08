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
      .update({
        headword: headword.trim().toLowerCase(),
        antonyms: antonyms.map((w) => w.trim().toLowerCase()).filter(Boolean),
        meaning_ko: meaning_ko ?? null,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    console.error("antonym PUT error:", error);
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

    const { error } = await db.from("antonym_pairs").delete().eq("id", id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("antonym DELETE error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}
