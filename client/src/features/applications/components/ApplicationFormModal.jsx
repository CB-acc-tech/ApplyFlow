import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  APPLICATION_STATUSES,
  ACTIVE_APPLICATION_STATUSES,
  WORK_MODES,
  JOB_TYPES,
  STATUS_LABELS,
  WORK_MODE_LABELS,
  JOB_TYPE_LABELS,
} from '@applyflow/shared/constants/application.js';
import { applicationFormSchema } from '@applyflow/shared/validators/application.js';
import { getTodayDateString } from '@applyflow/shared/utils/date.js';
import { Modal } from '../../../components/ui/Modal.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { Select } from '../../../components/ui/Select.jsx';
import { Textarea } from '../../../components/ui/Textarea.jsx';
import {
  useCreateApplication,
  useUpdateApplication,
} from '../hooks/useApplications.js';

const STATUS_OPTIONS = APPLICATION_STATUSES.map((value) => ({
  value,
  label: STATUS_LABELS[value],
}));

const WORK_MODE_OPTIONS = WORK_MODES.map((value) => ({
  value,
  label: WORK_MODE_LABELS[value],
}));

const JOB_TYPE_OPTIONS = JOB_TYPES.map((value) => ({
  value,
  label: JOB_TYPE_LABELS[value],
}));

function buildDefaultValues(application, defaultStatus = 'WISHLIST') {
  if (application) {
    return {
      company: application.company || '',
      position: application.position || '',
      status: application.status || 'WISHLIST',
      location: application.location || '',
      workMode: application.workMode || 'REMOTE',
      jobType: application.jobType || 'FULL_TIME',
      jobUrl: application.jobUrl || '',
      salary: application.salary || '',
      appliedAt: application.appliedAt || '',
      followUpAt: application.followUpAt || '',
      notes: application.notes || '',
    };
  }

  const isActive = ACTIVE_APPLICATION_STATUSES.includes(defaultStatus);
  return {
    company: '',
    position: '',
    status: defaultStatus,
    location: '',
    workMode: 'REMOTE',
    jobType: 'FULL_TIME',
    jobUrl: '',
    salary: '',
    appliedAt: isActive ? getTodayDateString() : '',
    followUpAt: '',
    notes: '',
  };
}

export function ApplicationFormModal({
  isOpen,
  onClose,
  application = null,
  defaultStatus = 'APPLIED',
}) {
  const isEditing = Boolean(application);
  const createMutation = useCreateApplication();
  const updateMutation = useUpdateApplication();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: buildDefaultValues(application, defaultStatus),
  });

  const watchedStatus = watch('status');
  const watchedAppliedAt = watch('appliedAt');
  const isAppliedDateRequired = ACTIVE_APPLICATION_STATUSES.includes(watchedStatus);

  // Sync form defaults whenever modal opens or switches between records.
  useEffect(() => {
    if (isOpen) {
      reset(buildDefaultValues(application, defaultStatus));
    }
  }, [isOpen, application, defaultStatus, reset]);

  // Convenience: auto-fill today's UTC date when switching into an active status if empty.
  useEffect(() => {
    if (isOpen && isAppliedDateRequired && !watchedAppliedAt) {
      setValue('appliedAt', getTodayDateString(), { shouldValidate: true });
    }
  }, [isOpen, isAppliedDateRequired, watchedAppliedAt, setValue]);

  const applyServerErrors = (error) => {
    if (error?.fields && typeof error.fields === 'object') {
      for (const [field, message] of Object.entries(error.fields)) {
        setError(field, { type: 'server', message });
      }
      return;
    }
    setError('root', {
      type: 'server',
      message: error?.message || 'Unable to save application. Please try again.',
    });
  };

  const onSubmit = async (values) => {
    if (isPending) return;

    try {
      if (isEditing) {
        await updateMutation.mutateAsync({
          id: application.id,
          payload: values,
        });
      } else {
        await createMutation.mutateAsync(values);
      }
      onClose();
    } catch (error) {
      // Preserve form values so the user can fix errors and resubmit.
      applyServerErrors(error);
    }
  };

  const handleClose = () => {
    if (isPending) return;
    reset(buildDefaultValues(null, defaultStatus));
    onClose();
  };

  const formId = 'application-form';

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEditing ? 'Edit Application' : 'Add Application'}
      description={
        isEditing
          ? `Update details for ${application.company}.`
          : 'Track a new job opportunity in your pipeline.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={isPending}>
            {isEditing ? 'Save changes' : 'Add application'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {errors.root ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-danger"
          >
            {errors.root.message}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Company name"
            placeholder="e.g. Stripe"
            required
            error={errors.company?.message}
            {...register('company')}
          />
          <Input
            label="Job position"
            placeholder="e.g. Full Stack Developer"
            required
            error={errors.position?.message}
            {...register('position')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Status"
            required
            options={STATUS_OPTIONS}
            error={errors.status?.message}
            {...register('status')}
          />
          <Select
            label="Work mode"
            options={WORK_MODE_OPTIONS}
            error={errors.workMode?.message}
            {...register('workMode')}
          />
          <Select
            label="Job type"
            options={JOB_TYPE_OPTIONS}
            error={errors.jobType?.message}
            {...register('jobType')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Location"
            placeholder="e.g. Bengaluru or Remote"
            error={errors.location?.message}
            {...register('location')}
          />
          <Input
            label="Salary range"
            placeholder="e.g. 12–16 LPA or $120k"
            error={errors.salary?.message}
            {...register('salary')}
          />
        </div>

        <Input
          label="Job URL"
          type="url"
          placeholder="https://company.com/careers/role"
          error={errors.jobUrl?.message}
          {...register('jobUrl')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Application date"
            type="date"
            max={getTodayDateString()}
            required={isAppliedDateRequired}
            helperText={
              isAppliedDateRequired
                ? 'Required for submitted stages (UTC date).'
                : 'Optional while saved in Wishlist.'
            }
            error={errors.appliedAt?.message}
            {...register('appliedAt')}
          />
          <Input
            label="Follow-up date"
            type="date"
            helperText="Set a reminder to follow up on this role."
            error={errors.followUpAt?.message}
            {...register('followUpAt')}
          />
        </div>

        <Textarea
          label="Notes"
          rows={4}
          placeholder="Interview prep points, referral contact, key requirements..."
          error={errors.notes?.message}
          {...register('notes')}
        />
      </form>
    </Modal>
  );
}
