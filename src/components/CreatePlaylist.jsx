import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PERMISSIONS } from '../config/permissions';
import { createPlaylist } from '../services/libraryService';
import { Page, PageHeader } from './Page';
import Segmented from './Segmented';

export default function CreatePlaylist() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [permission, setPermission] = useState('unlisted');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const id = await createPlaylist({ name, permission });
      toast.success(`Playlist "${name.trim()}" created.`);
      navigate(`/playlist/${id}`);
    } catch (error) {
      toast.error(error.message);
      setIsSaving(false);
    }
  };

  return (
    <Page narrow>
      <PageHeader title="New playlist" back={{ to: '/dashboard', label: 'Dashboard' }} />
      <form onSubmit={handleSubmit} className="form">
        <div className="field">
          <label htmlFor="newPlaylistName">Name</label>
          <input
            type="text"
            id="newPlaylistName"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="For example, Space documentaries"
            maxLength={255}
            required
          />
        </div>
        <div className="field">
          <span className="field-label">Who can see it</span>
          <Segmented label="Who can see it" options={PERMISSIONS} value={permission} onChange={setPermission} />
          <p className="muted">{PERMISSIONS.find(({ id }) => id === permission).description}</p>
        </div>
        <div><button type="submit" className="button primary" disabled={isSaving}>Create playlist</button></div>
      </form>
    </Page>
  );
}
