import "server-only";
import { supabaseAdmin } from "./supabaseAdmin";
import { sendEmail } from "./email";

type EmailJob = {
  id: string;
  user_id: string;
  scheduled_at: string;
};

export async function sendReminderEmail(job: EmailJob) {
  // 開発環境・有効化設定の確認
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.EMAIL_NOTIFICATIONS_ENABLED !== "true"
  ) {
    return null;
  }

  // 古い通知の一括送信を防止
  const scheduledAt = Date.parse(job.scheduled_at);
  const elapsed = Date.now() - scheduledAt;

  if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > 300000) {
    return null;
  }

  // メール通知設定の取得
  const { data: preferences, error: preferencesError } =
    await supabaseAdmin
      .from("notification_preferences")
      .select("email_enabled")
      .eq("user_id", job.user_id)
      .maybeSingle();

  if (preferencesError) throw preferencesError;
  if (!preferences?.email_enabled) return null;

  // ユーザー情報を取得
  const { data, error } =
    await supabaseAdmin.auth.admin.getUserById(job.user_id);

  if (error) throw error;

  const user = data.user;
  const email = user?.email;

  if (!email || !user.email_confirmed_at) return null;

  // テスト中は自分のメールアドレスのみ許可
  const provider = process.env.EMAIL_PROVIDER ?? "resend";

const allowedEmails =
  provider === "gmail"
    ? (process.env.EMAIL_GMAIL_TEST_RECIPIENTS ?? "").split(",")
    : [process.env.EMAIL_TEST_TO ?? ""];

if (
  !allowedEmails
    .map((address) => address.trim().toLowerCase())
    .includes(email.toLowerCase())
) {
  return null;
}

  // メール送信
  return await sendEmail(
    email,
    "Vela・Nova | リマインダー",
    "予定の通知時刻になりました！",
    `reminder/${job.id}/${new Date(scheduledAt).toISOString()}`
  );
}