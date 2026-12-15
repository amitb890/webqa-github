// A section title with an optional lead paragraph. `as` picks the heading level.
type Props = { title: string; lead?: string; as?: 'h1' | 'h2'; align?: 'center' | 'left'; className?: string };

export default function SectionHead({ title, lead, as: Tag = 'h2', align = 'center', className = '' }: Props) {
  return (
    <div className={`${align === 'center' ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'} ${className}`.trim()}>
      <Tag className="h-section">{title}</Tag>
      {lead && <p className="lead mt-4">{lead}</p>}
    </div>
  );
}
