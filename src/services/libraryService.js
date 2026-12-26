// Playlists and videos.
import { GENERIC, buildLibrary, findVideo as findIn } from '../lib/library';
import { announce, cached } from './changes';
import { ApiError, request } from './http';
import { getCurrentUser } from './session';

/** { playlists }: everything the user can see. */
export const loadLibrary = cached('library', async () => {
  const [accessible, own] = await Promise.all([
    request('GET', '/videos/accessible'), request('GET', '/playlists'),
  ]);
  return buildLibrary(accessible.playlists, own.playlists, getCurrentUser());
});

export const findVideo = async (id) => findIn(await loadLibrary(), id);

export const getPlaylistById = async (playlistId) =>
  (await loadLibrary()).playlists.find((p) => p.playlist_id === Number(playlistId)) || null;

export const listMyPlaylists = async () => (await loadLibrary()).playlists.filter((p) =>
  p.playlist_owner_id === getCurrentUser()?.user_id && p.playlist_name !== GENERIC);

const checkName = (name) => {
  const trimmed = name.trim();
  if (!trimmed) throw new ApiError('Please enter a playlist name.');
  if (trimmed.toLowerCase() === GENERIC) throw new ApiError(`"${GENERIC}" is reserved. Please pick another name.`);
  return trimmed;
};

/** Resolves to the new playlist's id. */
export const createPlaylist = async ({ name, permission }) => {
  const { playlist_id: id } = await request('POST', '/playlists', {
    body: { playlist_name: checkName(name), playlist_permission: permission },
  });
  announce('library');
  return id;
};

export const updatePlaylist = async (playlist, { name, permission }) => {
  const newName = checkName(name);
  try {
    if (permission !== playlist.playlist_permission) {
      await request('PUT', `/playlists/${playlist.playlist_id}/permission`, { body: { new_permission: permission } });
    }
    if (newName !== playlist.playlist_name) {
      await request('PUT', '/playlists/update_name', { body: { old_name: playlist.playlist_name, new_name: newName } });
    }
  } finally {
    announce('library'); // one of the two may have worked
  }
};

export const deletePlaylist = async (playlistId) => {
  await request('DELETE', `/playlists/${playlistId}`);
  announce('library');
};

export const removeVideoFromPlaylist = async (itemId) => {
  await request('POST', '/videos/remove_from_playlist', { body: { playlist_item_id: itemId } });
  announce('library');
};

/** The server starts making the quiz and the summary right away. */
export const addVideo = async (video, playlistNames) => {
  if (!video.length) {
    throw new ApiError('The length of the video is not known yet. Wait for the preview to load and try again.');
  }
  await request('POST', '/videos/upload', {
    body: { ...video, playlists: playlistNames.length ? playlistNames : [GENERIC] },
  });
  announce('library');
};

/** Who a playlist is shared with: [{ email, full_name }]. Only its owner may ask. */
export const fetchSubscribers = async (playlistId) =>
  (await request('GET', `/playlists/${playlistId}/subscribers`)).subscribers;

export const subscribeToPlaylist = (playlistId, email) =>
  request('POST', '/subscriptions/subscribe', { body: { playlist_id: playlistId, email } });

export const unsubscribeFromPlaylist = (playlistId, email) =>
  request('POST', '/subscriptions/unsubscribe', { body: { playlist_id: playlistId, email } });
