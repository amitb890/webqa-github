// A list of short points, each with a small coloured dot. Used beside screenshots on feature pages.
const TONES = ['bg-brand-500', 'bg-teal-ink', 'bg-amber-ink', 'bg-green-ink'];

export default function Points({ items }: { items: ([string, string] | string)[] }) {
  return (
    <ul className="mt-6 grid gap-5">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <span className={`mt-2.5 h-2 w-2 flex-none rounded-full ${TONES[i % TONES.length]}`} aria-hidden="true" />
          {Array.isArray(it) ? <p><strong className="font-medium text-ink">{it[0]}</strong> — {it[1]}</p> : <p>{it}</p>}
        </li>
      ))}
    </ul>
  );
}
