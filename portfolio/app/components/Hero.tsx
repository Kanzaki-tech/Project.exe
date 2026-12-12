import Image from "next/image";
import { shipporiMincho } from "../fonts";

export default function Hero() {
  return (
    <section id="top" className="hero">
      <div className="site-container hero-inner">
        <div className="hero-copy">
          <p className="eyebrow">
            WEB APPLICATION DEVELOPER / STUDENT
          </p>

          <p className="hero-name">神崎 綾人</p>

          <h1 className={shipporiMincho.className}>
            一つ一つの学びを、
            <br />
            <span>価値に変える。</span>
          </h1>

          <p className="hero-description">
            技術を学び、ユーザーの視点で考え、
            使いやすいWebアプリケーションをカタチにする。
          </p>

          <p className="hero-stack">
            React / Next.js / TypeScript / Supabase
          </p>

          <div className="actions">
            <a className="button primary" href="#projects">
              制作実績を見る ↗
            </a>

            <a className="button secondary" href="#about">
              自己紹介 ↓
            </a>
          </div>
        </div>

        <div className="hero-visual">
          <div className="portrait-frame">
            <Image
              src="/profile.jpg"
              alt="プロフィール写真"
              width={600}
              height={600}
              priority
              className="portrait"
            />
          </div>

          <p className="portrait-caption">PROFILE / 01</p>
        </div>
      </div>

      <div className="site-container hero-footer">
        <a href="#about">↓ SCROLL TO EXPLORE</a>
        <span>DESIGN / DEVELOPMENT / LEARNING</span>
      </div>
    </section>
  );
}
