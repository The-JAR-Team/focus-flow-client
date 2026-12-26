// What the dashboard and the account page show.
import { GENERIC, listVideos } from '../lib/library';
import { favoriteSubject, mostActiveWeekday } from '../lib/stats';
import { loadLibrary } from './libraryService';
import { getCurrentUser } from './session';

const listWatched = (library) => listVideos(library)
  .filter((v) => v.watch_item?.current_time > 0)
  .sort((a, b) => new Date(b.watch_item.last_updated) - new Date(a.watch_item.last_updated));

const isNamed = (playlist) => playlist.playlist_name !== GENERIC;

export const loadAccount = async () => {
  const library = await loadLibrary();
  const user = getCurrentUser();
  const mine = library.playlists.filter((p) => p.playlist_owner_id === user.user_id);
  const watched = listWatched(library);
  return {
    videoCount: listVideos(library).length,
    playlistCount: library.playlists.filter(isNamed).length,
    myVideoCount: listVideos({ playlists: mine }).length,
    myPlaylists: mine.filter(isNamed),
    watchSeconds: watched.reduce((sum, v) => sum + v.watch_item.current_time, 0),
    watchedCount: watched.length,
    recentVideos: watched.slice(0, 8),
    activeDay: mostActiveWeekday(watched),
    favoriteSubject: favoriteSubject(watched),
  };
};

/** The dashboard's sections. */
export const loadDashboard = async () => {
  const library = await loadLibrary();
  const user = getCurrentUser();
  const isMine = (p) => p.playlist_owner_id === user.user_id;
  const generic = library.playlists.filter((p) => !isNamed(p));
  const named = library.playlists.filter(isNamed);
  return {
    recentVideos: listWatched(library),
    myPlaylists: named.filter(isMine),
    otherPlaylists: named.filter((p) => !isMine(p)),
    myVideos: generic.filter(isMine).flatMap((p) => p.playlist_items),
    otherVideos: generic.filter((p) => !isMine(p)).flatMap((p) => p.playlist_items),
  };
};
