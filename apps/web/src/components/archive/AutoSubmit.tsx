'use client';
// A <select> or number box that sends its form as soon as it changes ("Show rows", "Go to page").
export function AutoSubmitSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
