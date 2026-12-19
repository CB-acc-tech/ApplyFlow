import { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  CalendarPlus,
  Eye,
  AlertTriangle,
  Clock,
  Calendar,
} from 'lucide-react';
import { APPLICATION_STATUSES, STATUS_LABELS } from '@applyflow/shared/constants/application.js';
import {
  useFollowUps,
  useUpdateApplication,
  useUpdateApplicationStatus,
  useDeleteApplication,
} from '../features/applications/hooks/useApplications.js';
import { ApplicationFormModal } from '../features/applications/components/ApplicationFormModal.jsx';
import { ApplicationDetailsModal } from '../features/applications/components/ApplicationDetailsModal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { StatusBadge } from '../components/ui/Badge.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import {
  formatCalendarDate,
  getAvatarTone,
  getCompanyInitial,
  getFollowUpLabel,
} from '../utils/format.js';

function ReminderSection({
  title,
  description,
  items,
  icon: Icon,
  headerTone,
  referenceDate,
  completingId,
  onComplete,
  onReschedule,
  onView,
  onStatusChange,
}) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2.5">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${headerTone}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-ink">
            {title}{' '}
            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-ink-secondary tabular-nums">
              {items.length}
            </span>
          </h2>
          <p className="text-xs text-ink-secondary">{description}</p>
        </div>
      </div>

      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white shadow-card">
        {items.map((app) => {
          const meta = getFollowUpLabel(app.followUpAt, referenceDate);
          return (
            <div
              key={app.id}
              className="flex flex-col gap-4 p-4 transition-colors hover:bg-slate-50/70 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${getAvatarTone(app.company)}`}
                  aria-hidden="true"
                >
                  {getCompanyInitial(app.company)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onView(app)}
                      className="text-sm font-semibold text-ink hover:text-primary"
                    >
                      {app.company}
                    </button>
                    <StatusBadge status={app.status} />
                    {meta ? (
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                      >
                        {meta.text}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink-secondary">{app.position}</p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Follow-up date:{' '}
                    <span className="font-medium text-ink">
                      {formatCalendarDate(app.followUpAt)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                <select
                  aria-label={`Update status for ${app.company}`}
                  value={app.status}
                  onChange={(e) => onStatusChange(app.id, e.target.value)}
                  className="h-8 rounded-lg border border-line bg-white px-2.5 text-xs font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {APPLICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
                <Button variant="secondary" size="sm" onClick={() => onView(app)}>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  View
                </Button>
                <Button variant="secondary" size="sm" onClick={() => onReschedule(app)}>
                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Reschedule
                </Button>
                <Button
                  size="sm"
                  loading={completingId === app.id}
                  onClick={() => onComplete(app)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Done
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function FollowUpsPage() {
  const { data, isLoading, isError, error, refetch } = useFollowUps();
  const updateMutation = useUpdateApplication();
  const statusMutation = useUpdateApplicationStatus();
  const deleteMutation = useDeleteApplication();

  const [completingId, setCompletingId] = useState(null);
  const [reschedulingApp, setReschedulingApp] = useState(null);
  const [newFollowUpDate, setNewFollowUpDate] = useState('');
  const [rescheduleError, setRescheduleError] = useState('');

  const [viewingApp, setViewingApp] = useState(null);
  const [editingApp, setEditingApp] = useState(null);
  const [deletingApp, setDeletingApp] = useState(null);

  const handleComplete = async (app) => {
    setCompletingId(app.id);
    try {
      await updateMutation.mutateAsync({
        id: app.id,
        payload: { completeFollowUp: true },
      });
    } finally {
      setCompletingId(null);
    }
  };

  const openReschedule = (app) => {
    setReschedulingApp(app);
    setNewFollowUpDate(app.followUpAt || '');
    setRescheduleError('');
  };

  const handleRescheduleSubmit = async (event) => {
    event.preventDefault();
    if (!newFollowUpDate) {
      setRescheduleError('Please select a follow-up date.');
      return;
    }
    try {
      await updateMutation.mutateAsync({
        id: reschedulingApp.id,
        payload: { followUpAt: newFollowUpDate },
      });
      setReschedulingApp(null);
    } catch (err) {
      setRescheduleError(err?.fields?.followUpAt || err?.message || 'Unable to reschedule.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">Follow-ups</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Stay proactive with overdue, today&apos;s, and upcoming reminders (UTC calendar dates).
          </p>
        </div>
        {data ? (
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-red-700 tabular-nums">
              {data.counts.overdue} overdue
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-700 tabular-nums">
              {data.counts.today} today
            </span>
            <span className="rounded-full border border-line bg-white px-3 py-1 text-ink-secondary tabular-nums">
              {data.counts.upcoming} upcoming
            </span>
          </div>
        ) : null}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load follow-ups"
          message={error?.message || 'Please try again.'}
          onRetry={refetch}
        />
      ) : data?.counts.total === 0 ? (
        <EmptyState
          icon={BellRing}
          title="No active follow-ups"
          description="You are completely caught up! Set a follow-up date when adding or editing an application to see reminders here."
        />
      ) : (
        <div className="space-y-8">
          <ReminderSection
            title="Overdue"
            description="Follow-ups that passed their scheduled date"
            items={data.overdue}
            icon={AlertTriangle}
            headerTone="bg-red-100 text-danger"
            referenceDate={data.referenceDate}
            completingId={completingId}
            onComplete={handleComplete}
            onReschedule={openReschedule}
            onView={setViewingApp}
            onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
          />

          <ReminderSection
            title="Today"
            description="Action items due today"
            items={data.today}
            icon={Clock}
            headerTone="bg-amber-100 text-warning"
            referenceDate={data.referenceDate}
            completingId={completingId}
            onComplete={handleComplete}
            onReschedule={openReschedule}
            onView={setViewingApp}
            onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
          />

          <ReminderSection
            title="Upcoming"
            description="Scheduled reminders coming up next"
            items={data.upcoming}
            icon={Calendar}
            headerTone="bg-indigo-100 text-primary"
            referenceDate={data.referenceDate}
            completingId={completingId}
            onComplete={handleComplete}
            onReschedule={openReschedule}
            onView={setViewingApp}
            onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
          />
        </div>
      )}

      {/* Reschedule modal */}
      <Modal
        isOpen={Boolean(reschedulingApp)}
        onClose={() => setReschedulingApp(null)}
        title="Reschedule follow-up"
        description={
          reschedulingApp
            ? `${reschedulingApp.company} — ${reschedulingApp.position}`
            : ''
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReschedulingApp(null)}>
              Cancel
            </Button>
            <Button type="submit" form="reschedule-form" loading={updateMutation.isPending}>
              Save date
            </Button>
          </>
        }
      >
        <form id="reschedule-form" onSubmit={handleRescheduleSubmit} className="space-y-4">
          <Input
            label="New follow-up date"
            type="date"
            required
            value={newFollowUpDate}
            onChange={(e) => {
              setNewFollowUpDate(e.target.value);
              setRescheduleError('');
            }}
            error={rescheduleError}
          />
        </form>
      </Modal>

      <ApplicationFormModal
        isOpen={Boolean(editingApp)}
        onClose={() => setEditingApp(null)}
        application={editingApp}
      />

      <ApplicationDetailsModal
        application={viewingApp}
        isOpen={Boolean(viewingApp)}
        onClose={() => setViewingApp(null)}
        onEdit={setEditingApp}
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
            ? `Are you sure you want to delete your application for ${deletingApp.position} at ${deletingApp.company}?`
            : ''
        }
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onConfirm={async () => {
          if (!deletingApp) return;
          await deleteMutation.mutateAsync(deletingApp.id);
          setDeletingApp(null);
        }}
        onClose={() => setDeletingApp(null)}
      />
    </div>
  );
}
