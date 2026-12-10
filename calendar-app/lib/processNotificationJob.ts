import "server-only";
import { supabaseAdmin } from "./supabaseAdmin";
import { sendWebPush } from "./webPush";
import { sendReminderEmail } from "./sendReminderEmail";

type NotificationJob = {
  id: string;
  user_id: string;
  scheduled_at: string;
  attempts: number;
};

export const processNotificationJob = async (
  job: NotificationJob,
) => {
  const attempts = job.attempts + 1;
  const claimNow = new Date();

const claimCutoff = new Date(
  claimNow.getTime() - 5 * 60 * 1000
).toISOString();

  // 二重送信を防ぐため、処理中に変更する
  const { data: claimed, error: claimError } = await supabaseAdmin
    .from("notification_jobs")
    .update({
  status: "processing",
  push_status: "processing",
  email_status: null,
  email_message_id: null,
  attempts,
  processing_started_at: new Date().toISOString(),
})
    .eq("id", job.id)
.eq("status", "pending")
.eq("scheduled_at", job.scheduled_at)
.gte("scheduled_at", claimCutoff)
.lte("scheduled_at", claimNow.toISOString())
.select("id")
.maybeSingle();

  if (claimError) throw claimError;
  if (!claimed) return "skipped";

  let sent = false;

  let pushStatus: "sent" | "failed" | "skipped" = "failed";

  try {
    // 対象ユーザーの購読情報を取得する
    const { data: subscriptions, error } = await supabaseAdmin
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth_key")
      .eq("user_id", job.user_id)
      .eq("platform", "web");

    if (error) throw error;

    // 登録されているブラウザに通知する
    const results = await Promise.allSettled(
      (subscriptions ?? []).map((subscription) =>
        sendWebPush(
          subscription,
          "リマインダー",
          "予定の通知時刻になりました！",
        ),
      ),
    );

    sent = results.some(
  (result) => result.status === "fulfilled",
);

if (sent) {
  pushStatus = "sent";
} else if (results.length === 0) {
  pushStatus = "skipped";
} else {
  pushStatus = "failed";
}
  } catch {
    console.error("通知処理に失敗しました");
  }

  // 通知結果を保存する
const { data: recordedPush, error: pushUpdateError } =
  await supabaseAdmin
    .from("notification_jobs")
    .update({
      push_status: pushStatus,
      email_status: "processing",
      sent_at: sent ? new Date().toISOString() : null,
    })
    .eq("id", job.id)
.eq("status", "processing")
.eq("scheduled_at", job.scheduled_at)
.eq("attempts", attempts)
.select("id")
.maybeSingle();

if (pushUpdateError) throw pushUpdateError;
if (!recordedPush) return "skipped";
  // メール通知
let emailMessageId: string | null = null;

let emailStatus: "sent" | "skipped" | "unknown" = "skipped";

try {
  emailMessageId = await sendReminderEmail(job);

  if (emailMessageId) {
    emailStatus = "sent";
  }
} catch {
  emailStatus = "unknown";
  console.error("メール通知処理でエラーが発生しました");
}

// 通知結果を保存する
const status =
  sent || emailMessageId !== null ? "sent" : "failed";

const { data: finalizedJob, error: updateError } =
  await supabaseAdmin
  .from("notification_jobs")
  .update({
    status,
    push_status: pushStatus,
    email_status: emailStatus,
    email_message_id: emailMessageId,
    sent_at: status === "sent" ? new Date().toISOString() : null,
    processing_started_at: null,
  })
  .eq("id", job.id)
  .eq("status", "processing")
  .eq("scheduled_at", job.scheduled_at)
  .eq("attempts", attempts)
.select("id")
.maybeSingle();

if (updateError) throw updateError;

if (!finalizedJob) return "skipped";

return status;
};