import "server-only";
import { Resend } from "resend";

export async function sendEmail(
  to: string,
  subject: string,
  text: string
) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;

  if (!apiKey || !from) {
    throw new Error("Resendの環境変数が設定されていません");
  }

  const resend = new Resend(apiKey);

  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    text,
  });

  if (error || !data) {
    throw new Error("メールの送信に失敗しました");
  }

  return data.id;
}