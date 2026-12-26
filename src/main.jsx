import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/rubik/wght.css'; // has Latin and Hebrew
import './styles/index.css';
import App from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
