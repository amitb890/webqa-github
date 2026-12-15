// A two-column row: picture on one side, text (children) on the other. `flip` swaps the sides.
import Img from './Img';

type Props = { image: string; alt: string; flip?: boolean; frame?: boolean; children: React.ReactNode };

export default function Split({ image, alt, flip = false, frame = true, children }: Props) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
      <div className={flip ? 'md:order-2' : undefined}>
        <div className={frame ? 'card overflow-hidden p-2 md:p-3' : undefined}>
          <Img src={image} alt={alt} sizes="(min-width: 48rem) 45vw, 100vw" className={`h-auto w-full${frame ? ' rounded-lg' : ''}`} zoomable />
        </div>
      </div>
      <div>{children}</div>
    </div>
  );
}
