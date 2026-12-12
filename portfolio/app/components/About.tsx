import { shipporiMincho } from "../fonts";
import SectionHeading from "./SectionHeading";

const profile = [
  { label: "所属", value: "ECCコンピュータ専門学校" },
  { label: "専攻", value: "IT開発エキスパートコース" },
  { label: "開発分野", value: "Webアプリケーション開発" },
  { label: "趣味", value: "将棋" },
];

export default function About() {
  return (
    <section id="about" className="section">
      <div className="site-container">
        <SectionHeading
          number="01"
          title="About"
          subtitle="自己紹介"
        />

        <div className="about-grid">
          <div className="profile-card reveal">
            <p className="eyebrow">PERSONAL PROFILE</p>

            <h3 className={shipporiMincho.className}>
              神崎 綾人
            </h3>

            <p className="profile-role">
              Web Application Developer / Student
            </p>

            <dl className="profile-list">
              {profile.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>

            <a
              className="text-link"
              href="https://github.com/kanzaki-tech"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub ↗
            </a>
          </div>

          <div className="about-copy reveal">
            <p className="eyebrow">WHO I AM</p>

            <h3 className={shipporiMincho.className}>
              学んだ技術を、
              <br />
              実際のものづくりへ。
            </h3>

            <p>
              Webアプリケーション開発を中心に学び、
              React・Next.jsを用いた個人開発に取り組んでいます。
              AIを活用したカレンダーアプリなどを制作しました。
            </p>

            <p>
              ハッカソンではバックエンド開発やUI改善、
              チームの進行管理を経験しました。
              将来はフロントエンドからバックエンドまで幅広く携わり、
              ユーザーに価値を届けられるエンジニアを目指しています。
            </p>

            <div className="about-highlights">
              <div>
                <strong>2</strong>
                <span>ハッカソン受賞</span>
              </div>

              <div>
                <strong>Web</strong>
                <span>主な開発分野</span>
              </div>

              <div>
                <strong>AI</strong>
                <span>個人開発での活用</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
