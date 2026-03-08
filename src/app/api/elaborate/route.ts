import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const { text } = await req.json();

    const response = await openai.chat.completions.create({
      model: "gpt-4o-2024-11-20",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant that makes English text more elaborate and complex while maintaining its core meaning. Add more descriptive details, use more sophisticated vocabulary, and create longer, more complex sentences. However, ensure the elaboration remains natural and grammatically correct.",
        },
        {
          role: "user",
          content: `Please make this text more elaborate while keeping its core meaning: "${text}"`,
        },
      ],
      temperature: 0.7,
    });

    return NextResponse.json({
      elaboratedText: response.choices[0].message.content,
    });
  } catch (error: any) {
    console.error("=== Elaborate Route Error ===");
    console.error("Error type:", error?.constructor?.name);
    console.error("Error message:", error?.message);
    console.error("Error status:", error?.status);
    console.error("Error code:", error?.code);
    console.error(
      "Error response:",
      JSON.stringify(error?.response?.data ?? error?.error, null, 2),
    );
    console.error("Full error:", error);
    return NextResponse.json(
      {
        error: "Failed to elaborate text",
        details: error?.message || String(error),
      },
      { status: 500 },
    );
  }
}
