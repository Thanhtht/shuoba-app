import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { enableConsoleTracking } from '@shuoba/shared';
import { App } from './App.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';
import { createSupabaseApi } from './lib/api.ts';
import { createBrowserClient } from './lib/supabase.ts';
import { startInstallPromptListener } from './platform/install.ts';
import './index.css';

// Story 1: events go to the console in development; PostHog is wired in epic E05.
if (import.meta.env.DEV) enableConsoleTracking();

startInstallPromptListener();

// Window focus refetches data, so a phone whose session ended notices as soon as the learner comes back (E01-REQ-42).
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const api = createSupabaseApi(createBrowserClient());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider api={api}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
