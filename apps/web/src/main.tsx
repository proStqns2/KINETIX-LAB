import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppRouter } from '@/router';
import '@/styles.css';
import '@/features/home/home.css';
import '@/features/workflow/canvas.css';
import '@/shared/tp/tp.css';

const container = document.getElementById('root');
if (!container) throw new Error('Conteneur #root introuvable.');

createRoot(container).render(
  <StrictMode>
    <AppRouter />
  </StrictMode>,
);
