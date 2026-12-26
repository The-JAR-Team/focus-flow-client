import { useCallback, useState } from 'react';
import {
  FileText, Pencil, Plus, Trash2, Users,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PERMISSIONS, permissionLabel } from '../config/permissions';
import useServerData from '../hooks/useServerData';
import useSession from '../hooks/useSession';
import { countOf } from '../lib/content';
import { GENERIC } from '../lib/library';
import {
  deletePlaylist, getPlaylistById, removeVideoFromPlaylist, updatePlaylist,
} from '../services/libraryService';
import { ContentLinks, VideoCard } from './Cards';
import FavoritesStar from './FavoritesStar';
import {
  ErrorPage, LoadingPage, Page, PageHeader,
} from './Page';
import Segmented from './Segmented';
import ShareModal from './ShareModal';

const BACK = { to: '/dashboard', label: 'Dashboard' };

/** Resolves to whether it worked; failures are shown to the user. */
const attempt = async (action, success) => {
  try {
    await action();
    toast.success(success);
    return true;
  } catch (failure) {
    toast.error(failure.message);
    return false;
  }
};

function EditPlaylistForm({ playlist, onClose }) {
  const [name, setName] = useState(playlist.playlist_name);
  const [permission, setPermission] = useState(playlist.playlist_permission);
  const isUnchanged = name === playlist.playlist_name && permission === playlist.playlist_permission;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (await attempt(() => updatePlaylist(playlist, { name, permission }), 'Playlist updated.')) onClose();
  };

  return (
    <form className="form edit-playlist" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="playlist-name">Name</label>
        <input id="playlist-name" type="text" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={255} autoFocus required />
      </div>
      <div className="field">
        <span className="field-label">Who can see it</span>
        <Segmented label="Who can see it" options={PERMISSIONS} value={permission} onChange={setPermission} />
      </div>
      <div className="button-row">
        <button type="submit" className="button primary" disabled={isUnchanged || !name.trim()}>Save</button>
        <button type="button" className="button quiet" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

function PlaylistView() {
  const navigate = useNavigate();
  const { playlistId } = useParams();
  const { user, isGuest } = useSession();
  const [isEditing, setIsEditing] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const load = useCallback(() => getPlaylistById(playlistId), [playlistId]);
  const { data: playlist, error, isLoading, retry } = useServerData(load, 'library');

  if (error) return <ErrorPage title="Playlist" error={error.message} back={BACK} onRetry={retry} />;
  if (!playlist && isLoading) return <LoadingPage message="Loading playlist" />;
  if (!playlist) {
    return <ErrorPage title="Playlist not found" error="It may have been deleted, or it is private." back={BACK} />;
  }

  const videos = playlist.playlist_items;
  const isMine = !isGuest && playlist.playlist_owner_id === user.user_id;
  const canEdit = isMine && playlist.playlist_name !== GENERIC; // "Add video" needs that one

  const removePlaylist = async () => {
    if (!window.confirm(`Delete the playlist "${playlist.playlist_name}"? This cannot be undone.`)) return;
    if (await attempt(() => deletePlaylist(playlist.playlist_id), 'Playlist deleted.')) navigate('/dashboard');
  };
  const removeVideo = (video) => {
    if (!window.confirm(`Remove "${video.video_name}" from this playlist?`)) return;
    attempt(() => removeVideoFromPlaylist(video.playlist_item_id), 'Video removed.');
  };

  return (
    <Page>
      <PageHeader
        title={playlist.playlist_name}
        back={BACK}
        meta={[
          countOf(videos.length, 'video'), permissionLabel(playlist.playlist_permission), `By ${playlist.playlist_owner_name}`,
        ].join(' · ')}
      >
        <FavoritesStar playlistId={playlist.playlist_id} />
        {videos.length > 0 && (
          <Link to={`/playlist/${playlistId}/summaries`} className="button">
            <FileText aria-hidden />
            All summaries
          </Link>
        )}
        {canEdit && (
          <button type="button" className="button" onClick={() => setIsSharing(true)}>
            <Users aria-hidden />
            Share
          </button>
        )}
        {canEdit && !isEditing && (
          <button type="button" className="button" onClick={() => setIsEditing(true)}>
            <Pencil aria-hidden />
            Edit
          </button>
        )}
        {canEdit && (
          <button type="button" className="button danger" onClick={removePlaylist}>
            <Trash2 aria-hidden />
            Delete
          </button>
        )}
      </PageHeader>

      {isSharing && <ShareModal playlist={playlist} onClose={() => setIsSharing(false)} />}
      {isEditing && <EditPlaylistForm playlist={playlist} onClose={() => setIsEditing(false)} />}

      {videos.length === 0 && (
        <div className="empty">
          <p>This playlist is empty.</p>
          {isMine && (
            <Link to={`/add-video?playlist=${playlist.playlist_id}`} className="button small"><Plus aria-hidden />Add video</Link>
          )}
        </div>
      )}
      <div className="grid">
        {videos.map((video) => (
          <VideoCard key={video.playlist_item_id} video={video} to={`/playlist/${playlistId}/video/${video.external_id}`}>
            <ContentLinks videoId={video.external_id} />
            {isMine && (
              <button type="button" className="remove" onClick={() => removeVideo(video)} aria-label={`Remove ${video.video_name}`}>
                Remove
              </button>
            )}
          </VideoCard>
        ))}
      </div>
    </Page>
  );
}

export default PlaylistView;
