// Admin login. TODO backend: post to the server, check the admin account, start a session, limit failed attempts.
// Until then the form only checks the fields and opens the dashboard (sample data).
import AdminLoginForm from '@/components/admin/AdminLoginForm';

export const metadata = { title: 'Log in' };

export default function AdminLogin() {
  return (
    <>
      <h1 className="mb-6 text-center text-2xl">Log in to Webqa admin</h1>
      <AdminLoginForm />
    </>
  );
}
