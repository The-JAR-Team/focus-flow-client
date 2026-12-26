import { useEffect, useLayoutEffect } from 'react';
import {
  HashRouter, Navigate, Route, Routes, useLocation,
} from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import AddVideo from './components/AddVideo';
import CreatePlaylist from './components/CreatePlaylist';
import Dashboard from './components/Dashboard';
import EngagementMonitor from './components/EngagementMonitor';
import GroupsPage from './components/GroupsPage';
import Login from './components/Login';
import MyAccount from './components/MyAccount';
import Navbar from './components/Navbar';
import PlaylistSummaryView from './components/PlaylistSummaryView';
import PlaylistView from './components/PlaylistView';
import PrivateRoute from './components/PrivateRoute';
import Register from './components/Register';
import SummaryView from './components/SummaryView';
import Trivia from './components/Trivia';
import TriviaVideoPage from './components/TriviaVideoPage';
import VideoPlayerPage from './components/VideoPlayerPage';
import useTheme from './hooks/useTheme';
import { checkSession } from './services/session';

/** A new page starts at its top, not at the scroll position of the last one. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function App() {
  const { theme } = useTheme();
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => { checkSession(); }, []);

  return (
    <HashRouter>
      <ScrollToTop />
      <Navbar />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<PrivateRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/playlist/:playlistId" element={<PlaylistView />} />
          <Route path="/playlist/:playlistId/summaries" element={<PlaylistSummaryView />} />
          <Route path="/playlist/:playlistId/video/:videoId" element={<VideoPlayerPage />} />
          <Route path="/video/:videoId" element={<VideoPlayerPage />} />
          <Route path="/trivia" element={<Trivia />} />
          <Route path="/trivia/:videoId" element={<TriviaVideoPage />} />
          <Route path="/trivia/:videoId/summary" element={<SummaryView />} />
          <Route path="/engagement-monitor" element={<EngagementMonitor />} />
          <Route path="/my-account" element={<MyAccount />} />
        </Route>
        <Route element={<PrivateRoute needsAccount />}>
          <Route path="/add-video" element={<AddVideo />} />
          <Route path="/create-playlist" element={<CreatePlaylist />} />
          <Route path="/groups" element={<GroupsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer position="bottom-right" autoClose={4000} theme={theme} />
    </HashRouter>
  );
}

export default App;
