type TagsProps = {
  items: string[];
};

export default function Tags({ items }: TagsProps) {
  return (
    <ul className="tech-tags">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
