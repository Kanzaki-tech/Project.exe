"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { shipporiMincho } from "../fonts";

export default function ResetPasswordPage() {
  const [tokenHash, setTokenHash] = useState<string | null | undefined>(
    undefined,
  );

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));

    setTokenHash(params.get("token_hash"));
  }, []);

  const updatePassword = async () => {
    if (isUpdating || !tokenHash) return;

    setError("");

    if (password.length < 8) {
      setError("パスワードは8文字以上にしてください");
      return;
    }

    if (password !== confirmPassword) {
      setError("パスワードが一致していません");
      return;
    }

    setIsUpdating(true);

    try {
      // 再設定専用の認証クライアント
      const recoveryClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
            storageKey: "vela-nova-password-recovery",
          },
        },
      );

      // メール内のトークンによる本人確認
      const { data, error: verifyError } = await recoveryClient.auth.verifyOtp({
        token_hash: tokenHash,
        type: "recovery",
      });

      if (verifyError || !data.session) {
        setError("リンクが無効、または有効期限切れです");
        return;
      }

      // 使用済みトークンをURLから削除
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );

      setTokenHash(null);

      // パスワードを更新
      const { error: updateError } = await recoveryClient.auth.updateUser({
        password,
      });

      if (updateError) {
        await recoveryClient.auth.signOut({
          scope: "local",
        });

        setError("変更できませんでした。再設定メールを再発行してください");
        return;
      }

      await recoveryClient.auth.signOut({
        scope: "global",
      });

      setPassword("");
      setConfirmPassword("");
      setIsCompleted(true);
    } catch {
      setError(
        "処理に失敗しました。必要に応じて再設定メールを再発行してください",
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <main className={`calendar-page auth-page ${shipporiMincho.className}`}>
      <div className="auth-container">
        <h1>Reset Password</h1>

        {isCompleted ? (
          <>
            <p className="auth-message">パスワードを変更しました。</p>

            <Link href="/" className="auth-return-link">
              BACK TO LOGIN
            </Link>
          </>
        ) : tokenHash === undefined ? (
          <p>確認中...</p>
        ) : !tokenHash ? (
          <>
            <p className="auth-error" role="alert">
              {error || "有効な再設定リンクがありません"}
            </p>

            <Link href="/" className="auth-return-link">
              BACK TO LOGIN
            </Link>
          </>
        ) : (
          <>
            <p>新しいパスワードを設定してください</p>

            <input
              type="password"
              placeholder="新しいパスワード"
              aria-label="新しいパスワード"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <input
              type="password"
              placeholder="新しいパスワード（確認）"
              aria-label="新しいパスワードの確認"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}

            <button onClick={updatePassword} disabled={isUpdating}>
              {isUpdating ? "UPDATING..." : "RESET PASSWORD"}
            </button>

            <Link href="/" className="auth-return-link">
              BACK TO LOGIN
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
