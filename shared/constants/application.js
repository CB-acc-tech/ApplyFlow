export const APPLICATION_STATUSES = ['WISHLIST', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED'];

export const ACTIVE_APPLICATION_STATUSES = ['APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED'];

export const WORK_MODES = ['REMOTE', 'HYBRID', 'ON_SITE'];

export const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT'];

export const SORTABLE_APPLICATION_FIELDS = [
  'updatedAt',
  'createdAt',
  'appliedAt',
  'followUpAt',
  'company',
  'position',
  'status',
];

export const STATUS_LABELS = {
  WISHLIST: 'Wishlist',
  APPLIED: 'Applied',
  INTERVIEW: 'Interview',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
};

export const WORK_MODE_LABELS = {
  REMOTE: 'Remote',
  HYBRID: 'Hybrid',
  ON_SITE: 'On-site',
};

export const JOB_TYPE_LABELS = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  INTERNSHIP: 'Internship',
  CONTRACT: 'Contract',
};

export const STATUS_META = {
  WISHLIST: {
    label: 'Wishlist',
    color: '#64748B',
    bgClass: 'bg-slate-100',
    textClass: 'text-slate-700',
    borderClass: 'border-slate-200',
    dotClass: 'bg-slate-500',
  },
  APPLIED: {
    label: 'Applied',
    color: '#4F46E5',
    bgClass: 'bg-indigo-50',
    textClass: 'text-indigo-700',
    borderClass: 'border-indigo-200',
    dotClass: 'bg-indigo-600',
  },
  INTERVIEW: {
    label: 'Interview',
    color: '#D97706',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    dotClass: 'bg-amber-600',
  },
  OFFER: {
    label: 'Offer',
    color: '#16A34A',
    bgClass: 'bg-green-50',
    textClass: 'text-green-700',
    borderClass: 'border-green-200',
    dotClass: 'bg-green-600',
  },
  REJECTED: {
    label: 'Rejected',
    color: '#DC2626',
    bgClass: 'bg-red-50',
    textClass: 'text-red-700',
    borderClass: 'border-red-200',
    dotClass: 'bg-red-600',
  },
};
