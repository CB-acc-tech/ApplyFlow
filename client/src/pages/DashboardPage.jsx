import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Briefcase,
  Send,
  CalendarClock,
  Award,
  XCircle,
  Bookmark,
  ArrowRight,
  BellRing,
} from 'lucide-react';
import { useCurrentUser } from '../features/auth/hooks/useAuth.js';
import {
  useDashboardSummary,
  useUpdateApplicationStatus,
  useDeleteApplication,
} from '../features/applications/hooks/useApplications.js';
import { StatCard } from '../features/dashboard/components/StatCard.jsx';
import { ActivityChart } from '../features/dashboard/components/ActivityChart.jsx';
import { StatusDistributionChart } from '../features/dashboard/components/StatusDistributionChart.jsx';
import { ApplicationFormModal } from '../features/applications/components/ApplicationFormModal.jsx';
import { ApplicationDetailsModal } from '../features/applications/components/ApplicationDetailsModal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { StatusBadge } from '../components/ui/Badge.jsx';
import { CardSkeleton, Skeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import {
  formatCalendarDate,
  getAvatarTone,
  getCompanyInitial,
  getFollowUpLabel,
} from '../utils/format.js';

export function DashboardPage() {
  const { data: user } = useCurrentUser();
  const { data: summary, isLoading, isError, error, refetch } = useDashboardSummary();
  const statusMutation = useUpdateApplicationStatus();
  const deleteMutation = useDeleteApplication();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [viewingApp, setViewingApp] = useState(null);
  const [deletingApp, setDeletingApp] = useState(null);

  const firstName = user?.name?.split(' ')[0] || 'there';

  const openCreate = () => {
    setEditingApp(null);
    setIsFormOpen(true);
  };

  const openEdit = (app) => {
    setEditingApp(app);
    setIsFormOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingApp) return;
    await deleteMutation.mutateAsync(deletingApp.id);
    setDeletingApp(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Here is a live overview of your job search pipeline and upcoming follow-ups.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Application
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <CardSkeleton key={idx} lines={2} />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load dashboard"
          message={error?.message || 'Please check your connection and try again.'}
          onRetry={refetch}
        />
      ) : summary?.totalApplications === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Start tracking your job search"
          description="Your workspace is ready. Add your first job application to track your progress on the dashboard, Kanban board, and follow-ups."
          actions={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add your first application
            </Button>
          }
          className="py-16"
        />
      ) : (
        <>
          <section
            aria-label="Application statistics"
            className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6"
          >
            <StatCard
              label="Total"
              value={summary.totalApplications}
              helper={`${summary.interviewRate}% response`}
              icon={Briefcase}
              iconTone="bg-indigo-50 text-indigo-600"
            />
            <StatCard
              label="Wishlist"
              value={summary.statusCounts.WISHLIST}
              icon={Bookmark}
              iconTone="bg-slate-100 text-slate-600"
            />
            <StatCard
              label="Applied"
              value={summary.statusCounts.APPLIED}
              icon={Send}
              iconTone="bg-blue-50 text-blue-600"
            />
            <StatCard
              label="Interview"
              value={summary.statusCounts.INTERVIEW}
              icon={CalendarClock}
              iconTone="bg-amber-50 text-amber-600"
            />
            <StatCard
              label="Offer"
              value={summary.statusCounts.OFFER}
              icon={Award}
              iconTone="bg-green-50 text-green-600"
            />
            <StatCard
              label="Rejected"
              value={summary.statusCounts.REJECTED}
              icon={XCircle}
              iconTone="bg-red-50 text-red-600"
            />
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <ActivityChart data={summary.applicationActivity} />
            </div>
            <div className="xl:col-span-5">
              <StatusDistributionChart
                statusCounts={summary.statusCounts}
                total={summary.totalApplications}
              />
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="rounded-xl border border-line bg-white shadow-card xl:col-span-7">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-ink">Recent Applications</h2>
                  <p className="text-xs text-ink-secondary">Latest updates across your pipeline</p>
                </div>
                <Link
                  to="/applications"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <ul className="divide-y divide-line">
                {summary.recentApplications.map((app) => (
                  <li key={app.id}>
                    <button
                      type="button"
                      onClick={() => setViewingApp(app)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${getAvatarTone(app.company)}`}
                          aria-hidden="true"
                        >
                          {getCompanyInitial(app.company)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{app.company}</p>
                          <p className="truncate text-xs text-ink-secondary">{app.position}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="hidden text-xs text-ink-secondary sm:inline">
                          {app.appliedAt ? formatCalendarDate(app.appliedAt) : 'Wishlist'}
                        </span>
                        <StatusBadge status={app.status} />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-line bg-white shadow-card xl:col-span-5">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-ink">Upcoming Follow-ups</h2>
                  <p className="text-xs text-ink-secondary">Reminders sorted by due date</p>
                </div>
                <Link
                  to="/follow-ups"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
                >
                  Manage
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              {summary.upcomingFollowUps.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
                  <BellRing className="h-6 w-6 text-slate-400" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-ink">All caught up!</p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Add a follow-up date on any application to stay reminded.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {summary.upcomingFollowUps.map((app) => {
                    const meta = getFollowUpLabel(app.followUpAt, summary.referenceDate);
                    return (
                      <li key={app.id}>
                        <button
                          type="button"
                          onClick={() => setViewingApp(app)}
                          className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">{app.company}</p>
                            <p className="truncate text-xs text-ink-secondary">{app.position}</p>
                          </div>
                          {meta ? (
                            <span
                              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                            >
                              {meta.text}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </>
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
