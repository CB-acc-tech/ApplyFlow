import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Download,
  X,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Briefcase,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  APPLICATION_STATUSES,
  WORK_MODES,
  STATUS_LABELS,
  WORK_MODE_LABELS,
} from '@applyflow/shared/constants/application.js';
import {
  useApplications,
  useDeleteApplication,
  useUpdateApplicationStatus,
} from '../features/applications/hooks/useApplications.js';
import { applicationsApi } from '../features/applications/applications.api.js';
import { ApplicationFormModal } from '../features/applications/components/ApplicationFormModal.jsx';
import { ApplicationDetailsModal } from '../features/applications/components/ApplicationDetailsModal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { WorkModeBadge } from '../components/ui/Badge.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import {
  formatCalendarDate,
  getAvatarTone,
  getCompanyInitial,
  getFollowUpLabel,
  triggerBlobDownload,
} from '../utils/format.js';

const SORT_OPTIONS = [
  { value: 'updatedAt:desc', label: 'Recently updated' },
  { value: 'appliedAt:desc', label: 'Applied date (newest)' },
  { value: 'appliedAt:asc', label: 'Applied date (oldest)' },
  { value: 'followUpAt:asc', label: 'Follow-up date (soonest)' },
  { value: 'company:asc', label: 'Company (A–Z)' },
  { value: 'company:desc', label: 'Company (Z–A)' },
];

