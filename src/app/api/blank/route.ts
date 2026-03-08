import { NextResponse } from "next/server";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { blankProblemPrompt } from "@/constants/blankProblemPromt";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const openai = new OpenAI({
  baseURL: "https://api.deepseek.com",
  apiKey: process.env.DEEPSEEK_API_KEY,
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash-thinking-exp-01-21",
});

export async function POST(req: Request) {
  try {
    const { text } = await req.json();

    const deepseekPromise = openai.chat.completions
      .create({
        model: "deepseek-reasoner",
        messages: [
          {
            role: "system",
            content: blankProblemPrompt,
          },
          {
            role: "user",
            content: text,
          },
        ],
        temperature: 0.7,
      })
      .then((response) => ({
        source: "deepseek",
        content: response.choices[0].message.content,
      }));

    const geminiPromise = model
      .generateContent(`${blankProblemPrompt}\n${text}`)
      .then((result) => ({
        source: "gemini",
        content: result.response.text(),
      }));

    const result = await Promise.race([deepseekPromise, geminiPromise]);

    return NextResponse.json({
      result: result.content,
      source: result.source,
    });
  } catch (error) {
    console.error("Error in blank route:", error);
    return NextResponse.json(
      { error: "Failed to create blank problem" },
      { status: 500 }
    );
  }
}
