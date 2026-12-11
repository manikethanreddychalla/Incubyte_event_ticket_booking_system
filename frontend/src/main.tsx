import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { AppRoutes } from './App';
import { AuthProvider } from './auth/AuthContext';
import './index.css';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider baseUrl={apiUrl}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
