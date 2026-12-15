// Shell for the admin login and logged-out pages: no menu, no banner (nobody is signed in).
import Img from '@/components/ui/Img';

export default function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <div className="card auth-card">
        <div className="mb-6 flex items-center justify-center gap-2">
          <Img src="webQA_logo.png" alt="WebQA" width={123} height={24} eager className="admin-logo" />
        </div>
        {children}
      </div>
    </main>
  );
}
