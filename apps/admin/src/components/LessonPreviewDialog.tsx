import { useQuery } from '@tanstack/react-query';
import { LessonView } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { Modal, secondaryButtonClass } from './Modal.tsx';

/**
 * "Xem như học viên" (E02-REQ-22, 23): the lesson in a phone frame, drawn by the same package the learner app uses
 * (AD-26). Works for draft, published and hidden lessons. It only reads, so it writes no learning record (E02-REQ-24).
 */
export function LessonPreviewDialog({ lessonId, lessonNumber, onClose }: { lessonId: string; lessonNumber?: number; onClose: () => void }) {
  const api = useApi();
  // Always the saved lesson, never a cached copy: the teacher may have just changed it.
  const content = useQuery({ queryKey: ['lesson-preview', lessonId], queryFn: () => api.getLessonContent(lessonId), gcTime: 0, staleTime: 0 });

  return (
    <Modal title={vi.lessonDetail.previewTitle} onClose={onClose}>
      <p className="mb-4 text-admin-ink-secondary">{vi.lessonDetail.previewHint}</p>
      <div className="flex justify-center">
        <div
          data-testid="phone-frame"
          className="h-[min(760px,66vh)] w-[390px] max-w-full overflow-hidden rounded-[36px] border-[10px] border-admin-ink bg-surface"
        >
          <div className="h-full overflow-y-auto">
            {content.isPending && <p className="p-6 text-admin-ink-secondary">{vi.common.loading}</p>}
            {content.isError && (
              <p role="alert" className="m-4 rounded-sm bg-error-tint p-3 text-error-ink">
                {vi.lessonDetail.previewFailed}
              </p>
            )}
            {content.isSuccess && (
              <LessonView content={content.data} getFileUrl={api.getFileUrl} {...(lessonNumber !== undefined ? { lessonNumber } : {})} />
            )}
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <button type="button" className={secondaryButtonClass} onClick={onClose}>
          {vi.lessonDetail.previewClose}
        </button>
      </div>
    </Modal>
  );
}
