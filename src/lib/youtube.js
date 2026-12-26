const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id from a YouTube link of any common shape, or a bare id. Empty if neither. */
export const extractVideoId = (input) => {
  const text = input.trim();
  if (VIDEO_ID.test(text)) return text;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return '';
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const path = url.pathname.split('/').filter(Boolean);
  let id = '';
  if (host === 'youtu.be') [id] = path;
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v')
      || (['shorts', 'embed', 'live', 'v'].includes(path[0]) ? path[1] : '');
  }
  return VIDEO_ID.test(id || '') ? id : '';
};
