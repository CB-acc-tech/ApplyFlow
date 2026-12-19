import { useState, useMemo } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  closestCorners,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus,
  Search,
  Pencil,
  GripVertical,
  BellRing,
  Calendar,
  KanbanSquare,
} from 'lucide-react';
import {
  APPLICATION_STATUSES,
  WORK_MODES,
  STATUS_LABELS,
  STATUS_META,
  WORK_MODE_LABELS,
} from '@applyflow/shared/constants/application.js';
import {
  useBoardApplications,
  useUpdateApplicationStatus,
  useDeleteApplication,
} from '../features/applications/hooks/useApplications.js';
import { ApplicationFormModal } from '../features/applications/components/ApplicationFormModal.jsx';
import { ApplicationDetailsModal } from '../features/applications/components/ApplicationDetailsModal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { WorkModeBadge } from '../components/ui/Badge.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import {
  formatShortCalendarDate,
  getAvatarTone,
  getCompanyInitial,
  getFollowUpLabel,
} from '../utils/format.js';

function BoardCardContent({
  application,
  onEdit,
  onView,
  onStatusChange,
  dragHandleProps = null,
  isOverlay = false,
}) {
  const followUpMeta = getFollowUpLabel(application.followUpAt);

  return (
    <div
      className={`rounded-xl border border-line bg-white p-3.5 transition-shadow ${
        isOverlay ? 'shadow-elevated ring-2 ring-primary/30 rotate-1' : 'shadow-card hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${getAvatarTone(application.company)}`}
            aria-hidden="true"
          >
            {getCompanyInitial(application.company)}
          </div>
          <button
            type="button"
            onClick={() => onView?.(application)}
            className="min-w-0 text-left"
          >
            <p className="truncate text-sm font-semibold text-ink hover:text-primary">
              {application.company}
            </p>
            <p className="truncate text-xs text-ink-secondary">{application.position}</p>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {!isOverlay ? (
            <>
              <button
                type="button"
                onClick={() => onEdit?.(application)}
                aria-label={`Edit ${application.company}`}
                className="rounded p-1 text-ink-secondary hover:bg-slate-100 hover:text-ink"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Drag ${application.company}`}
                className="cursor-grab rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-ink active:cursor-grabbing touch-none"
                {...dragHandleProps}
              >
                <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <WorkModeBadge workMode={application.workMode} />
        {followUpMeta ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${followUpMeta.badgeClass}`}
          >
            <BellRing className="h-3 w-3" aria-hidden="true" />
            {followUpMeta.text}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
        <span className="inline-flex items-center gap-1 text-[11px] text-ink-secondary">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          {application.appliedAt ? formatShortCalendarDate(application.appliedAt) : 'Not applied'}
        </span>

        {!isOverlay ? (
          <select
            aria-label={`Move ${application.company} to stage`}
            value={application.status}
            onChange={(e) => onStatusChange?.(application.id, e.target.value)}
            className="rounded-md border border-line bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          >
            {APPLICATION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        ) : null}
      </div>
    </div>
  );
}

function DraggableBoardCard({ application, onEdit, onView, onStatusChange }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: application.id,
    data: { status: application.status, application },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <BoardCardContent
        application={application}
        onEdit={onEdit}
        onView={onView}
        onStatusChange={onStatusChange}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

function BoardColumn({ status, items, onEdit, onView, onStatusChange, onAddToColumn }) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { type: 'column', status },
  });

  const meta = STATUS_META[status];

  return (
    <section
      ref={setNodeRef}
      aria-label={`${meta.label} column`}
      className={`flex min-h-[420px] w-[280px] shrink-0 flex-col rounded-xl border transition-colors lg:w-auto lg:min-w-0 lg:flex-1 ${
        isOver ? 'border-primary bg-primary-light/40' : 'border-line bg-slate-100/70'
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: meta.color }}
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-ink">{meta.label}</h2>
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-ink-secondary shadow-card tabular-nums">
            {items.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onAddToColumn(status)}
          aria-label={`Add application to ${meta.label}`}
          className="rounded-md p-1 text-ink-secondary hover:bg-white hover:text-ink"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 space-y-2.5 px-2.5 pb-3">
        {items.length === 0 ? (
          <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-300/80 px-3 text-center">
            <p className="text-xs text-ink-secondary">Drop a card here</p>
          </div>
        ) : (
          items.map((app) => (
            <DraggableBoardCard
              key={app.id}
              application={app}
              onEdit={onEdit}
              onView={onView}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </section>
  );
}

export function BoardPage() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);
  const [workModeFilter, setWorkModeFilter] = useState('');

  const [activeId, setActiveId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [defaultFormStatus, setDefaultFormStatus] = useState('APPLIED');
  const [editingApp, setEditingApp] = useState(null);
  const [viewingApp, setViewingApp] = useState(null);
  const [deletingApp, setDeletingApp] = useState(null);

  const filters = {
    search: debouncedSearch || undefined,
    workMode: workModeFilter || undefined,
  };

  const { data, isLoading, isError, error, refetch } = useBoardApplications(filters);
  const statusMutation = useUpdateApplicationStatus();
  const deleteMutation = useDeleteApplication();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const columns = useMemo(
    () =>
      data?.columns || {
        WISHLIST: [],
        APPLIED: [],
        INTERVIEW: [],
        OFFER: [],
        REJECTED: [],
      },
    [data]
  );

  const activeApplication = useMemo(() => {
    if (!activeId) return null;
    for (const status of APPLICATION_STATUSES) {
      const found = (columns[status] || []).find((item) => item.id === activeId);
      if (found) return found;
    }
    return null;
  }, [activeId, columns]);

  const handleStatusChange = (id, nextStatus) => {
    const currentStatus = APPLICATION_STATUSES.find((st) =>
      (columns[st] || []).some((item) => item.id === id)
    );
    if (currentStatus === nextStatus) return;
    statusMutation.mutate({ id, status: nextStatus });
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const targetStatus = APPLICATION_STATUSES.includes(over.id)
      ? over.id
      : over.data?.current?.status;
    if (!targetStatus) return;

    const sourceStatus = active.data?.current?.status;
    if (sourceStatus && sourceStatus !== targetStatus) {
      statusMutation.mutate({ id: active.id, status: targetStatus });
    }
  };

  const openAddToColumn = (status = 'APPLIED') => {
    setEditingApp(null);
    setDefaultFormStatus(status);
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
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">Kanban Board</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Drag cards between columns or use the stage selector for keyboard-friendly updates.
          </p>
        </div>
        <Button onClick={() => openAddToColumn('APPLIED')}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Application
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4 shadow-card sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Filter cards by company or role..."
            aria-label="Filter board cards"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm text-ink placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          aria-label="Filter board by work mode"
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
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {APPLICATION_STATUSES.map((st) => (
            <Skeleton key={st} className="h-[420px] rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load Kanban board"
          message={error?.message || 'Please try again.'}
          onRetry={refetch}
        />
      ) : data?.total === 0 && !searchInput && !workModeFilter ? (
        <EmptyState
          icon={KanbanSquare}
          title="Your pipeline board is empty"
          description="Add your first application to start dragging opportunities across stages."
          actions={
            <Button onClick={() => openAddToColumn('APPLIED')}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add your first application
            </Button>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <div className="flex gap-4 overflow-x-auto pb-4 thin-scrollbar">
            {APPLICATION_STATUSES.map((status) => (
              <BoardColumn
                key={status}
                status={status}
                items={columns[status] || []}
                onEdit={openEdit}
                onView={setViewingApp}
                onStatusChange={handleStatusChange}
                onAddToColumn={openAddToColumn}
              />
            ))}
          </div>

          <DragOverlay>
            {activeApplication ? (
              <div className="w-[260px]">
                <BoardCardContent application={activeApplication} isOverlay />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <ApplicationFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingApp(null);
        }}
        application={editingApp}
        defaultStatus={defaultFormStatus}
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
