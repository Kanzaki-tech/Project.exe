import { shipporiMincho } from "../fonts";
import { developmentLogs } from "../data/developmentLogs";

export default function DevelopmentLog() {
  return (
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
        {developmentLogs.map((log) => (
          <article key={log.date} className={log.animation}>
            <span>{log.date}</span>
            <h3>{log.title}</h3>
            <p>{log.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
