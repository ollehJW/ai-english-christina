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
            "You are a helpful assistant that simplifies English text while maintaining its meaning. Use simpler vocabulary and shorter sentences.",
        },
        {
          role: "user",
          content: `Please simplify this text while keeping its meaning: "${text}"`,
        },
      ],
      temperature: 0.7,
    });

    return NextResponse.json({
      simplifiedText: response.choices[0].message.content,
    });
  } catch (error) {
    console.error("Error in simplify route:", error);
    return NextResponse.json(
      { error: "Failed to simplify text" },
      { status: 500 }
    );
  }
}
