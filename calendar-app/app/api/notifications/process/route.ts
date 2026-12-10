import { processNotificationJob } from "@/lib/processNotificationJob";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return NextResponse.json(
      { error: "Server configuration error" },
      { status: 500 },
    );
  }

  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
  }
  const jobId = new URL(request.url).searchParams.get("jobId");

if (jobId !== null && process.env.NODE_ENV !== "development") {
  return NextResponse.json(
    { error: "開発環境専用の機能です" },
    { status: 403 }
  );
}
// 異常終了した通知を復旧する
const { error: recoveryError } = await supabaseAdmin
  .rpc("recover_stale_notification_jobs");

if (recoveryError) {
  console.error("通知予約の復旧エラー:", recoveryError.message);

  return NextResponse.json(
    { error: "通知予約の復旧に失敗しました" },
    { status: 500 }
  );
}
  

const now = new Date();

const cutoff = new Date(
  now.getTime() - 5 * 60 * 1000
).toISOString();

// 5分以上遅延した通知をキャンセルする
let expiredQuery = supabaseAdmin
  .from("notification_jobs")
  .update({ status: "cancelled" })
  .eq("status", "pending")
  .lt("scheduled_at", cutoff);

if (jobId !== null) {
  expiredQuery = expiredQuery.eq("id", jobId);
}

const { error: expireError } = await expiredQuery;

if (expireError) {
  console.error("期限切れ通知の処理に失敗しました");

  return NextResponse.json(
    { error: "期限切れ通知の処理に失敗しました" },
    { status: 500 }
  );
}

// 送信可能な通知のみ取得する
let query = supabaseAdmin
  .from("notification_jobs")
  .select("*")
  .eq("status", "pending")
  .gte("scheduled_at", cutoff)
  .lte("scheduled_at", now.toISOString());

if (jobId !== null) {
  query = query.eq("id", jobId);
}

const { data, error } = await query
  .order("scheduled_at", { ascending: true })
  .limit(20);

  if (error) {
    console.error("通知予約取得エラー:", error.message);

    return NextResponse.json(
      { error: "取得失敗" },
      { status: 500 },
    );
  }

  let sent = 0;
let failed = 0;
let skipped = 0;
let errors = 0;

for (const job of data) {
  try {
    const result = await processNotificationJob(job);

    if (result === "sent") {
      sent++;
    } else if (result === "failed") {
      failed++;
    } else {
      skipped++;
    }
  } catch {
    errors++;
    console.error("通知予約処理エラー:", job.id);
  }
}

return NextResponse.json({
  success: errors === 0,
  count: data.length,
  sent,
  failed,
  skipped,
  errors,
});
}