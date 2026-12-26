// The user's groups of playlists and videos. "favorites" is the one behind the stars.
import { listVideos } from '../lib/library';
import { announce, cached } from './changes';
import { ApiError, request } from './http';
import { loadLibrary } from './libraryService';
import { isGuest } from './session';

export const FAVORITES = 'favorites';

const loadGroups = cached('groups', async () => (isGuest() ? [] : (await request('GET', '/group')).groups));

/** Groups with full playlist and video objects. */
export const fetchGroups = async () => {
  const [groups, library] = await Promise.all([loadGroups(), loadLibrary()]);
  const videos = listVideos(library);
  return groups.map((group) => ({
    ...group,
    playlists: group.playlists
      .map(({ playlist_id: id }) => library.playlists.find((p) => p.playlist_id === id)).filter(Boolean),
    videos: group.videos
      .map(({ video_id: id }) => videos.find((v) => v.video_ids.includes(id))).filter(Boolean)
      .map((video) => ({ ...video, group_item_id: group.videos.find((v) => video.video_ids.includes(v.video_id)).video_id })),
  }));
};

export const fetchFavoriteIds = async () =>
  (await loadGroups()).find((g) => g.group_name === FAVORITES)?.playlists.map((p) => p.playlist_id) || [];

export const createGroup = async (name, description = '') => {
  if (!name.trim()) throw new ApiError('Please enter a group name.');
  // The server deletes groups by an address with their name in it.
  if (name.includes('/')) throw new ApiError('A group name cannot contain "/".');
  await request('POST', '/group', { body: { group_name: name.trim(), description: description.trim() } });
  announce('groups');
};

export const deleteGroup = async (groupName) => {
  await request('DELETE', `/group/${encodeURIComponent(groupName)}`);
  announce('groups');
};

/** itemId is a playlist_id or a video_id. Adding to a group that does not exist creates it. */
export const addItemToGroup = async (groupName, itemType, itemId) => {
  try {
    await request('POST', '/group/items', { body: { group_name: groupName, item_type: itemType, item_id: itemId } });
  } catch (error) {
    if (error.status === 409) throw new ApiError(`That ${itemType} is already in this group.`, 409);
    throw error;
  }
  announce('groups');
};

export const removeItemFromGroup = async (groupName, itemType, itemId) => {
  await request('DELETE', '/group/items', { body: { group_name: groupName, item_type: itemType, item_id: itemId } });
  announce('groups');
};
