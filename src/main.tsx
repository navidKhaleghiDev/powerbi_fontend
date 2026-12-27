import './error-reporting';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { router } from '@/app/router';

import SentryBoundary from './SentryBoundary';
import '@fontsource-variable/vazirmatn';
import '@/global.css';

const root = document.getElementById('root');

if (!root) throw new Error('Missing application root the application html file should be provided');

createRoot(root).render(
  <StrictMode>
    <SentryBoundary>
      <RouterProvider router={router} />
    </SentryBoundary>
  </StrictMode>,
);
