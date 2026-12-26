import { useCallback } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import useServerData from '../hooks/useServerData';
import { parseTimestamp } from '../lib/content';
import { findVideo, getPlaylistById } from '../services/libraryService';
import { fetchResumeTime } from '../services/watchService';
import { ContentLinks } from './Cards';
import {
  ErrorPage, LoadingPage, Page, PageHeader,
} from './Page';
import VideoPlayer from './VideoPlayer';

/** /video/:videoId and /playlist/:playlistId/video/:videoId, optionally ?t=seconds */
function VideoPlayerPage() {
  const { playlistId, videoId } = useParams();
  const [searchParams] = useSearchParams();

  const requested = Number(searchParams.get('t') ?? NaN);
  const startAt = requested >= 0 ? requested : null;

  const load = useCallback(async () => {
    const [video, playlist] = await Promise.all([
      findVideo(videoId), playlistId ? getPlaylistById(playlistId) : null,
    ]);
    if (!video) throw new Error('It may have been removed, or you cannot see it with this account.');
    const resumeTime = startAt === null
      ? await fetchResumeTime(video.external_id, parseTimestamp(video.length)) : 0;
    return { video, playlist, resumeTime };
  }, [playlistId, videoId, startAt]);
  const { data, error, isLoading } = useServerData(load);

  if (isLoading) return <LoadingPage message="Loading video" />;

  const playlist = data?.playlist;
  const back = playlist
    ? { to: `/playlist/${playlistId}`, label: playlist.playlist_name }
    : { to: '/dashboard', label: 'Dashboard' };
  if (error) return <ErrorPage title="Video not found" error={error.message} back={back} />;

  const { video, resumeTime } = data;
  const items = playlist?.playlist_items || [];
  const position = items.findIndex((item) => item.external_id === video.external_id);
  const next = position === -1 ? null : items[position + 1];

  return (
    <Page>
      <PageHeader title={video.video_name} back={back}>
        <ContentLinks videoId={video.external_id} className="button" />
        {next && (
          <Link to={`/playlist/${playlistId}/video/${next.external_id}`} title={next.video_name} className="button">
            Next video
            <ArrowRight aria-hidden />
          </Link>
        )}
      </PageHeader>
      <VideoPlayer
        key={`${video.external_id}-${startAt}`}
        video={video}
        startTime={startAt ?? resumeTime}
        isResumed={resumeTime > 0}
      />
    </Page>
  );
}

export default VideoPlayerPage;
