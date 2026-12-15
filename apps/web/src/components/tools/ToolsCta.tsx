// The call to action at the bottom of /tools and of every tool page.
import Link from 'next/link';
import Img from '@/components/ui/Img';
import { SIGNUP_URL } from '@/lib/site';

export default function ToolsCta() {
  return (
    <section className="section pt-0">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-100 via-brand-50 to-teal-soft px-6 py-16 text-center md:py-20">
          <Img src="home/w.png" alt="" width={300} className="pointer-events-none absolute -bottom-10 left-6 w-64 opacity-60" />
          <h2 className="h-section relative mx-auto max-w-2xl">Think your site is flawless? Test it with WebQA for hidden issues.</h2>
          <Link href={SIGNUP_URL} className="btn btn-primary relative mt-8">Sign up free</Link>
        </div>
      </div>
    </section>
  );
}
