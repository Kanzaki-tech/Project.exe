import { skills } from "../data/skills";
import SectionHeading from "./SectionHeading";
import Tags from "./Tags";

export default function Skills() {
  return (
    <section id="skills" className="section section-alt">
      <div className="site-container">
        <SectionHeading
          number="02"
          title="Skills"
          subtitle="使用技術・開発環境"
        />

        <div className="skills-grid">
          {skills.map((skill) => (
            <article key={skill.id} className="skill-card reveal">
              <span className="eyebrow">{skill.id}</span>
              <h3>{skill.category}</h3>
              <Tags items={skill.technologies} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
