// The top block of a feature page: title and button on the left, product picture on the right.
import Img from './Img';
import { SIGNUP_URL } from '@/lib/site';

type Props = { title: string; text: string; cta?: string; href?: string; image: string; alt?: string };

export default function PageHero({ title, text, cta = 'Sign Up Free', href = SIGNUP_URL, image, alt = '' }: Props) {
  return (
    <section className="bg-white">
      <div className="container-x grid items-center gap-10 py-14 md:grid-cols-2 md:py-20 lg:gap-16">
        <div>
          <h1 className="h-display !text-[clamp(2rem,1.3rem+3vw,3.25rem)]">{title}</h1>
          <p className="lead mt-5 max-w-xl">{text}</p>
          <a href={href} className="btn btn-primary mt-8">{cta}</a>
        </div>
        <Img src={image} alt={alt} eager sizes="(min-width: 48rem) 45vw, 100vw" className="h-auto w-full" zoomable />
      </div>
    </section>
  );
}
