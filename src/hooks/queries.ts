import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { todayIso } from '../lib/dates';
import type {
  AdminStats,
  CoupleState,
  Instructor,
  ManageableRole,
  PersonRef,
  CyclesResponse,
  ChatMessage,
  Conversation,
  Appointment,
  AppointmentInput,
  Consent,
  DayNote,
  ConsentState,
  Locale,
  ManagedUser,
  Observation,
  ObservationData,
  User,
} from '../lib/types';

export const keys = {
  cycles: ['cycles'] as const,
  observations: ['observations'] as const,
  chat: ['chat'] as const,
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
    queryKey: [...keys.adminUser(id), 'chat'],
    queryFn: async () => (await api.get<{ messages: ChatMessage[] }>(`/admin/users/${id}/chat`)).messages,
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

// ---------- Appointments ----------

export const useAppointments = (enabled = true) =>
  useQuery({
    queryKey: ['appointments'],
    queryFn: async () => (await api.get<{ appointments: Appointment[] }>('/appointments')).appointments,
    enabled,
    refetchInterval: 5 * 60_000,
  });

export const useAdminAppointments = (enabled = true) =>
  useQuery({
    queryKey: ['admin', 'appointments'],
    queryFn: async () => (await api.get<{ appointments: Appointment[] }>('/admin/appointments')).appointments,
    enabled,
  });

export const useAdminUserAppointments = (id: string) =>
  useQuery({
    queryKey: [...keys.adminUser(id), 'appointments'],
    queryFn: async () => (await api.get<{ appointments: Appointment[] }>(`/admin/users/${id}/appointments`)).appointments,
  });

export const useAdminAppointment = (id: string) =>
  useQuery({
    queryKey: ['admin', 'appointment', id],
    queryFn: async () => (await api.get<{ appointment: Appointment }>(`/admin/appointments/${id}`)).appointment,
  });

export function useSaveSessionNotes(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.put<{ appointment: Appointment }>(`/admin/appointments/${id}/notes`, { body }),
    onSuccess: ({ appointment }) => {
      qc.setQueryData(['admin', 'appointment', id], appointment);
      void qc.invalidateQueries({ queryKey: keys.adminUser(appointment.user.id) });
    },
  });
}

export function useAppointmentActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin'] });
  return {
    create: useMutation({
      mutationFn: ({ userId, data }: { userId: string; data: AppointmentInput }) =>
        api.post<{ appointment: Appointment }>(`/admin/users/${userId}/appointments`, data),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, data }: { id: string; data: Partial<AppointmentInput> }) => api.patch<{ appointment: Appointment }>(`/admin/appointments/${id}`, data),
      onSuccess: refresh,
    }),
    cancel: useMutation({ mutationFn: (id: string) => api.delete(`/admin/appointments/${id}`), onSuccess: refresh }),
  };
}

export const useCalendarFeed = () =>
  useQuery({ queryKey: ['calendar', 'feed'], queryFn: () => api.get<{ url: string }>('/calendar/feed'), staleTime: Infinity });

export function useResetCalendarFeed() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ url: string }>('/calendar/feed/reset'),
    onSuccess: (data) => qc.setQueryData(['calendar', 'feed'], data),
  });
}

export function useClaimUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => api.post<{ user: User }>('/admin/users/claim', { email }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
}

// ---------- Consent signed with a digital certificate ----------

export const useConsent = (enabled = true) =>
  useQuery({ queryKey: ['consent'], queryFn: () => api.get<ConsentState>('/consent'), enabled, staleTime: 60_000 });

export function useUploadConsent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: Blob) => api.uploadPdf<{ consent: Consent }>('/consent', file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['consent'] }),
  });
}

export const useAdminUserConsent = (id: string) =>
  useQuery({
    queryKey: [...keys.adminUser(id), 'consent'],
    queryFn: () => api.get<ConsentState & { history: Consent[] }>(`/admin/users/${id}/consent`),
  });

// ---------- Chat (user ↔ instructor) ----------
/** The user's conversation with their instructor (refreshed every few seconds while open). */
export const useChat = (live = false) =>
  useQuery({
    queryKey: keys.chat,
    queryFn: () => api.get<{ instructor: PersonRef | null; messages: ChatMessage[] }>('/chat'),
    refetchInterval: live ? 5000 : false,
  });

export const useChatUnread = (enabled = true) =>
  useQuery({
    queryKey: [...keys.chat, 'unread'],
    queryFn: async () => (await api.get<{ total: number }>('/chat/unread')).total,
    refetchInterval: 30_000,
    enabled,
  });

export function useChatActions() {
  const qc = useQueryClient();
  return {
    send: useMutation({
      mutationFn: (data: { body: string; date?: string | null }) => api.post('/chat', data),
      onSuccess: () => qc.invalidateQueries({ queryKey: keys.chat }),
    }),
    read: useMutation({ mutationFn: () => api.post('/chat/read'), onSuccess: () => qc.invalidateQueries({ queryKey: keys.chat }) }),
  };
}

