import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { StepList } from '../components/StepList.tsx';
import { primaryButtonClass } from '../components/ui.tsx';
import { vi } from '../i18n/vi.ts';
import { canPromptInstall, detectOs, onInstallPromptChange, promptInstall, readPlatformInfo } from '../platform/install.ts';
import { skipInstallGuide } from '../platform/storage.ts';

type Tab = 'android' | 'ios';

/** S11: install guide. Android gets one button that opens the browser's install dialog; iPhone gets 3 steps. */
export function InstallGuidePage({ onSkip }: { onSkip?: () => void }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>(() => (detectOs(readPlatformInfo().userAgent) === 'ios' ? 'ios' : 'android'));
  const [promptReady, setPromptReady] = useState(canPromptInstall());
  const [showManual, setShowManual] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => onInstallPromptChange(() => setPromptReady(canPromptInstall())), []);

  async function install() {
    if (await promptInstall()) setInstalled(true);
  }

  function skip() {
    // E01-REQ-02: remember the choice so S11 stops showing automatically on this browser.
    skipInstallGuide();
    if (onSkip) onSkip();
    else navigate('/login');
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col px-5 pb-8 pt-10">
      <div className="flex flex-col items-center text-center">
        <img src="/logo.png" alt={vi.appName} width={88} height={88} className="rounded-full" />
        <h1 className="mt-6 text-[26px] font-bold leading-8">{vi.install.title}</h1>
        <p className="mt-3 text-ink-secondary">{tab === 'android' ? vi.install.introAndroid : vi.install.introIos}</p>
      </div>

      <div role="tablist" className="mt-5 flex rounded-xl bg-surface-muted p-1">
        {(['android', 'ios'] as const).map((id) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            className={`min-h-11 flex-1 rounded-lg text-sm font-bold ${tab === id ? 'bg-surface shadow' : 'text-ink-secondary'}`}
            onClick={() => setTab(id)}
          >
            {id === 'android' ? vi.install.tabAndroid : vi.install.tabIos}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === 'android' ? (
          installed ? (
            <p role="status" className="rounded-xl bg-tint-yellow p-5 text-base font-semibold">
              {vi.install.done}
            </p>
          ) : showManual || !promptReady ? (
            <>
              <h2 className="mb-3 text-center text-base font-bold">{vi.install.manualHeading}</h2>
              <StepList steps={[vi.install.manualStep1, vi.install.manualStep2, vi.install.manualStep3]} />
            </>
          ) : (
            <>
              <h2 className="mb-3 text-center text-base font-bold">{vi.install.androidHeading}</h2>
              <StepList steps={[vi.install.androidStep1, vi.install.androidStep2]} />
              <p className="mt-2 text-center text-sm text-ink-secondary">{vi.install.phoneDialogNote}</p>
            </>
          )
        ) : (
          <>
            <StepList steps={[vi.install.iosStep1, vi.install.iosStep2, vi.install.iosStep3]} />
            <p className="mt-4 text-sm text-ink-secondary">{vi.install.iosInstalled}</p>
          </>
        )}
      </div>

      {tab === 'android' && !installed && promptReady && !showManual && (
        <button type="button" className="mx-auto mt-4 block min-h-11 text-sm font-semibold underline" onClick={() => setShowManual(true)}>
          {vi.install.manualLink}
        </button>
      )}

      <div className="mt-auto space-y-3 pt-8">
        {tab === 'android' && !installed && promptReady && (
          <button type="button" className={primaryButtonClass} onClick={install}>
            {vi.install.button}
          </button>
        )}
        <button type="button" className="mx-auto block min-h-11 text-base font-semibold underline" onClick={skip}>
          {vi.install.skip}
        </button>
      </div>
    </main>
  );
}
