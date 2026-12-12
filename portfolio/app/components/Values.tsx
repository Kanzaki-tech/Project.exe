import { values } from "../data/values";
import SectionHeading from "./SectionHeading";

export default function Values() {
  return (
    <section id="values" className="section">
      <div className="site-container">
        <SectionHeading
          number="05"
          title="Values"
          subtitle="開発において大切にしていること"
        />

        <div className="values-grid">
          {values.map((value) => (
            <article key={value.id} className="value-card reveal">
              <span className="eyebrow">{value.id}</span>
              <h3>{value.title}</h3>
              <h4>{value.subtitle}</h4>
              <p>{value.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
