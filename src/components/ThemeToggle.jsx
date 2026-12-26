import { Moon, Sun } from 'lucide-react';
import useTheme from '../hooks/useTheme';

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const other = theme === 'dark' ? 'light' : 'dark';
  const label = `Switch to ${other} mode`;
  return (
    <button type="button" className="icon-button" onClick={() => setTheme(other)} aria-label={label} title={label}>
      {theme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </button>
  );
}

export default ThemeToggle;
