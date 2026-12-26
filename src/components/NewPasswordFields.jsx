import { checkPassword } from '../lib/password';

const LABELS = ['', 'Very weak', 'Weak', 'Fair', 'Good', 'Strong'];

/** A new password, typed twice, with a hint about its strength. */
function NewPasswordFields({ label, value, onChange, repeated, onRepeatedChange }) {
  const { score, missing } = checkPassword(value);
  const differs = repeated !== '' && repeated !== value;
  return (
    <>
      <div className="field">
        <label htmlFor="new-password">{label}</label>
        <input id="new-password" type="password" className="input" autoComplete="new-password" value={value} onChange={(e) => onChange(e.target.value)} aria-describedby="password-strength" required />
        <div className="strength" data-score={value ? score : 0} aria-hidden><span /><span /><span /><span /><span /></div>
        <p className="muted" id="password-strength" role="status">
          {value === '' ? 'Use at least 8 characters.' : `${LABELS[score] || 'Very weak'}${missing.length ? `. Add ${missing.join(', ')}.` : ''}`}
        </p>
      </div>
      <div className="field">
        <label htmlFor="repeat-password">Repeat the password</label>
        <input id="repeat-password" type="password" className="input" autoComplete="new-password" value={repeated} onChange={(e) => onRepeatedChange(e.target.value)} required />
        {differs && <p className="muted error-text">The passwords are different.</p>}
      </div>
    </>
  );
}

export default NewPasswordFields;
