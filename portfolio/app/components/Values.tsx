import { shipporiMincho } from "../fonts";
import { values } from "../data/values";

export default function Values() {
  return (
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
        {values.map((value) => (
          <article key={value.id} className="reveal">
            <span>{value.id}</span>
            <h3>{value.title}</h3>
            <h4>{value.subtitle}</h4>
            <p>{value.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
