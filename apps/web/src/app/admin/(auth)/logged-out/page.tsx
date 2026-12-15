// Shown after "Log out". TODO backend: the server ends the admin session before showing this page.
import Link from 'next/link';

export const metadata = { title: 'Logged out' };

export default function AdminLoggedOut() {
  return (
    <div className="text-center">
      <h1 className="text-2xl">You have logged out</h1>
      <p className="mt-2 text-body">Your admin session has ended. Close this tab if you are on a shared computer.</p>
      <div className="mt-6 flex flex-col gap-3">
        <Link href="/admin/login" className="btn btn-primary">Log in again</Link>
        {/* A full page load, so the admin dark theme on <html> does not carry over. */}
        <a href="/" className="btn btn-outline">Go to the website</a>
      </div>
    </div>
  );
}
