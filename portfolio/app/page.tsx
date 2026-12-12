"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { shipporiMincho } from "./fonts";

export default function Home() {
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const [isImageClosing, setIsImageClosing] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const closeProjectModal = () => {
    setIsClosing(true);

    setTimeout(() => {
      setSelectedProject(null);
      setIsClosing(false);
    }, 400);
  };
  const closeImagePreview = () => {
    setIsImageClosing(true);

    setTimeout(() => {
      setIsImageOpen(false);
      setIsImageClosing(false);
    }, 400);
  };
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(
      ".reveal, .reveal-left, .reveal-right, .reveal-from-top, .reveal-from-bottom",
    );

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const element = entry.target as HTMLElement;

          if (entry.isIntersecting) {
            // アニメーションをリセット
            element.classList.remove("active");

            // ブラウザに再描画させてアニメーションを再実行
            void element.offsetWidth;

            element.classList.add("active");
          } else {
            // 画面外に出たらリセット
            element.classList.remove("active");
          }
        });
      },
      {
        threshold: 0.3,
      },
    );

    elements.forEach((element) => {
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <main>
      {/* ==================== HEADER ==================== */}

      <header>
        <div>MY PORTFOLIO</div>

        <nav>
          <a href="#about">ABOUT</a>
          <a href="#skills">SKILLS</a>
          <a href="#projects">PROJECTS</a>
          <a href="#contact">CONTACT</a>
        </nav>
      </header>

      {/* ==================== HERO ==================== */}

      <section className={`reveal ${shipporiMincho.className}`}>
        <div>
          <p>WEB APPLICATION DEVELOPER</p>

          <div className="hero-title-row">
            <h1>
              一つ一つの
              <br />
              <span>学びを</span>
              <br />
              大切にする。
            </h1>

            <div className="hero-profile">
              <Image
                src="/profile.jpg"
                alt="プロフィール写真"
                width={600}
                height={600}
                className="hero-profile-photo"
              />
            </div>
          </div>

          <p>
            React / Next.js / JavaScript
            <br />
            Designing and developing modern web applications.
          </p>

          <div>
            <button
              onClick={() =>
                document.getElementById("projects")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
            >
              VIEW PROJECTS →
            </button>

            <button
              onClick={() =>
                document.getElementById("development-log")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
            >
              DEVELOPMENT LOG →
            </button>
          </div>
        </div>

        <div>
          <p>SCROLL TO EXPLORE</p>
          <div>↓</div>
        </div>
      </section>

      {/* ==================== ABOUT ==================== */}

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

      {/* ==================== SKILLS ==================== */}

      <section id="skills">
        <div>
          <p>02 — SKILLS</p>

          <h2 className={`reveal ${shipporiMincho.className}`}>
            技術
            <br />
            スタック
          </h2>
        </div>

        <div className={shipporiMincho.className}>
          <div>
            <span>01</span>
            <h3>FRONTEND</h3>
            <p>HTML / CSS / JavaScript / React / Next.js</p>
          </div>

          <div>
            <span>02</span>
            <h3>BACKEND</h3>
            <p>PHP / Laravel / Node.js</p>
          </div>

          <div>
            <span>03</span>
            <h3>DATABASE</h3>
            <p>MySQL / PostgreSQL</p>
          </div>

          <div>
            <span>04</span>
            <h3>TOOLS</h3>
            <p>Git / GitHub / VS Code / Figma</p>
          </div>
        </div>
      </section>

      {/* ==================== PROJECTS ==================== */}

      <section id="projects">
        {selectedProject === "calendar" && (
          <div
            className={`project-modal-overlay ${isClosing ? "closing" : ""}`}
          >
            <div className={`project-modal ${shipporiMincho.className}`}>
              <button
                className="project-modal-close"
                onClick={closeProjectModal}
              >
                ×
              </button>

              <span>PROJECT 01 — RELEASED 2026.12</span>

              <h2>CALENDAR APP</h2>

              <p>
                予定の作成・編集・管理を直感的に行えるカレンダーアプリ。
                AIによる自然言語からの予定入力やリマインダー機能を実装しました。
              </p>
              <div
                className="project-modal-image"
                onClick={() => setIsImageOpen(true)}
              >
                <Image
                  src="/calendar-app.png"
                  alt="Calendar Appの画面"
                  width={1536}
                  height={1024}
                />
              </div>

              <div className="project-modal-tech">
                <span>React</span>
                <span>Next.js</span>
                <span>TypeScript</span>
                <span>Supabase</span>
                <span>Gemini API</span>
              </div>

              <h3>FEATURES</h3>

              <ul>
                <li>月表示と予定の作成・編集</li>
                <li>Supabaseによるユーザー認証・予定データ管理</li>
                <li>自然言語から予定を作成するAIモード</li>
                <li>リマインダー・通知機能</li>
              </ul>

              <div className="project-modal-links">
                <a
                  href="https://github.com/Kanzaki-tech/Project.exe/tree/main/calendar-app"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GITHUB →
                </a>

                <a
                  href="https://vela-nova.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LIVE DEMO →
                </a>
              </div>
            </div>
            {isImageOpen && (
              <div
                className={`image-preview-overlay ${
                  isImageClosing ? "closing" : ""
                }`}
                onClick={closeImagePreview}
              >
                <button
                  className="image-preview-close"
                  onClick={closeImagePreview}
                >
                  ×
                </button>

                <div
                  className="image-preview-content"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Image
                    src="/calendar-app.png"
                    alt="Calendar Appの拡大画面"
                    width={1536}
                    height={1024}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {selectedProject === "hackathon" && (
          <div
            className={`project-modal-overlay ${isClosing ? "closing" : ""}`}
          >
            <div className={`project-modal ${shipporiMincho.className}`}>
              <button
                type="button"
                className="project-modal-close"
                onClick={closeProjectModal}
              >
                ×
              </button>

              <span>PROJECT 02</span>

              <h2>Hackathon — Audience Award</h2>

              <p>
                3人チームで地方創生をテーマにした Webアプリケーションを開発。
                Supabaseを用いたバックエンド開発を担当し、
                オーディエンス賞を受賞しました。
              </p>

              <div className="project-modal-image">
                <Image
                  src="/Hackathon.JPG"
                  alt="ハッカソンの写真"
                  width={1200}
                  height={800}
                />
              </div>

              <div className="project-modal-tech">
                <span>Next.js</span>
                <span>Supabase</span>
              </div>
            </div>
          </div>
        )}

        {selectedProject === "reizouko" && (
          <div
            className={`project-modal-overlay ${isClosing ? "closing" : ""}`}
          >
            <div className={`project-modal ${shipporiMincho.className}`}>
              <button
                type="button"
                className="project-modal-close"
                onClick={closeProjectModal}
              >
                ×
              </button>

              <span>PROJECT 03 — 2026.11</span>

              <h2>Hackathon — Grand Prize</h2>

              <p>
                「初めてを後押し」をテーマに、 気分に合わせてレシピを提案する
                Webアプリケーション「みんなの冷蔵庫」を チームで開発しました。
              </p>

              <div className="project-modal-image">
                <Image
                  src="/reizouko.jpg"
                  alt="みんなの冷蔵庫のアプリ画面"
                  width={1200}
                  height={800}
                />
              </div>

              <h3>MY ROLE</h3>

              <ul>
                <li>アイデア・機能の提案</li>
                <li>UIの改善</li>
                <li>技術選定</li>
                <li>チームの進行管理</li>
                <li>プレゼンテーション</li>
              </ul>

              <h3>AWARD</h3>
              <p>🏆 ハッカソン最優秀賞</p>
            </div>
          </div>
        )}

        <div>
          <p>03 — SELECTED WORKS</p>

          <h2 className={`reveal ${shipporiMincho.className}`}>
            MY
            <br />
            PROJECTS
          </h2>
        </div>

        <div className={shipporiMincho.className}>
          <article className="reveal-left">
            <span>2026.12 — RELEASED</span>

            <h3>CALENDAR APP</h3>

            <p>
              AIによる予定入力とリマインダー機能を備えた、
              クラウド対応のカレンダーアプリケーション。
            </p>

            <p>React / Next.js / TypeScript / Supabase</p>

            <button onClick={() => setSelectedProject("calendar")}>
              VIEW PROJECT →
            </button>
          </article>

          <article className="reveal-right">
            <span>2026.09</span>

            <h3>Hackathon — Audience Award</h3>

            <p>
              3人チームで地方創生をテーマにした Webアプリケーションを開発。
              Supabaseを用いたバックエンド開発を担当。
              <br />
              オーディエンス賞を受賞。
            </p>

            <button
              type="button"
              onClick={() => setSelectedProject("hackathon")}
            >
              VIEW PROJECT →
            </button>
          </article>

          <article className="reveal-left">
            <span>2026.11</span>

            <h3>Hackathon — Grand Prize</h3>

            <p>
              「みんなの冷蔵庫」をチームで開発。
              気分に合わせてレシピを提案するWebアプリケーション。
              <br />
              最優秀賞を受賞。
            </p>

            <button
              type="button"
              onClick={() => setSelectedProject("reizouko")}
            >
              VIEW PROJECT →
            </button>
          </article>
        </div>
      </section>

      {/* ==================== DEVELOPMENT LOG ==================== */}

      <section id="development-log" className={shipporiMincho.className}>
        <div>
          <p>04 — DEVELOPMENT LOG</p>

          <h2 className="reveal">
            ALWAYS
            <br />
            <span>LEARNING.</span>
          </h2>
        </div>

        <div>
          <article className="reveal-right">
            <span>2026.08</span>

            <h3>React / Next.js</h3>

            <p>コンポーネント設計やAPI連携、 Server Componentsについて学習。</p>
          </article>

          <article className="reveal-left">
            <span>2026.07</span>

            <h3>JavaScript</h3>

            <p>非同期処理、Promise、API通信などを学習。</p>
          </article>

          <article className="reveal-right">
            <span>2026.06</span>

            <h3>Web Development</h3>

            <p>
              HTML / CSS / JavaScriptを使った Webアプリケーション開発を開始。
            </p>
          </article>
        </div>
      </section>

      {/* ==================== VALUES ==================== */}

      <section id="values" className={shipporiMincho.className}>
        <div>
          <p>05 — VALUES</p>

          <h2 className="reveal">
            MY
            <br />
            <span>VALUES.</span>
          </h2>
        </div>

        <div className="values-list">
          <article className="reveal">
            <span>01</span>
            <h3>USER FIRST</h3>
            <h4>ユーザー視点を大切にする</h4>
            <p>
              利用者が何を求めているのかを考え、
              直感的な操作性や操作負担の軽減を意識した 開発を大切にしています。
            </p>
          </article>

          <article className="reveal">
            <span>02</span>
            <h3>KEEP LEARNING</h3>
            <h4>学び続ける姿勢</h4>
            <p>
              新しい技術や考え方に積極的に触れ、 学んだことを実践しながら、
              自分自身の成長につなげています。
            </p>
          </article>

          <article className="reveal">
            <span>03</span>
            <h3>TEAMWORK</h3>
            <h4>チームで価値を生み出す</h4>
            <p>
              一人ひとりの意見や強みを尊重し、
              チーム全体で目標を共有することで、
              より良いものづくりを目指します。
            </p>
          </article>
        </div>
      </section>

      <section id="contact" className={shipporiMincho.className}>
        <p>06 — CONTACT</p>

        <h2 className="reveal">
          LET&apos;S
          <br />
          BUILD
          <br />
          SOMETHING.
        </h2>

        <button type="button" onClick={() => setIsContactOpen(true)}>
          CONTACT ME →
        </button>

        {isContactOpen && (
          <div className="contact-modal-overlay">
            <div className={`contact-modal ${shipporiMincho.className}`}>
              <button
                type="button"
                className="contact-modal-close"
                onClick={() => setIsContactOpen(false)}
                aria-label="閉じる"
              >
                ×
              </button>

              <span>06 — CONTACT</span>
              <h2>GET IN TOUCH.</h2>

              <p>GitHubやSNSからお気軽にご連絡ください。</p>

              <div className="contact-links">
                <a
                  href="https://github.com/kanzaki-tech"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub ↗
                </a>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ==================== FOOTER ==================== */}

      <footer>
        <p>© 2026 MY PORTFOLIO</p>
        <p>WEB APPLICATION DEVELOPER</p>
      </footer>
    </main>
  );
}