export const useUpdateProfile = () =>
  useMutation({
    mutationFn: (data: { firstName?: string; lastName?: string; locale?: Locale }) =>
      api.patch<{ user: User }>('/auth/me', data),
  });

export const useUploadAvatar = () =>
  useMutation({ mutationFn: (image: Blob) => api.uploadImage<{ user: User }>('/auth/me/avatar', image) });

export const useRemoveAvatar = () => useMutation({ mutationFn: () => api.delete<{ user: User }>('/auth/me/avatar') });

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
      mutationFn: (data: { email: string }) => api.post('/couple/requests', data),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['couple'] }),
    }),
    accept: useMutation({ mutationFn: (id: string) => api.post(`/couple/requests/${id}/accept`), onSuccess: refreshAll }),
    decline: useMutation({ mutationFn: (id: string) => api.post(`/couple/requests/${id}/decline`), onSuccess: () => qc.invalidateQueries({ queryKey: ['couple'] }) }),
    leave: useMutation({ mutationFn: () => api.delete('/couple'), onSuccess: refreshAll }),
  };
}

// ---------- Admin ----------
export const useAdminStats = (enabled = true) =>
  useQuery({ queryKey: keys.adminStats, queryFn: () => api.get<AdminStats>(`/admin/stats?today=${todayIso()}`), enabled });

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
        linkedAccount: (PersonRef & { email: string; sharesTheirChart: boolean }) | null;
      }>(`/admin/users/${id}`),
  });

export interface UserFormData {
  email: string;
  firstName: string;
  lastName: string;
  locale: Locale;
  role?: ManageableRole;
  adminId?: string | null;
  /** Initial password (create) or a new one set by staff (edit). */
  password?: string;
}

export const useAdminUserCycles = (id: string, enabled = true) =>
  useQuery({
    queryKey: [...keys.adminUser(id), 'cycles'],
    queryFn: () => api.get<CyclesResponse>(`/admin/users/${id}/cycles?today=${todayIso()}`),
    enabled,
  });

export const useAdminUserNotes = (id: string, enabled = true) =>
  useQuery({
    queryKey: [...keys.adminUser(id), 'notes'],
    queryFn: async () => (await api.get<{ notes: DayNote[] }>(`/admin/users/${id}/notes`)).notes,
    enabled,
  });

export function useSaveDayNote(id: string) {
  const qc = useQueryClient();
  const key = [...keys.adminUser(id), 'notes'];
  return useMutation({
    mutationFn: ({ date, body }: { date: string; body: string }) => api.put<{ note: DayNote | null }>(`/admin/users/${id}/notes/${date}`, { body }),
    onSuccess: ({ note }, { date }) =>
      qc.setQueryData<DayNote[]>(key, (prev = []) => [...prev.filter((n) => n.date !== date), ...(note ? [note] : [])].sort((a, b) => a.date.localeCompare(b.date))),
  });
}

export const useAdminUserChat = (id: string, live = false) =>
  useQuery({
    queryKey: [...keys.adminUser(id), 'chat'],
    queryFn: async () => (await api.get<{ messages: ChatMessage[] }>(`/admin/users/${id}/chat`)).messages,
    refetchInterval: live ? 5000 : false,
  });

export const useAdminConversations = (live = false) =>
  useQuery({
    queryKey: ['admin', 'chat', 'conversations'],
    queryFn: async () => (await api.get<{ conversations: Conversation[] }>('/admin/chat/conversations')).conversations,
    refetchInterval: live ? 10_000 : false,
  });

export const useAdminChatUnread = (enabled = true) =>
  useQuery({
    queryKey: ['admin', 'chat', 'unread'],
    queryFn: async () => (await api.get<{ total: number }>('/admin/chat/unread')).total,
    refetchInterval: 30_000,
    enabled,
  });

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: UserFormData) => api.post<{ user: User; emailSent: boolean }>('/admin/users', data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useAdminUserActions(id: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin'] });
  return {
    update: useMutation({
      mutationFn: (data: Partial<UserFormData> & { status?: 'ACTIVE' | 'DISABLED' }) =>
        api.patch<{ user: User }>(`/admin/users/${id}`, data),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: () => api.delete(`/admin/users/${id}`), onSuccess: refresh }),
    sendMessage: useMutation({
      mutationFn: (data: { body: string; date?: string | null }) => api.post(`/admin/users/${id}/chat`, data),
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: [...keys.adminUser(id), 'chat'] });
        void qc.invalidateQueries({ queryKey: ['admin', 'chat', 'conversations'] });
      },
    }),
    readChat: useMutation({
      mutationFn: () => api.post(`/admin/users/${id}/chat/read`),
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: ['admin', 'chat'] });
        void qc.invalidateQueries({ queryKey: keys.adminUsers });
      },
    }),
  };
}
