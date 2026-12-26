import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { confirmEmail, register } from '../services/session';
import NewPasswordFields from './NewPasswordFields';
import { Page } from './Page';

const EMPTY = { firstName: '', lastName: '', age: '', email: '' };

/** Runs one request at a time and keeps what went wrong. */
const useAttempt = () => {
  const [problem, setProblem] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const attempt = async (action) => {
    setIsBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (error) {
      setProblem(error.message);
    }
    setIsBusy(false);
  };
  return { problem, setProblem, isBusy, attempt };
};

function ConfirmForm({ message }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const { problem, isBusy, attempt } = useAttempt();
  return (
    <Page className="page sign-in">
      <h1>Check your email</h1>
      <p className="muted">{message}</p>
      {problem && <p className="notice problem" role="alert">{problem}</p>}
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          attempt(async () => {
            await confirmEmail(code.trim());
            navigate('/', { state: { isConfirmed: true } });
          });
        }}
      >
        <div className="field">
          <label htmlFor="code">Confirmation code</label>
          <input id="code" type="text" className="input" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} autoFocus required />
          <p className="muted">Or open the link in the email.</p>
        </div>
        <button type="submit" className="button primary" disabled={isBusy || !code.trim()}>Confirm</button>
      </form>
      <p className="muted">Already confirmed? <Link to="/">Sign in</Link></p>
    </Page>
  );
}

function Register() {
  const [form, setForm] = useState(EMPTY);
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [doneMessage, setDoneMessage] = useState(null);
  const { problem, setProblem, isBusy, attempt } = useAttempt();
  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  if (doneMessage) return <ConfirmForm message={doneMessage} />;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password !== repeated) setProblem('The passwords are different.');
    else if (password.length < 8) setProblem('The password needs at least 8 characters.');
    else {
      attempt(async () => {
        const message = await register({
          email: form.email.trim(),
          password,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          age: Number(form.age),
        });
        setDoneMessage(message || `We sent a confirmation code to ${form.email.trim()}.`);
      });
    }
  };

  return (
    <Page className="page sign-in">
      <h1>Create an account</h1>
      <p className="muted">Keep your own videos and playlists, and see how focused you were.</p>
      {problem && <p className="notice problem" role="alert">{problem}</p>}
      <form className="form" onSubmit={handleSubmit}>
        <div className="field-pair">
          <div className="field">
            <label htmlFor="first-name">First name</label>
            <input id="first-name" type="text" className="input" autoComplete="given-name" value={form.firstName} onChange={change('firstName')} required />
          </div>
          <div className="field">
            <label htmlFor="last-name">Last name</label>
            <input id="last-name" type="text" className="input" autoComplete="family-name" value={form.lastName} onChange={change('lastName')} required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="age">Age</label>
          <input id="age" type="number" className="input" min="1" max="120" inputMode="numeric" value={form.age} onChange={change('age')} required />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" className="input" autoComplete="email" value={form.email} onChange={change('email')} required />
        </div>
        <NewPasswordFields label="Password" value={password} onChange={setPassword} repeated={repeated} onRepeatedChange={setRepeated} />
        <button type="submit" className="button primary" disabled={isBusy}>Create account</button>
      </form>
      <p className="muted">Already have an account? <Link to="/">Sign in</Link></p>
    </Page>
  );
}

export default Register;
