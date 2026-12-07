import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "開発環境専用のAPIです" },
      { status: 403 }
    );
  }

  const secret = process.env.CRON_SECRET;

  if (
    !secret ||
    request.headers.get("authorization") !== `Bearer ${secret}`
  ) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const to = process.env.EMAIL_TEST_TO;

  if (!to) {
    return NextResponse.json(
      { error: "送信先が設定されていません" },
      { status: 500 }
    );
  }

  try {
    const id = await sendEmail(
      to,
      "Vela・Nova 通知テスト",
      "メール通知のテストです！"
    );

    return NextResponse.json({
      success: true,
      id,
    });
  } catch (error) {
  console.error(
    "メール送信エラー:",
    error instanceof Error ? error.message : "不明なエラー"
  );

  return NextResponse.json(
    { error: "メール送信に失敗しました" },
    { status: 500 }
  );
}
}