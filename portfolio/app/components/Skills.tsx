import { shipporiMincho } from "../fonts";
import { skills } from "../data/skills";

export default function Skills() {
  return (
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
        {skills.map((skill) => (
          <div key={skill.id}>
            <span>{skill.id}</span>
            <h3>{skill.category}</h3>
            <p>{skill.technologies.join(" / ")}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
