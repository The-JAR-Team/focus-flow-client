import { useState } from 'react';
import YouTube from 'react-youtube';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import useServerData from '../hooks/useServerData';
import { formatTimestamp, shortLength } from '../lib/content';
import { extractVideoId } from '../lib/youtube';
import { addVideo, listMyPlaylists } from '../services/libraryService';
import { Page, PageHeader } from './Page';

const EMPTY = { link: '', title: '', length: '', subject: '', uploadBy: '', description: '' };

const AddVideo = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(EMPTY);
  const [selected, setSelected] = useState(() => {
    const preset = Number(searchParams.get('playlist'));
    return preset ? [preset] : [];
  });
  const [search, setSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const { data: playlists, error: playlistsError } = useServerData(listMyPlaylists, 'library');

  const videoId = extractVideoId(form.link);
  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  // Details belong to one video, so a different link starts over.
  const changeLink = (e) => {
    const link = e.target.value;
    setForm((previous) => (extractVideoId(link) === extractVideoId(previous.link)
      ? { ...previous, link }
      : { ...previous, link, title: '', length: '', uploadBy: '' }));
  };

  const readDetails = ({ target }) => {
    const { title, author } = target.getVideoData();
    const seconds = target.getDuration();
    setForm((previous) => ({
      ...previous,
      title: previous.title || title || '',
      uploadBy: previous.uploadBy || author || '',
      length: seconds ? formatTimestamp(seconds) : previous.length,
    }));
  };

  const togglePlaylist = (id) => setSelected((ids) =>
    (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!videoId) {
      toast.error('That is not a valid YouTube link or video ID.');
      return;
    }
    setIsSaving(true);
    try {
      const names = (playlists || []).filter((p) => selected.includes(p.playlist_id)).map((p) => p.playlist_name);
      await addVideo({
        video_id: videoId,
        video_name: form.title.trim(),
        subject: form.subject.trim(),
        description: form.description.trim(),
        length: form.length,
        uploadby: form.uploadBy.trim(),
      }, names);
      toast.success(`Video added to ${names.join(', ') || 'My videos'}. Its quiz and summary are being made.`);
      navigate(selected.length === 1 ? `/playlist/${selected[0]}` : '/dashboard');
    } catch (error) {
      toast.error(error.message);
      setIsSaving(false);
    }
  };

  const matches = (playlists || []).filter((p) =>
    p.playlist_name.toLowerCase().includes(search.toLowerCase()));

  return (
    <Page narrow>
      <PageHeader title="Add a video" back={{ to: '/dashboard', label: 'Dashboard' }} />
      <form onSubmit={handleSubmit} className="form">
        <div className="field">
          <label htmlFor="videoId">YouTube link or video ID</label>
          <input type="text" id="videoId" className="input" value={form.link} onChange={changeLink} placeholder="https://www.youtube.com/watch?v=..." autoComplete="off" required />
          {form.link && !videoId && <p className="muted error-text">This is not a YouTube link or video ID.</p>}
        </div>
        {videoId && (
          <div className="field">
            <div className="video-frame">
              <YouTube
                videoId={videoId}
                opts={{ playerVars: { controls: 1 } }}
                onReady={readDetails}
                onStateChange={readDetails}
                onError={() => toast.error('YouTube cannot play this video here. It may be private or not embeddable.')}
              />
            </div>
            {form.length && <p className="muted">Length {shortLength(form.length)}</p>}
          </div>
        )}

        <div className="field">
          <label htmlFor="title">Title</label>
          <input type="text" id="title" className="input" value={form.title} onChange={change('title')} placeholder="Filled in from YouTube" required />
        </div>
        <div className="field-pair">
          <div className="field">
            <label htmlFor="subject">Subject</label>
            <input type="text" id="subject" className="input" value={form.subject} onChange={change('subject')} placeholder="For example, Mathematics" required />
          </div>
          <div className="field">
            <label htmlFor="uploadby">Channel or lecturer (optional)</label>
            <input type="text" id="uploadby" className="input" value={form.uploadBy} onChange={change('uploadBy')} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="description">Description (optional)</label>
          <textarea id="description" className="input" value={form.description} onChange={change('description')} rows="3" />
        </div>

        <fieldset className="field">
          <legend>Playlists</legend>
          {playlistsError && <p className="notice problem">Your playlists could not be loaded. {playlistsError.message}</p>}
          <p className="muted">
            {playlists?.length === 0
              ? 'You have no playlists yet. The video will be in My videos.'
              : 'Without a playlist, the video goes to My videos.'}
          </p>
          {playlists?.length > 8 && (
            <input type="search" className="input" aria-label="Search your playlists" placeholder="Search your playlists" value={search} onChange={(e) => setSearch(e.target.value)} />
          )}
          <div className="playlist-choices">
            {matches.map((playlist) => (
              <label key={playlist.playlist_id} className="checkbox">
                <input type="checkbox" checked={selected.includes(playlist.playlist_id)} onChange={() => togglePlaylist(playlist.playlist_id)} />
                {playlist.playlist_name}
              </label>
            ))}
            {search && matches.length === 0 && <p className="muted">No playlists match your search.</p>}
          </div>
        </fieldset>

        <div><button type="submit" className="button primary" disabled={isSaving}>Add video</button></div>
      </form>
    </Page>
  );
};

export default AddVideo;
