import './globals.css';
import { cookies } from 'next/headers';
import Shell from '../components/Shell';
import { who } from '../lib/user';
import { navCounts } from '../lib/counts';

export const metadata = { title: 'TPC Hub', description: 'The Premier Connection internal hub', icons: { icon: '/brand/P-sage.png' } };
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#1C1B19' };

export default async function Root({ children }) {
  const authed = !!(await cookies()).get('tpc_session'), user = await who();
  const counts = authed ? await navCounts(user).catch(() => ({})) : {};
  return (
    <html lang="en"><body>
      {authed ? <Shell user={user} counts={counts}>{children}</Shell> : children}
    </body></html>
  );
}
