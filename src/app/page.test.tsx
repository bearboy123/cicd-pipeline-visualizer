import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from './page';

describe('HomePage', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_USE_MOCKS', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders the title and the runs', async () => {
    render(<HomePage />);

    expect(screen.getByRole('heading', { name: 'CI/CD Pipeline Visualizer' })).toBeInTheDocument();
    expect(await screen.findByText('CI #101 main')).toBeInTheDocument();
  });
});
