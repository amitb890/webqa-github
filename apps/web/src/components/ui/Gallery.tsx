// A row of screenshots the visitor can swipe or scroll sideways. Pure CSS, no JavaScript.
import Img from './Img';

export default function Gallery({ images, alt }: { images: string[]; alt: string }) {
  return (
    <div className="card overflow-hidden p-2 md:p-3">
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth [scrollbar-width:thin]" tabIndex={0} role="group" aria-label={`${alt} screenshots`}>
        {images.map((im, i) => (
          <Img key={im} src={im} alt={`${alt}, screenshot ${i + 1} of ${images.length}`} sizes="(min-width: 48rem) 45vw, 100vw" className="h-auto w-full flex-none snap-center rounded-lg" zoomable />
        ))}
      </div>
      {images.length > 1 && <p className="px-2 pb-1 pt-2 text-center text-xs text-muted">{images.length} screenshots — scroll sideways to see more</p>}
    </div>
  );
}
