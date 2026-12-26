import { useCallback, useState } from 'react';
import { X } from 'lucide-react';
import useServerData from '../hooks/useServerData';
import { announce } from '../services/changes';
import {
  fetchSubscribers, subscribeToPlaylist, unsubscribeFromPlaylist,
} from '../services/libraryService';
import Modal from './Modal';
import Spinner from './Spinner';

/** Who a playlist is shared with. Only for its owner. */
function ShareModal({ playlist, onClose }) {
  const { playlist_id: id, playlist_name: name } = playlist;
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState(null); // a toast would be behind the dialog
  const [isSaving, setIsSaving] = useState(false);
  const load = useCallback(() => fetchSubscribers(id), [id]);
  const { data: people, error } = useServerData(load, 'subscribers');

  const attempt = async (action) => {
    setIsSaving(true);
    setProblem(null);
    try {
      await action();
      announce('subscribers');
      return true;
    } catch (failure) {
      setProblem(failure.message);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (await attempt(() => subscribeToPlaylist(id, email.trim()))) setEmail('');
  };

  return (
    <Modal label={`Share ${name}`} onDismiss={onClose}>
      <div className="modal-header">
        <h2>Share <bdi>{name}</bdi></h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X aria-hidden /></button>
      </div>
      <form className="share-form" onSubmit={handleAdd}>
        <input type="email" className="input" aria-label="Email address of a FocusFlow user" placeholder="Email address of a FocusFlow user" value={email} onChange={(e) => setEmail(e.target.value)} data-autofocus required />
        <button type="submit" className="button primary" disabled={isSaving}>Share</button>
      </form>
      {(problem || error) && <p className="notice problem" role="alert">{problem || error.message}</p>}
      {!people && !error && <Spinner />}
      {people?.length === 0 && <p className="empty">Not shared with anyone yet.</p>}
      {people?.length > 0 && (
        <ul className="rows">
          {people.map((person) => (
            <li className="row" key={person.email}>
              <div className="row-text">
                <bdi>{person.full_name || person.email}</bdi>
                {person.full_name && <p className="muted"><bdi>{person.email}</bdi></p>}
              </div>
              <button type="button" className="button small" disabled={isSaving} onClick={() => attempt(() => unsubscribeFromPlaylist(id, person.email))} aria-label={`Stop sharing with ${person.full_name || person.email}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

export default ShareModal;
