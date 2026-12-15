import Link from 'next/link';
import { SIGNUP_URL } from '@/lib/site';

export default function ArticlesCta() {
  return (
    <section className="section pt-0">
      <div className="container-x">
        <div className="art-cta">
          <h2>Wondering why your content isn&apos;t showing up on the SERPs?</h2>
          <Link href={SIGNUP_URL} className="btn btn-primary">Sign Up Free</Link>
        </div>
      </div>
    </section>
  );
}