export function ApplicationsPage() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [workModeFilter, setWorkModeFilter] = useState('');
  const [sortOption, setSortOption] = useState('updatedAt:desc');
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [viewingApp, setViewingApp] = useState(null);
  const [deletingApp, setDeletingApp] = useState(null);

  const [sortBy, sortOrder] = sortOption.split(':');
  const limit = 10;

  // Reset back to page 1 whenever search, filters, or sort order change.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, workModeFilter, sortOption]);

  const filters = {
    search: debouncedSearch || undefined,
    status: statusFilter || undefined,
    workMode: workModeFilter || undefined,
    sortBy,
    sortOrder,
    page,
    limit,
  };

  const { data, isLoading, isFetching, isError, error, refetch } = useApplications(filters);
  const deleteMutation = useDeleteApplication();
  const statusMutation = useUpdateApplicationStatus();

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, limit, total: 0, totalPages: 0 };

  // Handle deleting the last record on a page > 1 gracefully.
  useEffect(() => {
    if (!isLoading && pagination.totalPages > 0 && page > pagination.totalPages) {
      setPage(pagination.totalPages);
    }
  }, [isLoading, page, pagination.totalPages]);

  const hasActiveFilters = Boolean(searchInput.trim() || statusFilter || workModeFilter);

  const clearFilters = () => {
    setSearchInput('');
    setStatusFilter('');
    setWorkModeFilter('');
    setSortOption('updatedAt:desc');
    setPage(1);
  };

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const { blob, filename } = await applicationsApi.exportCsv({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        workMode: workModeFilter || undefined,
        sortBy,
        sortOrder,
      });
      triggerBlobDownload(blob, filename);
      toast.success('CSV export downloaded.');
    } catch (err) {
      toast.error(err?.message || 'Failed to export CSV.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingApp) return;
    await deleteMutation.mutateAsync(deletingApp.id);
    setDeletingApp(null);
  };

  const openCreate = () => {
    setEditingApp(null);
    setIsFormOpen(true);
  };

  const openEdit = (app) => {
    setEditingApp(app);
    setIsFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[28px] font-semibold tracking-tight text-ink">Applications</h1>
            {!isLoading ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-ink-secondary tabular-nums">
                {pagination.total}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            Search, filter, update stages, and export your full application pipeline.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            loading={isExporting}
            disabled={pagination.total === 0}
            onClick={handleExportCsv}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Application
          </Button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="rounded-xl border border-line bg-white p-4 shadow-card">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by company or position..."
              aria-label="Search applications"
              className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm text-ink placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by work mode"
              value={workModeFilter}
              onChange={(e) => setWorkModeFilter(e.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">All work modes</option>
              {WORK_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {WORK_MODE_LABELS[mode]}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort applications"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="col-span-2 rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:col-span-1"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="col-span-2 sm:col-span-1">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="rounded-xl border border-line bg-white p-5 shadow-card space-y-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load applications"
          message={error?.message || 'Please try again.'}
          onRetry={refetch}
        />
      ) : items.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={Search}
            title="No matching applications"
            description="Try adjusting your search keywords or clearing the active filters."
            actions={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Briefcase}
            title="No applications yet"
            description="Add your first job application to start organizing and tracking your job search."
            actions={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Application
              </Button>
            }
          />
        )
      ) : (
        <div className={`space-y-4 transition-opacity ${isFetching ? 'opacity-75' : 'opacity-100'}`}>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border border-line bg-white shadow-card md:block">
            <div className="overflow-x-auto thin-scrollbar">
              <table className="w-full min-w-[780px] divide-y divide-line text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">
                      Company
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Position
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Work mode
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Applied
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Follow-up
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((app) => {
                    const followUpMeta = getFollowUpLabel(app.followUpAt);
                    return (
                      <tr key={app.id} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => setViewingApp(app)}
                            className="flex items-center gap-3 text-left font-medium text-ink hover:text-primary"
                          >
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${getAvatarTone(app.company)}`}
                              aria-hidden="true"
                            >
                              {getCompanyInitial(app.company)}
                            </span>
                            <span className="truncate max-w-[160px]">{app.company}</span>
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-ink">
                          <span className="block truncate max-w-[200px]">{app.position}</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            aria-label={`Change status for ${app.company}`}
                            value={app.status}
                            onChange={(e) =>
                              statusMutation.mutate({ id: app.id, status: e.target.value })
                            }
                            className="rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            {APPLICATION_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5">
                          <WorkModeBadge workMode={app.workMode} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap">
                          {app.appliedAt ? formatCalendarDate(app.appliedAt) : '—'}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {followUpMeta ? (
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${followUpMeta.badgeClass}`}
                            >
                              {followUpMeta.text}
                            </span>
                          ) : (
                            <span className="text-xs text-ink-secondary">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingApp(app)}
                              aria-label={`View ${app.company}`}
                              className="rounded-lg p-1.5 text-ink-secondary hover:bg-slate-100 hover:text-ink"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(app)}
                              aria-label={`Edit ${app.company}`}
                              className="rounded-lg p-1.5 text-ink-secondary hover:bg-slate-100 hover:text-ink"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingApp(app)}
                              aria-label={`Delete ${app.company}`}
                              className="rounded-lg p-1.5 text-ink-secondary hover:bg-red-50 hover:text-danger"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {items.map((app) => {
              const followUpMeta = getFollowUpLabel(app.followUpAt);
              return (
                <div
                  key={app.id}
                  className="rounded-xl border border-line bg-white p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setViewingApp(app)}
                      className="flex min-w-0 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${getAvatarTone(app.company)}`}
                        aria-hidden="true"
                      >
                        {getCompanyInitial(app.company)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{app.company}</p>
                        <p className="truncate text-xs text-ink-secondary">{app.position}</p>
                      </div>
                    </button>
                    <WorkModeBadge workMode={app.workMode} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
                    <span>Applied: {app.appliedAt ? formatCalendarDate(app.appliedAt) : '—'}</span>
                    {followUpMeta ? (
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 font-medium ${followUpMeta.badgeClass}`}
                      >
                        {followUpMeta.text}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                    <select
                      aria-label={`Change status for ${app.company}`}
                      value={app.status}
                      onChange={(e) =>
                        statusMutation.mutate({ id: app.id, status: e.target.value })
                      }
                      className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink focus:border-primary focus:outline-none"
                    >
                      {APPLICATION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewingApp(app)}
                        aria-label={`View ${app.company}`}
                        className="rounded-lg p-2 text-ink-secondary hover:bg-slate-100"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(app)}
                        aria-label={`Edit ${app.company}`}
                        className="rounded-lg p-2 text-ink-secondary hover:bg-slate-100"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingApp(app)}
                        aria-label={`Delete ${app.company}`}
                        className="rounded-lg p-2 text-ink-secondary hover:bg-red-50 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 ? (
            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-card sm:flex-row">
              <p className="text-xs text-ink-secondary">
                Showing{' '}
                <span className="font-semibold text-ink">
                  {(pagination.page - 1) * pagination.limit + 1}
                </span>{' '}
                –{' '}
                <span className="font-semibold text-ink">
                  {Math.min(pagination.page * pagination.limit, pagination.total)}
                </span>{' '}
                of <span className="font-semibold text-ink">{pagination.total}</span> applications
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <span className="px-2 text-xs font-medium text-ink-secondary tabular-nums">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <ApplicationFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingApp(null);
        }}
        application={editingApp}
      />

      <ApplicationDetailsModal
        application={viewingApp}
        isOpen={Boolean(viewingApp)}
        onClose={() => setViewingApp(null)}
        onEdit={openEdit}
        onDelete={setDeletingApp}
        isUpdatingStatus={statusMutation.isPending}
        onStatusChange={(id, status) => {
          statusMutation.mutate(
            { id, status },
            {
              onSuccess: (updated) => setViewingApp(updated),
            }
          );
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingApp)}
        title="Delete application"
        message={
          deletingApp
            ? `Are you sure you want to delete your application for ${deletingApp.position} at ${deletingApp.company}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeletingApp(null)}
      />
    </div>
  );
}
