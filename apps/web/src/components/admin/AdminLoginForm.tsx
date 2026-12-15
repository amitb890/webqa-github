'use client';
// The admin login form. Preview only: any username and password open the dashboard (sample data) until login is
// connected. TODO backend: replace the submit handler with a server action that checks the admin account.
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginForm() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({ user: '', pw: '' });
  const userRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const user = userRef.current!.value.trim() ? '' : 'Enter your username.';
    const pw = pwRef.current!.value ? '' : 'Enter your password.';
    setErrors({ user, pw });
    if (user) userRef.current!.focus();
    else if (pw) pwRef.current!.focus();
    else router.push('/admin');
  }

  return (
    <form className="space-y-4" method="post" action="/admin/login" noValidate onSubmit={submit}>
      <div className="auth-field">
        <label className="admin-label" htmlFor="admin-username">Username</label>
        <input ref={userRef} id="admin-username" name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required aria-invalid={!!errors.user} />
        <p className="auth-error" hidden={!errors.user}>{errors.user}</p>
      </div>
      <div className="auth-field">
        <label className="admin-label" htmlFor="admin-password">Password</label>
        <div className="relative">
          <input ref={pwRef} id="admin-password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required className="pr-12" aria-invalid={!!errors.pw} />
          <button type="button" className="auth-eye" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
          </button>
        </div>
        <p className="auth-error" hidden={!errors.pw}>{errors.pw}</p>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="remember" className="h-4 w-4 accent-brand-600" /> Keep me logged in on this device</label>
      <button type="submit" className="btn btn-primary w-full">Log in</button>
    </form>
  );
}
