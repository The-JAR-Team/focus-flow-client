import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import useContent, { useContentLanguage } from '../hooks/useContent';
import useServerData from '../hooks/useServerData';
import { formatRange, shortLength } from '../lib/content';
import { playlistSummaryText, videoSummaryText } from '../lib/summaryText';
import { getPlaylistById } from '../services/libraryService';
import ContentStatus from './ContentStatus';
import LanguagePicker from './LanguagePicker';
import {
  ErrorPage, LoadingPage, Page, PageHeader,
} from './Page';

const TEXT = {
  English: {
    title: 'All summaries', copyAll: 'Copy all', copy: 'Copy', points: 'Key points',
  },
  Hebrew: {
    title: 'כל הסיכומים', copyAll: 'העתקת הכול', copy: 'העתקה', points: 'נקודות מרכזיות',
  },
};

const copy = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard.');
  } catch {
    toast.error('The browser did not allow copying.');
  }
};

const detailsOf = (video) => [video.subject, shortLength(video.length)].filter(Boolean).join(' · ');

function VideoSummary({ video, language, onLoad, sectionRef }) {
  const text = TEXT[language];
  const content = useContent('summary', video.external_id, language);
  const summary = content.content;
  useEffect(() => {
    onLoad(video.playlist_item_id, summary);
  }, [onLoad, video, summary]);

  return (
    <article className="video-summary" ref={sectionRef}>
      <div className="section-header">
        <div>
          <h2><bdi>{video.video_name}</bdi></h2>
          <p className="muted"><bdi>{detailsOf(video)}</bdi></p>
        </div>
        {summary && (
          <button type="button" className="button small" onClick={() => copy(videoSummaryText(video, summary))}>
            <Copy aria-hidden />
            {text.copy}
          </button>
        )}
      </div>
      <div dir="ltr"><ContentStatus content={content} noun="summary" /></div>
      {summary?.summary.Subject.map((subject, index) => (
        <section key={index} className="subject">
          <span className="time" dir="ltr">{formatRange(subject.subject_start_time, subject.subject_end_time)}</span>
          <h3>{subject.subject_title}</h3>
          <p>{subject.subject_overall_summary}</p>
          {subject.description && <p>{subject.description}</p>}
          <h4>{text.points}</h4>
          <ul className="points">
            {(subject.sub_summaries || []).flatMap((group) => group.properties || []).map((point, pointIndex) => (
              <li key={pointIndex}>
                <span className="time" dir="ltr">{formatRange(point.source_start_time, point.source_end_time)}</span>
                <span>{point.summary_text}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}

const PlaylistSummaryView = () => {
  const { playlistId } = useParams();
  const [language, setLanguage] = useContentLanguage();
  const [summaries, setSummaries] = useState({}); // by playlist_item_id, as they arrive
  const sections = useRef({});

  const load = useCallback(() => getPlaylistById(playlistId), [playlistId]);
  const { data: playlist, error, isLoading } = useServerData(load);
  const handleLoad = useCallback((id, summary) => {
    setSummaries((previous) => ({ ...previous, [id]: summary }));
  }, []);

  if (isLoading) return <LoadingPage message="Loading summaries" />;
  if (!playlist) {
    return <ErrorPage title="Playlist not found" error={error ? error.message : 'It may have been deleted, or it is private.'} back={{ to: '/dashboard', label: 'Dashboard' }} />;
  }

  const text = TEXT[language];
  const videos = playlist.playlist_items;
  const ready = videos
    .map((video) => ({ video, summary: summaries[video.playlist_item_id] }))
    .filter(({ summary }) => summary);

  return (
    <Page narrow dir={language === 'Hebrew' ? 'rtl' : 'ltr'}>
      <PageHeader title={text.title} back={{ to: `/playlist/${playlistId}`, label: playlist.playlist_name }}>
        <LanguagePicker value={language} onChange={setLanguage} />
        {ready.length > 0 && (
          <button type="button" className="button" onClick={() => copy(playlistSummaryText(playlist, language, ready))}>
            <Copy aria-hidden />
            {text.copyAll}{ready.length < videos.length && ` (${ready.length}/${videos.length})`}
          </button>
        )}
      </PageHeader>

      {videos.length === 0 && <p className="empty">This playlist is empty.</p>}
      {videos.length > 1 && (
        <ol className="contents">
          {videos.map((video) => (
            <li key={video.playlist_item_id}>
              <button type="button" onClick={() => sections.current[video.playlist_item_id].scrollIntoView({ behavior: 'smooth' })}>
                <bdi>{video.video_name}</bdi>
              </button>
              <span className="muted"><bdi>{detailsOf(video)}</bdi></span>
            </li>
          ))}
        </ol>
      )}

      {videos.map((video) => (
        <VideoSummary
          key={video.playlist_item_id}
          video={video}
          language={language}
          onLoad={handleLoad}
          sectionRef={(element) => { sections.current[video.playlist_item_id] = element; }}
        />
      ))}
    </Page>
  );
};

export default PlaylistSummaryView;
