import { developmentLogs } from "../data/developmentLogs";
import SectionHeading from "./SectionHeading";

export default function DevelopmentLog() {
  return (
    <section id="development-log" className="section section-alt">
      <div className="site-container history-layout">
        <SectionHeading
          number="04"
          title="Development Log"
          subtitle="学習と開発の記録"
        />

        <ol className="timeline">
          {developmentLogs.map((log) => (
            <li key={log.date} className="reveal">
              <time>{log.date}</time>

              <div>
                <h3>{log.title}</h3>
                <p>{log.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
