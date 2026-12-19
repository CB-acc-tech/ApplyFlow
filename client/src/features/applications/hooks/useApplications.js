import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { applicationsApi, dashboardApi } from '../applications.api.js';
import { APPLICATION_STATUSES, ACTIVE_APPLICATION_STATUSES } from '@applyflow/shared/constants/application.js';
import { getTodayDateString } from '@applyflow/shared/utils/date.js';

export const QUERY_KEYS = {
  list: (filters) => ['applications', 'list', filters],
  listsAll: ['applications', 'list'],
  detail: (id) => ['applications', 'detail', id],
  board: (filters) => ['applications', 'board', filters],
  boardsAll: ['applications', 'board'],
  followUps: ['applications', 'follow-ups'],
  dashboard: ['dashboard', 'summary'],
};

function invalidateApplicationViews(queryClient) {
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.listsAll });
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.boardsAll });
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.followUps });
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
}

export function useApplications(filters) {
  return useQuery({
    queryKey: QUERY_KEYS.list(filters),
    queryFn: () => applicationsApi.list(filters),
    placeholderData: (previousData) => previousData,
  });
}

export function useBoardApplications(filters = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.board(filters),
    queryFn: () => applicationsApi.getBoard(filters),
  });
}

export function useFollowUps() {
  return useQuery({
    queryKey: QUERY_KEYS.followUps,
    queryFn: applicationsApi.getFollowUps,
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: QUERY_KEYS.dashboard,
    queryFn: dashboardApi.getSummary,
  });
}

export function useCreateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: applicationsApi.create,
    onSuccess: (created) => {
      invalidateApplicationViews(queryClient);
      toast.success(`Added ${created.company} to your tracker.`);
    },
    onError: (error) => {
      if (!error?.fields) {
        toast.error(error?.message || 'Failed to create application.');
      }
    },
  });
}

export function useUpdateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: applicationsApi.update,
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(QUERY_KEYS.detail(variables.id), updated);
      invalidateApplicationViews(queryClient);
      if (variables?.payload?.completeFollowUp) {
        toast.success(`Follow-up marked complete for ${updated.company}.`);
      } else {
        toast.success(`Updated ${updated.company}.`);
      }
    },
    onError: (error) => {
      if (!error?.fields) {
        toast.error(error?.message || 'Failed to update application.');
      }
    },
  });
}

export function useDeleteApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: applicationsApi.remove,
    onSuccess: (_result, deletedId) => {
      queryClient.removeQueries({ queryKey: QUERY_KEYS.detail(deletedId) });
      invalidateApplicationViews(queryClient);
      toast.success('Application deleted.');
    },
    onError: (error) => {
      toast.error(error?.message || 'Failed to delete application.');
    },
  });
}

/**
 * Updates an application's status with optimistic cache updates across all Kanban
 * board queries, plus clean rollback on failure.
 */
export function useUpdateApplicationStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['applications', 'update-status'],
    mutationFn: applicationsApi.updateStatus,
    onMutate: async ({ id, status: nextStatus }) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.boardsAll });
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.listsAll });

      const previousBoards = queryClient.getQueriesData({ queryKey: QUERY_KEYS.boardsAll });
      const previousLists = queryClient.getQueriesData({ queryKey: QUERY_KEYS.listsAll });

      // Optimistically update every cached board query
      queryClient.setQueriesData({ queryKey: QUERY_KEYS.boardsAll }, (oldData) => {
        if (!oldData?.columns) return oldData;

        let movedItem = null;
        const nextColumns = {};

        for (const colStatus of APPLICATION_STATUSES) {
          const items = oldData.columns[colStatus] || [];
          const found = items.find((item) => item.id === id);
          if (found) {
            movedItem = found;
            nextColumns[colStatus] = items.filter((item) => item.id !== id);
          } else {
            nextColumns[colStatus] = [...items];
          }
        }

        if (!movedItem) return oldData;

        const updatedItem = {
          ...movedItem,
          status: nextStatus,
          appliedAt:
            ACTIVE_APPLICATION_STATUSES.includes(nextStatus) && !movedItem.appliedAt
              ? getTodayDateString()
              : movedItem.appliedAt,
        };

        nextColumns[nextStatus] = [updatedItem, ...(nextColumns[nextStatus] || [])];

        return {
          ...oldData,
          columns: nextColumns,
        };
      });

      // Optimistically reflect status inside cached table lists
      queryClient.setQueriesData({ queryKey: QUERY_KEYS.listsAll }, (oldData) => {
        if (!oldData?.items) return oldData;
        return {
          ...oldData,
          items: oldData.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: nextStatus,
                  appliedAt:
                    ACTIVE_APPLICATION_STATUSES.includes(nextStatus) && !item.appliedAt
                      ? getTodayDateString()
                      : item.appliedAt,
                }
              : item
          ),
        };
      });

      return { previousBoards, previousLists };
    },
    onError: (error, _variables, context) => {
      if (context?.previousBoards) {
        for (const [key, data] of context.previousBoards) {
          queryClient.setQueryData(key, data);
        }
      }
      if (context?.previousLists) {
        for (const [key, data] of context.previousLists) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(error?.message || 'Failed to update status. Changes were reverted.');
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(QUERY_KEYS.detail(updated.id), updated);
      toast.success(`Moved ${updated.company} to ${updated.status.charAt(0) + updated.status.slice(1).toLowerCase()}.`);
    },
    onSettled: () => {
      // Only refetch once rapid sequential status mutations settle to avoid clobbering optimistic state.
      if (queryClient.isMutating({ mutationKey: ['applications', 'update-status'] }) <= 1) {
        invalidateApplicationViews(queryClient);
      }
    },
  });
}
