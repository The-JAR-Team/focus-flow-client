import { useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'react-toastify';
import useServerData from '../hooks/useServerData';
import { countOf, shortLength } from '../lib/content';
import { GENERIC, listVideos } from '../lib/library';
import { FAVORITES, addItemToGroup } from '../services/groupService';
import { loadLibrary } from '../services/libraryService';
import { getCurrentUser } from '../services/session';
import Modal from './Modal';
import Segmented from './Segmented';
import Spinner from './Spinner';
import Thumbnail from './Thumbnail';

const loadChoices = async () => {
  const library = await loadLibrary();
  const user = getCurrentUser();
  const playlists = library.playlists
    .filter((p) => p.playlist_name !== GENERIC)
    .map((p) => ({
      id: p.playlist_id,
      type: 'playlist',
      title: p.playlist_name,
      owner: p.playlist_owner_name,
      detail: countOf(p.playlist_items.length, 'video'),
      isMine: p.playlist_owner_id === user.user_id,
      cover: p.playlist_items[0]?.external_id,
    }));
  const videos = listVideos(library).map((v) => ({
    id: v.video_id,
    type: 'video',
    title: v.video_name,
    owner: v.upload_by,
    detail: shortLength(v.length),
    subject: v.subject,
    cover: v.external_id,
  }));
  return {
    'My playlists': playlists.filter((p) => p.isMine),
    'Other playlists': playlists.filter((p) => !p.isMine),
    Videos: videos,
  };
};

const TABS = ['My playlists', 'Other playlists', 'Videos'];

const AddItemToGroupModal = ({ groupName, onClose }) => {
  const [activeTab, setActiveTab] = useState('Other playlists');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [problem, setProblem] = useState(null); // a toast would be behind the dialog
  const [isSaving, setIsSaving] = useState(false);
  const { data: choices, error } = useServerData(loadChoices);

  const groupTitle = groupName === FAVORITES ? 'Favorites' : groupName;
  const select = (item) => {
    setSelected(item);
    setProblem(null);
  };

  const matching = (tab) => (choices?.[tab] || []).filter((item) =>
    `${item.title} ${item.subject || ''}`.toLowerCase().includes(search.toLowerCase()));

  const handleAdd = async () => {
    setIsSaving(true);
    try {
      await addItemToGroup(groupName, selected.type, selected.id);
      toast.success(`"${selected.title}" added to ${groupTitle}.`);
      onClose();
    } catch (failure) {
      setProblem(failure.message);
      setIsSaving(false);
    }
  };

  const items = matching(activeTab);
  return (
    <Modal label={`Add to ${groupTitle}`} onDismiss={onClose}>
      <div className="add-item">
        <div className="modal-header">
          <h2>Add to {groupTitle}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X aria-hidden /></button>
        </div>
        <input type="search" className="input" aria-label="Search" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} data-autofocus />
        <Segmented
          label="Kind"
          options={TABS.map((tab) => ({ id: tab, label: `${tab} (${matching(tab).length})` }))}
          value={activeTab}
          onChange={(tab) => { setActiveTab(tab); select(null); }}
        />
        <div className="add-item-list">
          {!choices && !error && <Spinner />}
          {error && <p className="notice problem">{error.message}</p>}
          {choices && items.length === 0 && (
            <p className="empty">{search ? 'Nothing matches your search.' : 'Nothing here yet.'}</p>
          )}
          {items.map((item) => (
            <button key={item.id} type="button" className="choice" aria-pressed={selected?.id === item.id} onClick={() => select(item)}>
              {item.cover ? <Thumbnail videoId={item.cover} quality="mqdefault" /> : <span className="thumbnail" />}
              <span>
                <span><bdi>{item.title}</bdi></span>
                <span className="muted">{[item.owner, item.detail].filter(Boolean).join(' · ')}</span>
              </span>
            </button>
          ))}
        </div>
        {problem && <p className="notice problem" role="alert">{problem}</p>}
        <div className="modal-actions">
          <button type="button" className="button quiet" onClick={onClose}>Cancel</button>
          <button type="button" className="button primary" onClick={handleAdd} disabled={!selected || isSaving}>Add</button>
        </div>
      </div>
    </Modal>
  );
};

export default AddItemToGroupModal;
