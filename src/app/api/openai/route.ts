import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: Request) {
  const { prompt, assistantContent } = await request.json();

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "assistant", content: assistantContent || "" },
        { role: "user", content: prompt },
      ],
    });

    const result =
      completion.choices[0]?.message?.content || "No response from OpenAI";
    return NextResponse.json({ result });
  } catch (error) {
    return NextResponse.json(
      { error: "Error processing OpenAI request" },
      { status: 500 }
    );
  }
}
