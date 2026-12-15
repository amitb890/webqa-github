// The blue call-to-action band near the bottom of a page.
import Img from './Img';
import { SIGNUP_URL } from '@/lib/site';

type Props = { title: string; text?: string; cta?: string; href?: string; image?: string };

export default function CtaBand({ title, text, cta = 'Sign Up Free', href = SIGNUP_URL, image }: Props) {
  return (
    <section className="section pt-0">
      <div className="container-x">
        <div className="relative grid overflow-hidden rounded-3xl bg-brand-500 text-white md:grid-cols-[1.2fr_1fr]">
          <div className="p-8 md:p-12 lg:p-14">
            <h2 className="h-sub max-w-xl text-white">{title}</h2>
            {text && <p className="mt-3 max-w-lg text-white/85">{text}</p>}
            <a href={href} className="btn btn-white mt-7">{cta}</a>
          </div>
          {image && <Img src={image} alt="" sizes="(min-width: 48rem) 40vw, 100vw" className="h-56 w-full object-cover md:h-full" />}
        </div>
      </div>
    </section>
  );
}
