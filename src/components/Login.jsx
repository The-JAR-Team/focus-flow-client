import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import useSession from '../hooks/useSession';
import { signIn, signInAsGuest } from '../services/session';
import { LoadingPage, Page } from './Page';

/** The start page. #/?isGuest=true signs in as a guest right away. */
function Login() {
  const { status, message } = useSession();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const attempt = async (action) => {
    setIsBusy(true);
    setProblem(null);
    try {
      await action(); // the session changes, which leaves this page
    } catch (error) {
      setProblem(error.message);
      setIsBusy(false);
    }
  };

  const wantsGuest = searchParams.get('isGuest') === 'true';
  const triedGuest = useRef(false);
  useEffect(() => {
    if (!wantsGuest || status !== 'signed-out' || triedGuest.current) return;
    triedGuest.current = true;
    attempt(signInAsGuest);
  }, [wantsGuest, status]);

  if (status === 'checking') return <LoadingPage message="Connecting" />;
  if (status === 'signed-in') return <Navigate to={state?.from || '/dashboard'} replace />;

  const isConfirmed = state?.isConfirmed && !problem;
  const notice = problem || message;
  return (
    <Page className="page sign-in">
      <h1>Sign in</h1>
      <p className="muted">Turn video lectures into active learning, with quizzes, summaries and focus tracking.</p>
      {isConfirmed && <p className="notice" role="status">Your email address is confirmed. You can sign in now.</p>}
      {notice && !isConfirmed && <p className="notice problem" role="alert">{notice}</p>}

      <form className="form" onSubmit={(e) => { e.preventDefault(); attempt(() => signIn(email.trim(), password)); }}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" className="input" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" className="input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button type="submit" className="button primary" disabled={isBusy}>{isBusy ? 'Signing in' : 'Sign in'}</button>
      </form>

      <p className="or">or</p>
      <button type="button" className="button" disabled={isBusy} onClick={() => attempt(signInAsGuest)}>Continue as guest</button>
      <p className="muted">New here? <Link to="/register">Create an account</Link></p>
    </Page>
  );
}

export default Login;
