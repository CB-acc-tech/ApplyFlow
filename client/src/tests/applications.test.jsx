import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderWithProviders, createTestQueryClient } from './testUtils.jsx';
import { ApplicationFormModal } from '../features/applications/components/ApplicationFormModal.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { BoardPage } from '../pages/BoardPage.jsx';
import { applicationsApi } from '../features/applications/applications.api.js';
import { QUERY_KEYS } from '../features/applications/hooks/useApplications.js';
import { Briefcase } from 'lucide-react';

vi.mock('../features/applications/applications.api.js', () => ({
  applicationsApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    remove: vi.fn(),
    getBoard: vi.fn(),
    getFollowUps: vi.fn(),
    exportCsv: vi.fn(),
  },
  dashboardApi: {
    getSummary: vi.fn(),
  },
}));

describe('ApplicationFormModal and shared UI states', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates required fields before creating an application', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ApplicationFormModal isOpen={true} onClose={vi.fn()} defaultStatus="APPLIED" />
    );

    await user.click(screen.getByRole('button', { name: /add application/i }));

    expect(await screen.findByText(/company name is required/i)).toBeInTheDocument();
    expect(await screen.findByText(/job position is required/i)).toBeInTheDocument();
    expect(applicationsApi.create).not.toHaveBeenCalled();
  });

  it('submits a new application and closes the modal on success', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    applicationsApi.create.mockResolvedValueOnce({
      id: 'app-1',
      company: 'Stripe',
      position: 'Full Stack Engineer',
      status: 'APPLIED',
    });

    renderWithProviders(
      <ApplicationFormModal isOpen={true} onClose={onClose} defaultStatus="APPLIED" />
    );

    await user.type(screen.getByLabelText(/company name/i), 'Stripe');
    await user.type(screen.getByLabelText(/job position/i), 'Full Stack Engineer');
    await user.click(screen.getByRole('button', { name: /add application/i }));

    await waitFor(() => {
      expect(applicationsApi.create).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('populates default values when editing and resets cleanly when closed and reopened', async () => {
    const existing = {
      id: 'app-99',
      company: 'Linear',
      position: 'Product Engineer',
      status: 'INTERVIEW',
      location: 'Remote',
      workMode: 'REMOTE',
      jobType: 'FULL_TIME',
      jobUrl: 'https://linear.app/careers',
      salary: '$140k',
      appliedAt: '2026-01-15',
      followUpAt: '',
      notes: 'Strong culture fit.',
    };

    const queryClient = createTestQueryClient();
    const { rerender } = renderWithProviders(
      <ApplicationFormModal isOpen={true} onClose={vi.fn()} application={existing} />,
      { queryClient }
    );

    expect(screen.getByLabelText(/company name/i)).toHaveValue('Linear');
    expect(screen.getByLabelText(/job position/i)).toHaveValue('Product Engineer');
    expect(screen.getByLabelText(/notes/i)).toHaveValue('Strong culture fit.');

    // Reopen in create mode -> values must reset
    rerender(
      <QueryClientProvider client={queryClient}>
        <ApplicationFormModal isOpen={false} onClose={vi.fn()} application={null} />
      </QueryClientProvider>
    );
    rerender(
      <QueryClientProvider client={queryClient}>
        <ApplicationFormModal isOpen={true} onClose={vi.fn()} application={null} />
      </QueryClientProvider>
    );

    expect(screen.getByLabelText(/company name/i)).toHaveValue('');
    expect(screen.getByLabelText(/job position/i)).toHaveValue('');
  });

  it('renders empty state, error state retry callback, and delete confirmation dialog', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onConfirm = vi.fn();

    renderWithProviders(
      <div>
        <EmptyState
          icon={Briefcase}
          title="No applications yet"
          description="Add your first application."
        />
        <ErrorState title="Network error" message="Failed to fetch." onRetry={onRetry} />
        <ConfirmDialog
          isOpen={true}
          title="Delete application"
          message="Are you sure?"
          confirmLabel="Delete now"
          onConfirm={onConfirm}
          onClose={vi.fn()}
        />
      </div>
    );

    expect(screen.getByText('No applications yet')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /delete now/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('rolls back optimistic Kanban status update when the API request fails', async () => {
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();

    const sampleApp = {
      id: 'app-opt-1',
      company: 'Vercel',
      position: 'DX Engineer',
      status: 'APPLIED',
      workMode: 'REMOTE',
      appliedAt: '2026-02-01',
      followUpAt: null,
    };

    applicationsApi.getBoard.mockResolvedValue({
      total: 1,
      columns: {
        WISHLIST: [],
        APPLIED: [sampleApp],
        INTERVIEW: [],
        OFFER: [],
        REJECTED: [],
      },
    });

    let rejectMutation;
    applicationsApi.updateStatus.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectMutation = reject;
        })
    );

    renderWithProviders(<BoardPage />, { route: '/board', queryClient });

    const select = await screen.findByLabelText(/move vercel to stage/i);
    expect(select).toHaveValue('APPLIED');

    await user.selectOptions(select, 'INTERVIEW');

    // Optimistic update must move Vercel immediately before the request resolves.
    await waitFor(() => {
      const boardState = queryClient.getQueryData(QUERY_KEYS.board({}));
      expect(boardState?.columns?.INTERVIEW.some((a) => a.id === 'app-opt-1')).toBe(true);
    });

    // Reject the request -> cache must roll back to APPLIED.
    rejectMutation(new Error('Server temporarily unavailable.'));

    await waitFor(() => {
      expect(screen.getByLabelText(/move vercel to stage/i)).toHaveValue('APPLIED');
    });
  });
});
