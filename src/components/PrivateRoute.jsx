import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import useSession from '../hooks/useSession';
import { signOut } from '../services/session';
import { LoadingPage, Page, PageHeader } from './Page';

/** Shows the routes inside to people who are signed in; with `needsAccount`, not to guests. */
function PrivateRoute({ needsAccount = false }) {
  const { status, isGuest } = useSession();
  const { pathname, search } = useLocation();

  if (status === 'checking') return <LoadingPage message="Signing in" />;
  if (status === 'signed-out') return <Navigate to="/" replace state={{ from: pathname + search }} />;
  if (needsAccount && isGuest) {
    return (
      <Page narrow>
        <PageHeader title="This needs an account" back={{ to: '/dashboard', label: 'Dashboard' }} />
        <p>Guests can watch videos, take quizzes and read summaries. To add videos and keep playlists and groups, create a free account.</p>
        <p className="button-row data-actions">
          <Link to="/register" className="button primary" onClick={() => signOut().catch(() => {})}>Create an account</Link>
        </p>
      </Page>
    );
  }
  return <Outlet />;
}

export default PrivateRoute;
