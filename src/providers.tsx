import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from './auth/AuthProvider';
import { SlowServerNotice } from './components/SlowServerNotice';
import { PwaNotices } from './components/pwa/PwaNotices';
import { ToastProvider } from './components/ui/Toast';
import { useGlassPointer } from './hooks/useGlassPointer';
import { useTheme } from './hooks/useTheme';
import { ApiError } from './lib/api';

function ThemeSync() {
  useTheme();
  useGlassPointer();
  return null;
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data stays fresh for 1 min: going back and forth between routes does not refetch.
        staleTime: 60_000,
        refetchOnWindowFocus: true,
        retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2,
      },
    },
  });
}

export function Providers({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <ThemeSync />
          <SlowServerNotice />
          <PwaNotices />
          {children}
        </AuthProvider>
      </ToastProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
