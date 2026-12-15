// Contact form on the About page.
// TODO backend: posts to /contact, which version 2 does not provide yet (same as the Astro site).
import './contact.css';

export default function ContactForm() {
  return (
    <form className="grid gap-5 sm:grid-cols-2" action="/contact" method="post">
      <label className="field">Name <span className="hint">Optional</span><input type="text" name="name" autoComplete="name" /></label>
      <label className="field">Email <span className="hint">Required</span><input type="email" name="email" autoComplete="email" required /></label>
      <label className="field sm:col-span-2">Subject <span className="hint">Optional</span><input type="text" name="subject" /></label>
      <label className="field sm:col-span-2">Message <span className="hint">Required</span><textarea name="message" rows={5} required /></label>
      <div className="sm:col-span-2"><button type="submit" className="btn btn-primary">Send message</button></div>
    </form>
  );
}
