import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";



export async function POST(request: Request) {
  // 現段階では開発環境のみ許可
  if (
  process.env.NODE_ENV === "production" &&
  process.env.AI_PUBLIC_ENABLED !== "true"
) {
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
  const authorization = request.headers.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];

  if (!token) {
    return NextResponse.json(
      { error: "認証が必要です" },
      { status: 401 },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    return NextResponse.json(
      { error: "サーバーの設定エラーです" },
      { status: 500 },
    );
  }

  const supabaseAuth = createClient(
    supabaseUrl,
    publishableKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );

  const {
    data: { user },
    error: authError,
  } = await supabaseAuth.auth.getUser(token);

  if (authError || !user) {
    return NextResponse.json(
      { error: "認証に失敗しました" },
      { status: 401 },
    );
  }

  const body = await request.json();
  if (body?.privacyAccepted !== true) {
  return NextResponse.json(
    { error: "AI利用時の注意事項を確認してください" },
    { status: 400 }
  );
}

    if (typeof body.text !== "string" || !body.text.trim()) {
      return NextResponse.json(
        { error: "内容を入力してください" },
        { status: 400 },
      );
    }

// 入力文字数の制限
if (body.text.length > 1000) {
  return NextResponse.json(
    { error: "1000文字以内で入力してください" },
    { status: 400 }
  );
}

// AI利用回数の制限
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!secretKey) {
  return NextResponse.json(
    { error: "サーバー設定エラー" },
    { status: 500 }
  );
}

const quotaClient = createClient(supabaseUrl, secretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

const { data: allowed, error: quotaError } =
  await quotaClient.rpc("ai_consume_daily_quota", {
    p_user_id: user.id,
  });

if (quotaError) {
  console.error("利用回数確認エラー:", quotaError.message);

  return NextResponse.json(
    { error: "利用回数の確認に失敗しました" },
    { status: 500 }
  );
}

if (allowed !== true) {
  return NextResponse.json(
    { error: "本日のAI利用上限に達しました" },
    { status: 429 }
  );
}

    const ai = new GoogleGenAI({ apiKey });

    const today = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
}).format(new Date());

const response = await ai.interactions.create({
  model: "gemini-3.5-flash-lite",

  input: `
あなたはカレンダーの予定作成アシスタントです。

今日の日付：${today}

以下の文章から予定を作成してください。

・日付はYYYY-MM-DD形式
・時刻はHH:mm形式
・指定されていない時刻は空文字
・複数の予定にも対応する
・日付が判断できない場合は空の配列を返す

入力内容：
${body.text}
`,

  response_format: {
    type: "text",
    mime_type: "application/json",
    schema: {
      type: "object",
      properties: {
        schedules: {
          type: "array",
          items: {
            type: "object",
            properties: {
              date: { type: "string" },
              title: { type: "string" },
              memo: { type: "string" },
              goal: { type: "string" },
              event_time: { type: "string" },
              end_time: { type: "string" },
            },
            required: [
              "date",
              "title",
              "memo",
              "goal",
              "event_time",
              "end_time",
            ],
          },
        },
      },
      required: ["schedules"],
    },
  },
});

if (!response.output_text) {
  throw new Error("AIから回答が返ってきませんでした");
}

const result = JSON.parse(response.output_text);

const isValidDate = (value: unknown) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const isValidTime = (value: unknown) =>
  typeof value === "string" &&
  (value === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(value));

const schedules: unknown = result?.schedules;

if (
  !Array.isArray(schedules) ||
  !schedules.every(
    (schedule) =>
      schedule !== null &&
      typeof schedule === "object" &&
      typeof schedule.title === "string" &&
      schedule.title.trim() !== "" &&
      typeof schedule.memo === "string" &&
      typeof schedule.goal === "string" &&
      isValidDate(schedule.date) &&
      isValidTime(schedule.event_time) &&
      isValidTime(schedule.end_time),
  )
) {
  return NextResponse.json(
    { error: "AIが生成した予定の形式が正しくありません" },
    { status: 422 },
  );
}

return NextResponse.json({
  success: true,
  schedules,
});
  } catch (error) {
    console.error("Gemini API Error:", error);

    return NextResponse.json(
      { error: "AIの生成に失敗しました" },
      { status: 500 },
    );
  }
}