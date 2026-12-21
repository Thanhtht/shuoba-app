import { useState } from 'react';
import { StepList } from '../components/StepList.tsx';
import { primaryButtonClass } from '../components/ui.tsx';
import { vi } from '../i18n/vi.ts';
import { copyText } from '../platform/clipboard.ts';

/** S14: shown when the link opens inside Zalo or another in-app browser (E01-REQ-01). */
export function OpenInBrowserPage({ onStay }: { onStay: () => void }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const address = window.location.origin;

  async function copy() {
    setCopyState((await copyText(address)) ? 'copied' : 'failed');
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col px-5 pb-8 pt-10">
      <div className="flex flex-col items-center text-center">
        <img src="/logo.png" alt={vi.appName} width={88} height={88} className="rounded-full" />
        <h1 className="mt-6 text-[26px] font-bold leading-8">{vi.zalo.title}</h1>
        <p className="mt-3 text-ink-secondary">{vi.zalo.intro}</p>
      </div>
      <div className="mt-6">
        <StepList
          steps={[
            vi.zalo.step1,
            <>
              {vi.zalo.step2Before} <strong>{vi.zalo.step2Bold}</strong>.
            </>,
            vi.zalo.step3,
          ]}
        />
      </div>
      <p className="mt-4 text-sm text-ink-secondary">{vi.zalo.fallbackHint}</p>
      <div className="mt-auto space-y-3 pt-8">
        {copyState === 'failed' && (
          <>
            <p role="alert" className="text-sm text-error-ink">
              {vi.zalo.copyFailed}
            </p>
            <p className="select-all break-all rounded-md border border-neutral-200 p-3 text-sm">{address}</p>
          </>
        )}
        {copyState === 'copied' && (
          <p role="status" className="text-center text-sm font-semibold">
            {vi.zalo.copied}
          </p>
        )}
        <button type="button" className={primaryButtonClass} onClick={copy}>
          {vi.zalo.copy}
        </button>
        <button type="button" className="mx-auto block min-h-11 text-base font-semibold underline" onClick={onStay}>
          {vi.zalo.stay}
        </button>
      </div>
    </main>
  );
}
