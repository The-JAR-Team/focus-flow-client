import { useState } from 'react';
import {
  Check, ChevronDown, Plus, RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import useServerData from '../hooks/useServerData';
import useSession from '../hooks/useSession';
import { isInProgress } from '../lib/stats';
import { announce } from '../services/changes';
import { FAVORITES, fetchGroups } from '../services/groupService';
import { getSettings, saveSettings } from '../services/localSettings';
import { loadDashboard } from '../services/statsService';
import { ContentLinks, PlaylistCard, VideoCard } from './Cards';
import {
  ErrorPage, LoadingPage, Page, PageHeader,
} from './Page';

const titleOf = (groupName) => (groupName === FAVORITES ? 'Favorites' : groupName);

function Section({ title, count, action, children }) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <section className="section">
      <div className="section-header">
        <h2>
          <button type="button" className="collapse" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen}>
            {title}
            {count > 0 && <span className="muted">{count}</span>}
            <ChevronDown aria-hidden />
          </button>
        </h2>
        {action}
      </div>
      {isOpen && children}
    </section>
  );
}

const loadAll = async () => {
  const [dashboard, groups] = await Promise.all([loadDashboard(), fetchGroups()]);
  return { ...dashboard, groups };
};

const refresh = () => {
  announce('groups');
  announce('library');
};

function Dashboard() {
  const { user, isGuest } = useSession();
  const { data, error, isLoading, retry } = useServerData(loadAll, 'library groups');
  const [shownGroups, setShownGroups] = useState(() => getSettings().shownGroups || [FAVORITES]);

  const toggleGroup = (name) => {
    const next = shownGroups.includes(name)
      ? shownGroups.filter((shown) => shown !== name)
      : [...shownGroups, name];
    setShownGroups(next);
    saveSettings({ shownGroups: next });
  };

  if (error) {
    return <ErrorPage title="Dashboard" error={error.message} onRetry={retry} />;
  }
  if (!data) return <LoadingPage message="Loading your dashboard" />;

  const unfinished = data.recentVideos.filter((v) => isInProgress(v.watch_item)).slice(0, 4);
  const groups = data.groups.filter((group) => group.playlists.length + group.videos.length > 0);
  const playlistCards = (playlists) =>
    playlists.map((p) => <PlaylistCard key={p.playlist_id} playlist={p} />);
  const videoCards = (videos) => videos.map((v) => (
    <VideoCard key={v.external_id} video={v}>
      <ContentLinks videoId={v.external_id} />
    </VideoCard>
  ));

  return (
    <Page>
      <PageHeader title={isGuest ? 'Welcome' : `Hello ${user.first_name} ${user.last_name}`.trim()}>
        <button type="button" className="icon-button" onClick={refresh} disabled={isLoading} aria-label="Refresh" title="Refresh"><RefreshCw aria-hidden /></button>
      </PageHeader>
      {isGuest && (
        <p className="notice">
          You are here as a guest. Watch, take quizzes and read summaries as you like; nothing is saved.
        </p>
      )}

      {groups.length > 0 && (
        <div className="chips" role="group" aria-label="Groups to show">
          <span className="muted">Show groups</span>
          {groups.map(({ group_id: id, group_name: name }) => (
            <button key={id} type="button" className="chip" aria-pressed={shownGroups.includes(name)} onClick={() => toggleGroup(name)}>
              {shownGroups.includes(name) && <Check aria-hidden />}
              {titleOf(name)}
            </button>
          ))}
        </div>
      )}

      {unfinished.length > 0 && (
        <Section title="Continue watching"><div className="grid">{videoCards(unfinished)}</div></Section>
      )}

      {groups.filter((group) => shownGroups.includes(group.group_name)).map((group) => (
        <Section key={group.group_id} title={titleOf(group.group_name)} count={group.playlists.length + group.videos.length}>
          <div className="grid">
            {playlistCards(group.playlists)}
            {videoCards(group.videos)}
          </div>
        </Section>
      ))}

      <Section title="Other playlists" count={data.otherPlaylists.length}>
        {data.otherPlaylists.length > 0
          ? <div className="grid">{playlistCards(data.otherPlaylists)}</div>
          : <p className="empty">Nobody has shared a playlist yet.</p>}
      </Section>

      {!isGuest && (
        <Section
          title="My playlists"
          count={data.myPlaylists.length}
          action={<Link to="/create-playlist" className="button small"><Plus aria-hidden />New playlist</Link>}
        >
          {data.myPlaylists.length > 0
            ? <div className="grid">{playlistCards(data.myPlaylists)}</div>
            : <p className="empty">You have no playlists yet.</p>}
        </Section>
      )}

      {!isGuest && (
        <Section
          title="My videos"
          count={data.myVideos.length}
          action={<Link to="/add-video" className="button small"><Plus aria-hidden />Add video</Link>}
        >
          {data.myVideos.length > 0
            ? <div className="grid">{videoCards(data.myVideos)}</div>
            : <p className="empty">Videos you add without choosing a playlist appear here.</p>}
        </Section>
      )}

      {data.otherVideos.length > 0 && (
        <Section title="Other videos" count={data.otherVideos.length}>
          <div className="grid">{videoCards(data.otherVideos)}</div>
        </Section>
      )}
    </Page>
  );
}

export default Dashboard;
