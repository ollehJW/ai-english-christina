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
    const { formula } = body as { formula: string };

    if (!formula || !formula.trim()) {
      return NextResponse.json(
        { error: "formula 값이 필요합니다" },
        { status: 400 },
      );
    }

    const { data, error } = await db
      .from("grammar_formulas")
      .update({ formula: formula.trim() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    console.error("grammar PUT error:", error);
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

    const { error } = await db.from("grammar_formulas").delete().eq("id", id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("grammar DELETE error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}
