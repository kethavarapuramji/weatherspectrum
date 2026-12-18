import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  document.getElementById('static-seo-content')?.remove();
  document.getElementById('static-home')?.remove();
  createRoot(rootEl).render(<App />);
}
