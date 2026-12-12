import { shipporiMincho } from "../fonts";

type SectionHeadingProps = {
  number: string;
  title: string;
  subtitle: string;
};

export default function SectionHeading({
  number,
  title,
  subtitle,
}: SectionHeadingProps) {
  return (
    <div className="section-heading reveal">
      <p className="eyebrow">{number} — {title.toUpperCase()}</p>

      <h2 className={shipporiMincho.className}>
        {title}<span>.</span>
      </h2>

      <p className="section-subtitle">{subtitle}</p>
    </div>
  );
}
