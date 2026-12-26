// Pure logic for the playlists and videos the server lists.
import { parseTimestamp } from './content.js';

export const GENERIC = 'generic'; // holds videos added without a playlist

/**
 * The server lists what a user can see without playlists that are still empty.
 * Those are only in the list of the user's own playlists.
 */
export const buildLibrary = (accessible, own, user) => {
  const known = new Set(accessible.map((p) => p.playlist_id));
  const empty = own.filter((p) => !known.has(p.playlist_id)).map((p) => ({
    playlist_id: p.playlist_id,
    playlist_name: p.playlist_name,
    playlist_permission: p.permission,
    playlist_owner_id: user.user_id,
    playlist_owner_name: `${user.first_name} ${user.last_name}`.trim(),
    playlist_items: [],
  }));
  return {
    playlists: [...accessible, ...empty].map((playlist) => ({
      ...playlist,
      playlist_items: playlist.playlist_items.map((item) => ({
        ...item,
        watch_item: item.watch_item && { ...item.watch_item, duration: parseTimestamp(item.length) || 0 },
      })),
    })),
  };
};

/** Every video once, with the playlists it appears in. */
export const listVideos = (library) => {
  const videos = new Map();
  library.playlists.forEach((playlist) => {
    playlist.playlist_items.forEach((item) => {
      const known = videos.get(item.external_id);
      const entry = known || { ...item, video_ids: [], playlists: [] };
      if (!entry.video_ids.includes(item.video_id)) entry.video_ids.push(item.video_id);
      entry.playlists.push({
        playlist_id: playlist.playlist_id,
        playlist_name: playlist.playlist_name,
        playlist_owner_id: playlist.playlist_owner_id,
      });
      if (!known) videos.set(item.external_id, entry);
    });
  });
  return [...videos.values()];
};

/** Accepts either the database id or the YouTube id. */
export const findVideo = (library, id) => {
  const wanted = String(id);
  const videos = listVideos(library);
  return videos.find((v) => v.external_id === wanted)
    || videos.find((v) => v.video_ids.some((videoId) => String(videoId) === wanted))
    || null;
};
