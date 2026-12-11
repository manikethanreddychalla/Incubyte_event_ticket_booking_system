import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { AppRoutes } from '../App';
import { AuthProvider } from '../auth/AuthContext';
import { API } from './server';

/** Renders the whole app at `path`, with the real providers and MSW as the backend. */
export function renderApp(path = '/') {
  const user = userEvent.setup();
  const utils = render(
    <AuthProvider baseUrl={API}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  );
  return { user, ...utils };
}
