import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  // 現段階では開発環境のみ許可
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "開発環境専用のAPIです" },
      { status: 403 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "APIキーが設定されていません" },
      { status: 500 },
    );
  }

  try {
    const body = await request.json();

    if (typeof body.text !== "string" || !body.text.trim()) {
      return NextResponse.json(
        { error: "内容を入力してください" },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.interactions.create({
      model: "gemini-3.8-flash",
      input: body.text,
    });

    return NextResponse.json({
      success: true,
      text: response.output_text,
    });

  } catch (error) {
    console.error("Gemini API Error:", error);

    return NextResponse.json(
      { error: "AIの生成に失敗しました" },
      { status: 500 },
    );
  }
}