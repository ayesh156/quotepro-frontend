import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { BRAND } from './config/brand';

// Ensure CSS workspace background resolves cleanly under subpath builds (e.g. /demo/quote-pro/).
document.documentElement.style.setProperty('--workspace-bg-image', `url('${BRAND.bgImageUrl}')`);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
