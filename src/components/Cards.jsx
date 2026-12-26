import { Link } from 'react-router-dom';
import { countOf, shortLength } from '../lib/content';
import { watchedFraction } from '../lib/stats';
import FavoritesStar from './FavoritesStar';
import Thumbnail from './Thumbnail';

/** Links to what a video comes with, besides the video itself. */
export function ContentLinks({ videoId, className }) {
  return (
    <>
      <Link to={`/trivia/${videoId}`} className={className}>Quiz</Link>
      <Link to={`/trivia/${videoId}/summary`} className={className}>Summary</Link>
    </>
  );
}

function WatchProgress({ watchItem }) {
  const fraction = watchedFraction(watchItem);
  if (!fraction) return null;
  const label = `${Math.round(fraction * 100)}% watched`;
  return (
    <div className="watch-progress" role="img" aria-label={label} title={label}>
      <div style={{ width: `${fraction * 100}%` }} />
    </div>
  );
}

/** Children go under the details: links or actions for this video. */
export function VideoCard({ video, to = `/video/${video.external_id}`, isHighlighted, cardRef, children }) {
  return (
    <article className={`card ${isHighlighted ? 'highlighted' : ''}`} ref={cardRef}>
      <div className="cover">
        <Thumbnail videoId={video.external_id} />
        {video.length && <span className="cover-label">{shortLength(video.length)}</span>}
        <WatchProgress watchItem={video.watch_item} />
      </div>
      <h3><Link to={to} className="card-link"><bdi>{video.video_name}</bdi></Link></h3>
      {video.subject && <p className="muted">{video.subject}</p>}
      {children && <div className="card-links">{children}</div>}
    </article>
  );
}

export function PlaylistCard({ playlist }) {
  const [first] = playlist.playlist_items;
  return (
    <article className="card playlist">
      <div className="cover">
        {first ? <Thumbnail videoId={first.external_id} /> : <div className="thumbnail" />}
        <span className="cover-label">{countOf(playlist.playlist_items.length, 'video')}</span>
      </div>
      <div className="card-title">
        <h3><Link to={`/playlist/${playlist.playlist_id}`} className="card-link"><bdi>{playlist.playlist_name}</bdi></Link></h3>
        <FavoritesStar playlistId={playlist.playlist_id} />
      </div>
      <p className="muted">{playlist.playlist_owner_name}</p>
    </article>
  );
}
