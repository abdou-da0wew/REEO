import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { App } from './App';

const container = document.getElementById('reeo-react-root');

if (!container) {
  throw new Error('REEO React root is missing from the application document.');
}

const root = createRoot(container);
flushSync(() => root.render(<App />));
