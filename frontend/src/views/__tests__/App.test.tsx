import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';

import App from '../../App';
import { getRouteFromHash } from '../../utils/routing';

describe('getRouteFromHash (App routing helper)', () => {
  it('A1: resolves "#admin" to the admin route', () => {
    expect(getRouteFromHash('#admin')).toBe('admin');
  });

  it('A2: falls back to auth for empty hash and unknown hashes', () => {
    expect(getRouteFromHash('')).toBe('auth');
    expect(getRouteFromHash('#x')).toBe('auth');
  });
});

describe('App component', () => {
  const originalHash = window.location.hash;

  beforeEach(() => {
    window.location.hash = originalHash;
  });

  afterEach(() => {
    window.location.hash = originalHash;
    cleanup();
  });

  it('A3: renders Organization Setup when hash is "#admin"', () => {
    window.location.hash = '#admin';
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Organization Setup' })).toBeInTheDocument();
  });

  it('A4: renders the login screen when hash is empty', () => {
    window.location.hash = '';
    render(<App />);
    expect(screen.getByText('Welcome back')).toBeInTheDocument();
  });

  it('A5: switches to the admin view when the hash changes after mount', async () => {
    window.location.hash = '';
    render(<App />);
    expect(screen.queryByRole('heading', { name: 'Organization Setup' })).not.toBeInTheDocument();

    act(() => {
      window.location.hash = '#admin';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Organization Setup' })).toBeInTheDocument());
  });

  it('A6: removes the hashchange listener on unmount', () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<App />);
    expect(removeSpy).not.toHaveBeenCalled();

    unmount();
    expect(removeSpy).toHaveBeenCalledWith('hashchange', expect.any(Function));
    removeSpy.mockRestore();
  });
});
