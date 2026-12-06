import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/app.css';
import '../ds/ds.css';
import '../map/map.css';
import './catalog.css';
import { Catalog } from './Catalog';
createRoot(document.getElementById('root')!).render(<StrictMode><Catalog /></StrictMode>);
