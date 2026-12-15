// Line icons for the support categories (keyed by the "icon" field in support-categories.json).
const paths: Record<string, string> = {
  rocket: 'M12 2c3 2.5 4.5 6 4.5 10l-1.5 4h-6l-1.5-4C7.5 8 9 4.5 12 2zM12 10.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5zM7.5 12 4.5 15.5 7 18l2-2M16.5 12l3 3.5L17 18l-2-2M10 19.5l2 2.5 2-2.5',
  card: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5zM3 10h18M6.5 15h4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.6-3.6 3.6-6 7.5-6s6.9 2.4 7.5 6',
  'user-plus': 'M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2.5 20.5c.6-3.6 3.6-6 7.5-6 1.7 0 3.2.4 4.4 1.2M18.5 14v6M15.5 17h6',
  wrench: 'M14.7 6.3a4 4 0 0 1 5.2 5.2l-2.3-.6-1.6 1.6.6 2.3a4 4 0 0 1-5.2-5.2L4 17l3 3 7.4-7.4M14.7 6.3l.6 2.3 1.6-1.6',
  question: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
};

export default function SupportIcon({ name, className }: { name: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name] ?? paths.question} />
    </svg>
  );
}
