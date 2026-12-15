'use client';
// Login and sign-up pop-ups, the same two forms as the live site. Any link to /login or /register opens the
// matching pop-up (without JavaScript those links still go to the /login and /register pages).
// TODO accounts: send to the version 2 sign-in / sign-up endpoints. Checked here with the shared rules.
import { useEffect, useRef, useState } from 'react';
import Img from '@/components/ui/Img';

const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z';

type Field = { name: string; label: string; type: 'text' | 'email' | 'password'; placeholder: string; autoComplete: string; srLabel?: string };
type FormDef = { key: 'login' | 'register'; path: string; id: string; title: string; lead: string; submit: string; note: string; fields: Field[] };

const FORMS: FormDef[] = [
  {
    key: 'login', path: '/login', id: 'login', title: 'Login', lead: 'Enter your existing account details to Login', submit: 'Login',
    note: 'Login is not connected yet. It will work once the new backend is in place.',
    fields: [
      { name: 'email', label: 'Email', type: 'email', placeholder: 'Email', autoComplete: 'email' },
      { name: 'password', label: 'Password', type: 'password', placeholder: 'Password', autoComplete: 'current-password' },
    ],
  },
  {
    key: 'register', path: '/register', id: 'signup', title: 'Free Signup', lead: 'Get started - no credit card needed', submit: 'Sign up',
    note: 'Sign-up is not connected yet. It will work once the new backend is in place.',
    fields: [
      { name: 'name', label: 'Name', type: 'text', placeholder: 'Name', autoComplete: 'name' },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'Email address', autoComplete: 'email', srLabel: 'Email address' },
      { name: 'password', label: 'Password', type: 'password', placeholder: 'Password', autoComplete: 'new-password' },
      { name: 'password_confirmation', label: 'Confirm Password', type: 'password', placeholder: 'Confirm Password', autoComplete: 'new-password' },
    ],
  },
];

function check(f: Field, values: Record<string, string>): string {
  const value = (values[f.name] ?? '').trim();
  if (!value) return `${f.label} is required`;
  if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(value)) return 'Enter a valid email address';
  if (f.name === 'password_confirmation' && value !== values.password) return 'Passwords do not match';
  return '';
}

function AuthDialog({ def, dialogRef, other }: { def: FormDef; dialogRef: React.RefObject<HTMLDialogElement | null>; other: string }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState(false);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    const d = dialogRef.current!;
    // Closing the pop-up clears what was typed and any messages.
    const reset = () => { setValues({}); setErrors({}); setShown({}); setNote(false); };
    d.addEventListener('close', reset);
    return () => d.removeEventListener('close', reset);
  }, [dialogRef]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    let first: string | null = null;
    for (const f of def.fields) { next[f.name] = check(f, values); if (next[f.name] && !first) first = f.name; }
    setErrors(next);
    if (first) { inputs.current[first]?.focus(); setNote(false); return; }
    setNote(true);
  }

  const titleId = `${def.id}-title`;
  return (
    <dialog className="auth-dialog" id={`${def.id}-dialog`} aria-labelledby={titleId} ref={dialogRef}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <button type="button" className="auth-close" aria-label="Close" onClick={() => dialogRef.current?.close()}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <h2 id={titleId} className="text-3xl font-bold">{def.title}</h2>
      <p className="mt-2">{def.lead}</p>
      <form className="mt-6 grid gap-4" noValidate onSubmit={submit}>
        {def.fields.map((f) => {
          const id = `${def.id}-${f.name === 'password_confirmation' ? 'confirm' : f.name}`;
          const password = f.type === 'password';
          const input = (
            <input ref={(el) => { inputs.current[f.name] = el; }} id={id} name={f.name} type={password && shown[f.name] ? 'text' : f.type}
              placeholder={f.placeholder} autoComplete={f.autoComplete} className={password ? 'pr-12' : undefined}
              value={values[f.name] ?? ''} aria-invalid={errors[f.name] ? 'true' : 'false'}
              onChange={(e) => { setValues((v) => ({ ...v, [f.name]: e.target.value })); setErrors((x) => ({ ...x, [f.name]: '' })); }} />
          );
          return (
            <div className="auth-field" key={f.name}>
              <label className="sr-only" htmlFor={id}>{f.srLabel ?? f.label}</label>
              {password ? (
                <div className="relative">
                  {input}
                  <button type="button" className="auth-eye" aria-label={shown[f.name] ? 'Hide password' : 'Show password'} aria-pressed={shown[f.name] ? 'true' : 'false'}
                    onClick={() => setShown((s) => ({ ...s, [f.name]: !s[f.name] }))}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={EYE} /></svg>
                  </button>
                </div>
              ) : input}
              <p className="auth-error" hidden={!errors[f.name]}>{errors[f.name]}</p>
            </div>
          );
        })}
        <button type="submit" className="btn btn-primary w-full">{def.submit}</button>
        <p className="auth-note" hidden={!note}>{def.note}</p>
        {def.key === 'login' && <p className="text-center text-[0.9375rem]"><a href="/forgot-password" className="text-brand-600 hover:underline">Forgotten your password?</a></p>}
      </form>
      <p className="auth-or"><span>Or</span></p>
      <a href="/login/google" className="auth-google"><Img src="google.png" alt="" width={20} height={20} /> {def.key === 'login' ? 'Login with Google' : 'Sign up with Google'}</a>
      <p className="mt-6 text-center text-[0.9375rem]">
        {def.key === 'login' ? 'Need an account? ' : 'Already have an account? '}
        <a href={other} className="font-medium text-brand-600 hover:underline">{def.key === 'login' ? 'Sign up here' : 'Login here'}</a>
      </p>
    </dialog>
  );
}

export default function AuthModals() {
  const login = useRef<HTMLDialogElement>(null);
  const signup = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const byPath: Record<string, React.RefObject<HTMLDialogElement | null>> = { '/login': login, '/register': signup };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href="/login"], a[href="/register"]');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      [login, signup].forEach((r) => { if (r.current?.open) r.current.close(); });
      document.querySelector('.mobile-nav')?.removeAttribute('open');
      const d = byPath[link.getAttribute('href')!]?.current;
      if (!d) return;
      d.showModal();
      d.querySelector('input')?.focus();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return (
    <>
      <AuthDialog def={FORMS[0]} dialogRef={login} other="/register" />
      <AuthDialog def={FORMS[1]} dialogRef={signup} other="/login" />
    </>
  );
}
