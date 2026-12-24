import { Lamp } from '@kinetix/ui';
import { useEffect } from 'react';
import { useLab } from '@/store/lab';

/** Message bref après une action. La zone existe toujours, pour être annoncée par les lecteurs d'écran. */
export function NoticeArea() {
  const notice = useLab((s) => s.notice);
  const dismiss = useLab((s) => s.dismiss);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(dismiss, 4500);
    return () => clearTimeout(timer);
  }, [notice, dismiss]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-toast flex justify-center">
      {notice && (
        <p className="flex items-center gap-2.5 rounded-md border border-line-strong bg-elevated px-4 py-2.5 text-ink text-sm shadow-2xl">
          <Lamp tone={notice.tone} />
          {notice.text}
        </p>
      )}
    </div>
  );
}
