import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { router } from './router';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('Élément #root introuvable.');
const app = <RouterProvider router={router} />;
const render = () => {
  // Le double rendu de StrictMode est réservé au développement : il perturbe les imports lazy en production.
  createRoot(container).render(import.meta.env.DEV ? <StrictMode>{app}</StrictMode> : app);
};

// Le projet partagé reste la source de vérité, mais son adaptateur ne charge pas la coque initiale.
void import('./store/sync')
  .then(({ synchronizeProjectStores }) => synchronizeProjectStores())
  .catch((error: unknown) => console.error('Synchronisation du projet indisponible.', error))
  .finally(render);
