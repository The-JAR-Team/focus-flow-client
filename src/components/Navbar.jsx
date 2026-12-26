import { useState } from 'react';
import {
  LogOut, Menu, Plus, UserRound, X,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { toast } from 'react-toastify';
import useSession from '../hooks/useSession';
import { signOut } from '../services/session';
import ThemeToggle from './ThemeToggle';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/trivia', label: 'Quizzes & summaries' },
  { to: '/groups', label: 'Groups', needsAccount: true },
];

const handleSignOut = () => signOut().catch((error) => toast.error(`You are still signed in. ${error.message}`));

function Navbar() {
  const { status, isGuest } = useSession();
  const [isOpen, setIsOpen] = useState(false); // only matters on small screens
  const close = () => setIsOpen(false);

  if (status !== 'signed-in') {
    return (
      <header className="navbar">
        <div className="navbar-inner signed-out">
          <Link to="/" className="brand">Focus Flow</Link>
          <ThemeToggle />
        </div>
      </header>
    );
  }

  return (
    <header className="navbar">
      <nav className="navbar-inner" aria-label="Main">
        <Link to="/dashboard" className="brand" onClick={close}>Focus Flow</Link>

        <div className={`navbar-links ${isOpen ? 'open' : ''}`} id="navbar-links">
          {LINKS.filter((link) => !isGuest || !link.needsAccount).map(({ to, label }) => (
            <NavLink key={to} to={to} onClick={close}>{label}</NavLink>
          ))}
          {!isGuest && (
            <NavLink to="/add-video" className="add-video" onClick={close}>
              <Plus aria-hidden />
              Add video
            </NavLink>
          )}
        </div>

        <ThemeToggle />
        <NavLink to="/my-account" className="icon-button" onClick={close} aria-label="My account" title="My account">
          <UserRound aria-hidden />
        </NavLink>
        <button type="button" className="icon-button" onClick={handleSignOut} aria-label="Sign out" title="Sign out">
          <LogOut aria-hidden />
        </button>
        <button
          type="button"
          className="icon-button navbar-menu"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-controls="navbar-links"
          aria-label="Menu"
        >
          {isOpen ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </nav>
    </header>
  );
}

export default Navbar;
