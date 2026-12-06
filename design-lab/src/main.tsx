import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import './ds/ds.css';
import './map/map.css';
import './app/frame.css';
import { App } from './app/App';
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
