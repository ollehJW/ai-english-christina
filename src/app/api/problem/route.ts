import { NextResponse } from "next/server";
import OpenAI from "openai";
import { problemPrompt } from "@/constants/problemPromt";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const deepseek = new OpenAI({
  baseURL: "https://api.deepseek.com",
  apiKey: process.env.DEEPSEEK_API_KEY,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { english, korean } = body;
    console.log("=== Problem Route Request ===");
    console.log("Received body keys:", Object.keys(body));
    console.log(
      "english length:",
      english?.length,
      "korean length:",
      korean?.length,
    );

    const deepseekPromise = deepseek.chat.completions
      .create({
        model: "deepseek-reasoner",
        messages: [
          {
            role: "system",
            content: problemPrompt,
          },
          {
            role: "user",
            content: `"${english}\n\n${korean}"`,
          },
        ],
        temperature: 0.7,
      })
      .then((response) => {
        console.log("Deepseek responded successfully");
        return {
          source: "deepseek",
          content: response.choices[0].message.content,
        };
      })
      .catch((err) => {
        console.error("Deepseek error:", err?.message, err?.status);
        throw err;
      });

    const openaiPromise = openai.chat.completions
      .create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: problemPrompt,
          },
          {
            role: "user",
            content: `"${english}\n\n${korean}"`,
          },
        ],
        temperature: 0.7,
      })
      .then((response) => {
        console.log("OpenAI responded successfully");
        return {
          source: "openai",
          content: response.choices[0].message.content,
        };
      })
      .catch((err) => {
        console.error("OpenAI error:", err?.message, err?.status);
        throw err;
      });

    const result = await Promise.race([deepseekPromise, openaiPromise]);

    return NextResponse.json({
      elaboratedText: result.content,
      source: result.source,
    });
  } catch (error: any) {
    console.error("=== Problem Route Error ===");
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
