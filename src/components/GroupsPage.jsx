import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import useServerData from '../hooks/useServerData';
import { countOf, shortLength } from '../lib/content';
import {
  FAVORITES, createGroup, deleteGroup, fetchGroups, removeItemFromGroup,
} from '../services/groupService';
import AddItemToGroupModal from './AddItemToGroupModal';
import Modal from './Modal';
import {
  ErrorPage, LoadingPage, Page, PageHeader,
} from './Page';
import Thumbnail from './Thumbnail';

const attempt = async (action, success) => {
  try {
    await action();
    toast.success(success);
  } catch (error) {
    toast.error(error.message);
  }
};

function CreateGroupModal({ onClose }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [problem, setProblem] = useState(null); // a toast would be behind the dialog
  const [isSaving, setIsSaving] = useState(false);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await createGroup(name, description);
      toast.success(`Group "${name.trim()}" created.`);
      onClose();
    } catch (error) {
      setProblem(error.message);
      setIsSaving(false);
    }
  };
  return (
    <Modal label="New group" onDismiss={onClose}>
      <div className="modal-header">
        <h2>New group</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X aria-hidden /></button>
      </div>
      <form onSubmit={handleSubmit} className="form">
        <div className="field">
          <label htmlFor="groupName">Name</label>
          <input type="text" id="groupName" className="input" value={name} onChange={(e) => setName(e.target.value)} data-autofocus required />
          {problem && <p className="muted error-text" role="alert">{problem}</p>}
        </div>
        <div className="field">
          <label htmlFor="groupDescription">Description (optional)</label>
          <textarea id="groupDescription" className="input" rows="3" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="modal-actions">
          <button type="button" className="button quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button primary" disabled={isSaving}>Create group</button>
        </div>
      </form>
    </Modal>
  );
}

/** Playlists and videos in one list, playlists first. */
const itemsOf = (group) => [
  ...group.playlists.map((p) => ({
    type: 'playlist',
    id: p.playlist_id,
    name: p.playlist_name,
    detail: `Playlist · ${countOf(p.playlist_items.length, 'video')}`,
    cover: p.playlist_items[0]?.external_id,
    to: `/playlist/${p.playlist_id}`,
  })),
  ...group.videos.map((v) => ({
    type: 'video',
    id: v.group_item_id,
    name: v.video_name,
    detail: `Video · ${shortLength(v.length)}`,
    cover: v.external_id,
    to: `/video/${v.external_id}`,
  })),
];

function Group({ group, onAdd }) {
  const isFavorites = group.group_name === FAVORITES;
  const title = isFavorites ? 'Favorites' : group.group_name;
  const items = itemsOf(group);

  const removeGroup = () => {
    if (window.confirm(`Delete the group "${title}"? Its playlists and videos are kept.`)) {
      attempt(() => deleteGroup(group.group_name), `Group "${title}" deleted.`);
    }
  };

  return (
    <section className="section">
      <div className="section-header">
        <div>
          <h2><bdi>{title}</bdi></h2>
          {group.description && <p className="muted"><bdi>{group.description}</bdi></p>}
        </div>
        <div className="button-row">
          <button type="button" className="button small" onClick={onAdd}><Plus aria-hidden />Add</button>
          {!isFavorites && (
            <button type="button" className="icon-button" onClick={removeGroup} aria-label={`Delete the group ${title}`} title="Delete group"><Trash2 aria-hidden /></button>
          )}
        </div>
      </div>
      {items.length === 0 ? <p className="empty">Nothing in this group yet.</p> : (
        <ul className="rows">
          {items.map((item) => (
            <li key={`${item.type}-${item.id}`} className="row">
              {item.cover ? <Thumbnail videoId={item.cover} quality="mqdefault" /> : <div className="thumbnail" />}
              <div className="row-text">
                <Link to={item.to}><bdi>{item.name}</bdi></Link>
                <p className="muted">{item.detail}</p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => attempt(
                  () => removeItemFromGroup(group.group_name, item.type, item.id),
                  `"${item.name}" removed from ${title}.`,
                )}
                aria-label={`Remove ${item.name} from ${title}`}
                title="Remove from group"
              >
                <X aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function GroupsPage() {
  const [isCreating, setIsCreating] = useState(false);
  const [addingTo, setAddingTo] = useState(null);
  const { data: groups, error, retry } = useServerData(fetchGroups, 'groups library');

  if (error) return <ErrorPage title="Groups" error={error.message} onRetry={retry} />;
  if (!groups) return <LoadingPage message="Loading groups" />;

  return (
    <Page narrow>
      <PageHeader title="Groups" meta="Collect playlists and videos, and show them on your dashboard.">
        <button type="button" className="button primary" onClick={() => setIsCreating(true)}><Plus aria-hidden />New group</button>
      </PageHeader>
      {groups.length === 0 && <p className="empty">You have no groups yet. Starred playlists are collected in a group called Favorites.</p>}
      {groups.map((group) => (
        <Group key={group.group_id} group={group} onAdd={() => setAddingTo(group.group_name)} />
      ))}
      {isCreating && <CreateGroupModal onClose={() => setIsCreating(false)} />}
      {addingTo && <AddItemToGroupModal groupName={addingTo} onClose={() => setAddingTo(null)} />}
    </Page>
  );
}

export default GroupsPage;
