import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { InstallGuidePage } from '../pages/InstallGuidePage.tsx';
import { OpenInBrowserPage } from '../pages/OpenInBrowserPage.tsx';
import { isInAppBrowser, isInstalled, isPhone, readPlatformInfo } from '../platform/install.ts';
import { isInstallGuideSkipped } from '../platform/storage.ts';

/**
 * Runs before every screen (E01-REQ-01, E01-REQ-02):
 * in-app browser (Zalo) -> S14; phone browser that is not installed and not skipped -> S11; otherwise the app.
 * The learner can always reach S11 directly at /install (the S10 Account link, story 1.3).
 */
export function InstallGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [info] = useState(readPlatformInfo);
  const [stayedHere, setStayedHere] = useState(false);
  const [skippedNow, setSkippedNow] = useState(false);

  if (pathname === '/install') return <InstallGuidePage />;
  if (isInAppBrowser(info) && !stayedHere) return <OpenInBrowserPage onStay={() => setStayedHere(true)} />;
  const showInstall = isPhone(info) && !isInstalled(info) && !isInAppBrowser(info) && !skippedNow && !isInstallGuideSkipped();
  if (showInstall) return <InstallGuidePage onSkip={() => setSkippedNow(true)} />;
  return <>{children}</>;
}
