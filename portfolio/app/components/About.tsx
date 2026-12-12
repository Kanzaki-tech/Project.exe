import { shipporiMincho } from "../fonts";

export default function About() {
  return (
    <section id="about">
      <div>
        <p>01 — ABOUT</p>

        <h2 className={`reveal ${shipporiMincho.className}`}>
          学びを
          <br />
          <span>積み重ね、</span>
          <br />
          カタチにする。
        </h2>
      </div>

      <div className={shipporiMincho.className}>
        <p className="reveal">
          ECCコンピュータ専門学校のIT開発エキスパートコースに在籍し、
          Webアプリケーション開発を中心に学んでいます。
        </p>

        <p className="reveal">
          React・Next.jsを中心とした個人開発に取り組み、
          AIを活用したカレンダーアプリなどを制作してきました。
          また、ハッカソンではオーディエンス賞や最優秀賞を受賞しました。
        </p>

        <p className="reveal">
          開発においては、利用者が何を求めているのかを考え、
          直感的な操作性や操作負担の軽減を大切にしています。
          将来はフロントエンドからバックエンドまで幅広く携わり、
          ユーザーに価値を届けられるエンジニアを目指しています。
        </p>
      </div>
    </section>
  );
}
