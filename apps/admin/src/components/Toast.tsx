import { useEffect, useState } from 'react';

/** Top-right confirmation that disappears after 4 seconds (EXPERIENCE.md, Toast). */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const toast = message ? (
    <div role="status" className="fixed right-6 top-6 z-50 rounded-sm bg-admin-ink px-4 py-3 text-white">
      {message}
    </div>
  ) : null;
  return { show: setMessage, toast };
}
