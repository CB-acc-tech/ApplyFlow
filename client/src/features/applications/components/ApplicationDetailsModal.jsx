import {
  MapPin,
  Briefcase,
  Calendar,
  BellRing,
  ExternalLink,
  DollarSign,
  Pencil,
  Trash2,
  Clock,
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  JOB_TYPE_LABELS,
  STATUS_LABELS,
  WORK_MODE_LABELS,
} from '@applyflow/shared/constants/application.js';
import { Modal } from '../../../components/ui/Modal.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { StatusBadge, WorkModeBadge } from '../../../components/ui/Badge.jsx';
import {
  formatCalendarDate,
  formatTimestamp,
  getAvatarTone,
  getCompanyInitial,
  getFollowUpLabel,
} from '../../../utils/format.js';

export function ApplicationDetailsModal({
  application,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  isUpdatingStatus = false,
}) {
  if (!application) return null;

  const followUpMeta = getFollowUpLabel(application.followUpAt);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={application.company}
      description={application.position}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button
            variant="dangerOutline"
            size="sm"
            onClick={() => {
              onClose();
              onDelete?.(application);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </Button>
          <div className="flex items-center gap-2">
            {application.jobUrl ? (
              <a
                href={application.jobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-medium text-ink shadow-card hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open job link
              </a>
            ) : null}
            <Button
              size="sm"
              onClick={() => {
                onClose();
                onEdit?.(application);
              }}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-slate-50/70 p-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-semibold ${getAvatarTone(application.company)}`}
              aria-hidden="true"
            >
              {getCompanyInitial(application.company)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={application.status} />
                <WorkModeBadge workMode={application.workMode} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="detail-status-select" className="text-xs font-medium text-ink-secondary">
              Move stage
            </label>
            <select
              id="detail-status-select"
              value={application.status}
              disabled={isUpdatingStatus}
              onChange={(e) => onStatusChange?.(application.id, e.target.value)}
              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            >
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-line p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Location
            </dt>
            <dd className="mt-1 text-sm font-medium text-ink">
              {application.location || 'Not specified'}
            </dd>
          </div>

          <div className="rounded-lg border border-line p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
              <DollarSign className="h-3.5 w-3.5" aria-hidden="true" />
              Compensation
            </dt>
            <dd className="mt-1 text-sm font-medium text-ink">
              {application.salary || 'Not specified'}
            </dd>
          </div>

          <div className="rounded-lg border border-line p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              Job type & mode
            </dt>
            <dd className="mt-1 text-sm font-medium text-ink">
              {JOB_TYPE_LABELS[application.jobType] || application.jobType} ·{' '}
              {WORK_MODE_LABELS[application.workMode] || application.workMode}
            </dd>
          </div>

          <div className="rounded-lg border border-line p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Applied date
            </dt>
            <dd className="mt-1 text-sm font-medium text-ink">
              {application.appliedAt ? formatCalendarDate(application.appliedAt) : 'Not applied yet'}
            </dd>
          </div>

          <div className="rounded-lg border border-line p-3.5 sm:col-span-2">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              Follow-up reminder
            </dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
              {application.followUpAt ? (
                <>
                  <span>{formatCalendarDate(application.followUpAt)}</span>
                  {followUpMeta ? (
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${followUpMeta.badgeClass}`}
                    >
                      {followUpMeta.text}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className="font-normal text-ink-secondary">No active follow-up scheduled</span>
              )}
            </dd>
          </div>
        </dl>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
            Notes
          </h3>
          <div className="mt-2 rounded-lg border border-line bg-slate-50/50 p-4">
            {application.notes ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {application.notes}
              </p>
            ) : (
              <p className="text-sm italic text-ink-secondary">No notes added yet.</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line pt-4 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Created {formatTimestamp(application.createdAt)}
          </span>
          <span>Last updated {formatTimestamp(application.updatedAt)}</span>
        </div>
      </div>
    </Modal>
  );
}
