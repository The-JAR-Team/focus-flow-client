import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLibrary, findVideo, listVideos } from '../src/lib/library.js';

const user = { user_id: 7, first_name: 'Dana', last_name: 'Levi' };
const item = (videoId, youtubeId, watchItem = null) => ({
  playlist_item_id: videoId * 10, video_id: videoId, external_id: youtubeId, video_name: `Video ${videoId}`, length: '0:01:40', watch_item: watchItem,
});
const playlist = (id, name, owner, items) => ({
  playlist_id: id, playlist_name: name, playlist_permission: 'public', playlist_owner_id: owner, playlist_owner_name: 'Someone', playlist_items: items,
});
const accessible = [
  playlist(1, 'Math', 7, [item(100, 'aaaaaaaaaaa', { current_time: 50 })]),
  playlist(2, 'Art', 9, [item(200, 'aaaaaaaaaaa'), item(201, 'bbbbbbbbbbb')]),
];

test('own playlists without videos are added, others are not repeated', () => {
  const own = [
    { playlist_id: 1, playlist_name: 'Math', permission: 'public' },
    { playlist_id: 3, playlist_name: 'Empty', permission: 'private' },
  ];
  const { playlists } = buildLibrary(accessible, own, user);
  assert.deepEqual(playlists.map((p) => p.playlist_id), [1, 2, 3]);
  assert.deepEqual(playlists[2], {
    playlist_id: 3, playlist_name: 'Empty', playlist_permission: 'private', playlist_owner_id: 7, playlist_owner_name: 'Dana Levi', playlist_items: [],
  });
});

test('watch progress gets the length of the video', () => {
  const { playlists } = buildLibrary(accessible, [], user);
  assert.deepEqual(playlists[0].playlist_items[0].watch_item, { current_time: 50, duration: 100 });
  assert.equal(playlists[1].playlist_items[0].watch_item, null);
});

test('a video in several playlists is listed once and found by any of its ids', () => {
  const library = buildLibrary(accessible, [], user);
  const videos = listVideos(library);
  assert.deepEqual(videos.map((v) => v.external_id), ['aaaaaaaaaaa', 'bbbbbbbbbbb']);
  assert.deepEqual(videos[0].playlists.map((p) => p.playlist_name), ['Math', 'Art']);
  assert.equal(findVideo(library, 200).external_id, 'aaaaaaaaaaa');
  assert.equal(findVideo(library, '201').external_id, 'bbbbbbbbbbb');
  assert.equal(findVideo(library, 'missing'), null);
});
