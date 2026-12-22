import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useApi } from '../auth/AuthProvider.tsx';
import { UploadManager, type ActiveUpload } from '../lib/uploadManager.ts';

const UploadsContext = createContext<UploadManager | null>(null);

/**
 * Holds the video uploads for the whole signed-in website, so an upload goes on when the teacher opens another page.
 * While one runs, closing or reloading the tab asks for confirmation (E02-REQ-28).
 */
export function UploadsProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const manager = useMemo(
    () =>
      new UploadManager(api, (done) => {
        void queryClient.invalidateQueries({ queryKey: ['lesson', done.lessonId] });
        void queryClient.invalidateQueries({ queryKey: ['lessons', done.courseId] });
        void queryClient.invalidateQueries({ queryKey: ['video-uploads', done.lessonId] });
      }),
    [api, queryClient],
  );

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (!manager.hasRunning()) return;
      event.preventDefault();
      event.returnValue = ''; // the browser shows its own confirmation text
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [manager]);

  return <UploadsContext.Provider value={manager}>{children}</UploadsContext.Provider>;
}

/** The uploads of one lesson and the manager that controls them. */
export function useLessonUploads(lessonId: string): { uploads: ActiveUpload[]; manager: UploadManager } {
  const manager = useContext(UploadsContext);
  if (!manager) throw new Error('useLessonUploads needs UploadsProvider');
  const all = useSyncExternalStore(manager.subscribe, manager.getSnapshot);
  return { uploads: all.filter((u) => u.lessonId === lessonId), manager };
}
