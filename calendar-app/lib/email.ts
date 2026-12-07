import "server-only";
import { Resend } from "resend";
import nodemailer from "nodemailer";

export async function sendEmail(
  to: string,
  subject: string,
  text: string,
  idempotencyKey?: string
) {
  const provider = process.env.EMAIL_PROVIDER ?? "resend";

  // Gmail SMTP
  if (provider === "gmail") {
    const user = process.env.GMAIL_SMTP_USER;
    const pass = process.env.GMAIL_SMTP_APP_PASSWORD;

    if (!user || !pass) {
      throw new Error("Gmailの環境変数が設定されていません");
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user,
        pass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    const info = await transporter.sendMail({
      from: {
        name: "Vela・Nova",
        address: user,
      },
      to,
      subject,
      text,
    });

    if (!info.messageId || info.accepted.length === 0) {
      throw new Error("Gmailの送信に失敗しました");
    }

    return info.messageId;
  }

  // 未対応の送信方法
  if (provider !== "resend") {
    throw new Error("未対応のメール送信方法です");
  }

  // Resend
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;

  if (!apiKey || !from) {
    throw new Error("Resendの環境変数が設定されていません");
  }

  const resend = new Resend(apiKey);

  const { data, error } = await resend.emails.send(
    {
      from,
      to,
      subject,
      text,
    },
    idempotencyKey ? { idempotencyKey } : undefined
  );

  if (error || !data) {
    console.error("Resendエラー:", error?.name);
    throw new Error("メールの送信に失敗しました");
  }

  return data.id;
}