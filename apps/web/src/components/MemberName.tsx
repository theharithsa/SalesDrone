/** Decoration for a visible member name only, never a lead identity or account photo. */
export default function MemberName({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  const letters = [words[0], words.length > 1 ? words.at(-1) : '']
    .map(word => Array.from(word || '')[0]).join('').toUpperCase();
  return (
    <span className="table-member" title={name}>
      <span className="member-monogram" aria-hidden="true">{letters}</span>
      <span>{name}</span>
    </span>
  );
}
