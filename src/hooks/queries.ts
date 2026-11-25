import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { todayIso } from '../lib/dates';
import type {
  AdminStats,
  CoupleState,
  Relationship,
  Instructor,
  ManageableRole,
  PersonRef,
  CyclesResponse,
  FeedbackItem,
  Locale,
  ManagedUser,
  Observation,
  ObservationData,
  User,
} from '../lib/types';

export interface InvitationResult {
  emailSent: boolean;
  invitationUrl?: string;
}

export const keys = {
  cycles: ['cycles'] as const,
  observations: ['observations'] as const,
  feedback: ['feedback'] as const,
  adminUsers: ['admin', 'users'] as const,
  adminStats: ['admin', 'stats'] as const,
  adminUser: (id: string) => ['admin', 'user', id] as const,
};

// ---------- User ----------
export const useCycles = () =>
  useQuery({ queryKey: keys.cycles, queryFn: () => api.get<CyclesResponse>(`/cycles?today=${todayIso()}`) });

/** Observation of a day already present in the cached chart (undefined if the chart does not cover it). */
function observationFromCycles(qc: QueryClient, date: string): Observation | null | undefined {
  const data = qc.getQueryData<CyclesResponse>(keys.cycles);
  for (const cycle of data?.cycles ?? []) {
    if (date < cycle.startDate || date > cycle.endDate) continue;
    return cycle.days.find((d) => d.date === date)?.observation ?? null;
  }
  return undefined;
}

export function useObservation(date: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: [...keys.observations, date],
    queryFn: async () =>
      (await api.get<{ observations: Observation[] }>(`/observations?from=${date}&to=${date}`)).observations[0] ?? null,
    // Instant render from the chart cache; refetched in the background only if that cache is stale.
    initialData: () => observationFromCycles(qc, date),
    initialDataUpdatedAt: () => qc.getQueryState(keys.cycles)?.dataUpdatedAt,
  });
}

/** Warms the cache of an admin's user page (called on hover / touch of a row). */
export function prefetchAdminUser(qc: QueryClient, id: string) {
  void qc.prefetchQuery({ queryKey: keys.adminUser(id), queryFn: () => api.get(`/admin/users/${id}`) });
  void qc.prefetchQuery({ queryKey: [...keys.adminUser(id), 'cycles'], queryFn: () => api.get(`/admin/users/${id}/cycles?today=${todayIso()}`) });
  void qc.prefetchQuery({
    queryKey: [...keys.adminUser(id), 'feedback'],
    queryFn: async () => (await api.get<{ feedback: FeedbackItem[] }>(`/admin/users/${id}/feedback`)).feedback,
  });
}

export function useSaveObservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ date, data }: { date: string; data: ObservationData }) =>
      api.put<{ observation: Observation }>(`/observations/${date}`, data),
    onSuccess: ({ observation }) => {
      qc.setQueryData([...keys.observations, observation.date], observation);
      void qc.invalidateQueries({ queryKey: keys.cycles });
    },
  });
}

export function useDeleteObservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (date: string) => api.delete(`/observations/${date}`),
    onSuccess: (_d, date) => {
      qc.setQueryData([...keys.observations, date], null);
      void qc.invalidateQueries({ queryKey: keys.cycles });
    },
  });
}

export const useFeedback = () =>
  useQuery({ queryKey: keys.feedback, queryFn: async () => (await api.get<{ feedback: FeedbackItem[] }>('/feedback')).feedback });

export function useMarkFeedbackRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/feedback/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.feedback }),
  });
}

export const useUpdateProfile = () =>
  useMutation({
    mutationFn: (data: { firstName?: string; lastName?: string; locale?: Locale }) =>
      api.patch<{ user: User }>('/auth/me', data),
  });

export const useChangePassword = () =>
  useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) => api.post('/auth/me/password', data),
  });

// ---------- Couple (shared chart) ----------
export const useCouple = () => useQuery({ queryKey: ['couple'], queryFn: () => api.get<CoupleState>('/couple') });

export function useCoupleActions() {
  const qc = useQueryClient();
  // Linking / unlinking changes which chart is shown everywhere: refresh everything.
  const refreshAll = () => qc.invalidateQueries();
  return {
    request: useMutation({
      mutationFn: (data: { email: string; relationship: Relationship; chartOwner: 'ME' | 'PARTNER' }) => api.post('/couple/requests', data),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['couple'] }),
    }),
    accept: useMutation({ mutationFn: (id: string) => api.post(`/couple/requests/${id}/accept`), onSuccess: refreshAll }),
    decline: useMutation({ mutationFn: (id: string) => api.post(`/couple/requests/${id}/decline`), onSuccess: () => qc.invalidateQueries({ queryKey: ['couple'] }) }),
    leave: useMutation({ mutationFn: () => api.delete('/couple'), onSuccess: refreshAll }),
  };
}

// ---------- Admin ----------
export const useAdminStats = () =>
  useQuery({ queryKey: keys.adminStats, queryFn: () => api.get<AdminStats>(`/admin/stats?today=${todayIso()}`) });

export const useAdminUsers = (filters: { adminId?: string } = {}) =>
  useQuery({
    queryKey: [...keys.adminUsers, filters],
    queryFn: async () =>
      (await api.get<{ users: ManagedUser[] }>(`/admin/users?today=${todayIso()}${filters.adminId ? `&adminId=${filters.adminId}` : ''}`)).users,
  });

export const useInstructors = (enabled: boolean) =>
  useQuery({
    queryKey: ['admin', 'instructors'],
    queryFn: async () => (await api.get<{ instructors: Instructor[] }>('/admin/instructors')).instructors,
    enabled,
  });

export const useAdminUser = (id: string) =>
  useQuery({
    queryKey: keys.adminUser(id),
    queryFn: () =>
      api.get<{
        user: User;
        instructor: PersonRef | null;
        partner: (PersonRef & { email: string; relationship: Relationship; sharesTheirChart: boolean }) | null;
      }>(`/admin/users/${id}`),
  });

export interface UserFormData {
  email: string;
  firstName: string;
  lastName: string;
  locale: Locale;
  role?: ManageableRole;
  adminId?: string | null;
}

export const useAdminUserCycles = (id: string) =>
  useQuery({
    queryKey: [...keys.adminUser(id), 'cycles'],
    queryFn: () => api.get<CyclesResponse>(`/admin/users/${id}/cycles?today=${todayIso()}`),
  });

export const useAdminUserFeedback = (id: string) =>
  useQuery({
    queryKey: [...keys.adminUser(id), 'feedback'],
    queryFn: async () => (await api.get<{ feedback: FeedbackItem[] }>(`/admin/users/${id}/feedback`)).feedback,
  });

export function useInviteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: UserFormData) => api.post<{ user: User } & InvitationResult>('/admin/users', data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useAdminUserActions(id: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin'] });
  return {
    resend: useMutation({ mutationFn: () => api.post<InvitationResult>(`/admin/users/${id}/resend-invitation`) }),
    update: useMutation({
      mutationFn: (data: Partial<UserFormData> & { status?: 'ACTIVE' | 'DISABLED' }) =>
        api.patch<{ user: User; invitation?: InvitationResult }>(`/admin/users/${id}`, data),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: () => api.delete(`/admin/users/${id}`), onSuccess: refresh }),
    sendFeedback: useMutation({
      mutationFn: (data: { body: string; date?: string | null }) => api.post(`/admin/users/${id}/feedback`, data),
      onSuccess: () => qc.invalidateQueries({ queryKey: [...keys.adminUser(id), 'feedback'] }),
    }),
  };
}
