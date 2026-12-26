import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { permissionLabel } from '../config/permissions';
import useServerData from '../hooks/useServerData';
import useSession from '../hooks/useSession';
import useTheme from '../hooks/useTheme';
import { countOf } from '../lib/content';
import { THEMES } from '../lib/theme';
import { loadAccount } from '../services/statsService';
import { signOut } from '../services/session';
import { VideoCard } from './Cards';
import ModelSelector from './ModelSelector';
import {
  ErrorPage, LoadingPage, Page, PageHeader,
} from './Page';
import PasswordModal from './PasswordModal';
import Segmented from './Segmented';

function Appearance() {
  const { choice, setTheme } = useTheme();
  return (
    <section className="section">
      <h2>Appearance</h2>
      <Segmented label="Appearance" options={THEMES} value={choice} onChange={setTheme} />
    </section>
  );
}

function EngagementModel() {
  return (
    <section className="section">
      <h2>Engagement model</h2>
      <ModelSelector />
      <p className="model-link"><Link to="/engagement-monitor">Try the model on your camera</Link></p>
    </section>
  );
}

function GuestAccount() {
  return (
    <Page>
      <PageHeader title="Guest" meta="Guests share one account, so nothing about them is saved.">
        <Link to="/register" className="button primary" onClick={() => signOut().catch(() => {})}>Create an account</Link>
      </PageHeader>
      <Appearance />
      <EngagementModel />
    </Page>
  );
}

const formatWatchTime = (seconds) =>
  (seconds < 3600 ? `${Math.round(seconds / 60)}m` : `${(seconds / 3600).toFixed(1)}h`);

function MemberAccount({ user }) {
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const { data, error, retry } = useServerData(loadAccount, 'library');

  if (error) return <ErrorPage title="My account" error={error.message} onRetry={retry} />;
  if (!data) return <LoadingPage message="Loading your account" />;

  const stats = [
    [formatWatchTime(data.watchSeconds), 'Watch time'],
    [data.watchedCount, 'Videos watched'],
    [data.activeDay || '–', 'Most active day'],
    [data.favoriteSubject || '–', 'Favorite subject'],
    [data.myVideoCount, 'My videos'],
    [data.myPlaylists.length, 'My playlists'],
    [data.videoCount, 'Videos you can watch'],
    [data.playlistCount, 'Playlists you can open'],
  ];

  return (
    <Page>
      <PageHeader title={`${user.first_name} ${user.last_name}`.trim()} meta={user.email}>
        <button type="button" className="button" onClick={() => setIsChangingPassword(true)}><KeyRound aria-hidden />Change password</button>
      </PageHeader>
      {isChangingPassword && <PasswordModal onClose={() => setIsChangingPassword(false)} />}

      <dl className="stats">
        {stats.map(([value, label]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>

      {data.recentVideos.length > 0 && (
        <section className="section">
          <h2>Recently watched</h2>
          <div className="grid">
            {data.recentVideos.map((video) => <VideoCard key={video.external_id} video={video} />)}
          </div>
        </section>
      )}

      {data.myPlaylists.length > 0 && (
        <section className="section">
          <h2>My playlists</h2>
          <ul className="rows">
            {data.myPlaylists.map((playlist) => (
              <li className="row" key={playlist.playlist_id}>
                <div className="row-text">
                  <Link to={`/playlist/${playlist.playlist_id}`}><bdi>{playlist.playlist_name}</bdi></Link>
                </div>
                <span className="muted">{countOf(playlist.playlist_items.length, 'video')}</span>
                <span className="muted">{permissionLabel(playlist.playlist_permission)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Appearance />
      <EngagementModel />
    </Page>
  );
}

function MyAccount() {
  const { user, isGuest } = useSession();
  return isGuest ? <GuestAccount /> : <MemberAccount user={user} />;
}

export default MyAccount;
