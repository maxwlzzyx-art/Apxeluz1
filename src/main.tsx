import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { applyInitialTheme } from './utils/theme.ts';
import './index.css';

// Synchronously apply persisted/OS theme before first paint (CSP-safe without inline HTML scripts)
applyInitialTheme();

createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <ErrorBoundary fallbackTitle="Application Error">
      <App />
    </ErrorBoundary>
  </ThemeProvider>
);
