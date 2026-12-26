import { useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'react-toastify';
import { changePassword } from '../services/session';
import Modal from './Modal';
import NewPasswordFields from './NewPasswordFields';

function PasswordModal({ onClose }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeated, setRepeated] = useState('');
  const [problem, setProblem] = useState(null); // a toast would be behind the dialog
  const [isSaving, setIsSaving] = useState(false);

  const findProblem = () => {
    if (next.length < 8) return 'The new password needs at least 8 characters.';
    if (next !== repeated) return 'The new passwords are different.';
    if (next === current) return 'The new password is the same as the current one.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = findProblem();
    setProblem(found);
    if (found) return;
    setIsSaving(true);
    try {
      await changePassword(current, next);
      toast.success('Password changed.');
      onClose();
    } catch (error) {
      setProblem(error.message);
      setIsSaving(false);
    }
  };

  return (
    <Modal label="Change password" onDismiss={onClose}>
      <div className="modal-header">
        <h2>Change password</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X aria-hidden /></button>
      </div>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="current-password">Current password</label>
          <input id="current-password" type="password" className="input" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} data-autofocus required />
        </div>
        <NewPasswordFields label="New password" value={next} onChange={setNext} repeated={repeated} onRepeatedChange={setRepeated} />
        {problem && <p className="notice problem" role="alert">{problem}</p>}
        <div className="modal-actions">
          <button type="button" className="button quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button primary" disabled={isSaving}>Change password</button>
        </div>
      </form>
    </Modal>
  );
}

export default PasswordModal;
