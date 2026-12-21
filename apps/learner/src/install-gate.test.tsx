import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi as vitest } from 'vitest';
import { vi } from './i18n/vi.ts';
import { makeApi, renderApp } from './test-utils.tsx';

const ZALO = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 Zalo/22.1';
const CHROME_ANDROID = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
const SAFARI_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';

function setUserAgent(value: string) {
  Object.defineProperty(window.navigator, 'userAgent', { value, configurable: true });
}

function setStandalone(on: boolean) {
  window.matchMedia = vitest.fn().mockReturnValue({ matches: on }) as unknown as typeof window.matchMedia;
}

const loginTitle = () => screen.findByRole('heading', { name: vi.login.title });

describe('install gate', () => {
  const originalUa = window.navigator.userAgent;
  beforeEach(() => {
    window.localStorage.clear();
    setStandalone(false);
  });
  afterEach(() => {
    setUserAgent(originalUa);
    delete (window as { Capacitor?: unknown }).Capacitor;
  });

  it('E01-REQ-01: shows S14 inside Zalo', async () => {
    setUserAgent(ZALO);
    renderApp(makeApi());
    expect(await screen.findByRole('heading', { name: vi.zalo.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: vi.zalo.copy })).toBeInTheDocument();
  });

  it('E01-REQ-01: copies the address on "Sao chép link"', async () => {
    setUserAgent(ZALO);
    const writeText = vitest.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderApp(makeApi());
    await userEvent.click(await screen.findByRole('button', { name: vi.zalo.copy }));
    expect(writeText).toHaveBeenCalledWith(window.location.origin);
    expect(await screen.findByText(vi.zalo.copied)).toBeInTheDocument();
  });

  it('E01-REQ-01: shows the address to select when the clipboard refuses', async () => {
    setUserAgent(ZALO);
    Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: vitest.fn().mockRejectedValue(new Error('no')) }, configurable: true });
    renderApp(makeApi());
    await userEvent.click(await screen.findByRole('button', { name: vi.zalo.copy }));
    expect(await screen.findByText(vi.zalo.copyFailed)).toBeInTheDocument();
    expect(screen.getByText(window.location.origin)).toBeInTheDocument();
  });

  it('E01-REQ-01: "Bỏ qua, học luôn ở đây" goes to S01 without S11', async () => {
    setUserAgent(ZALO);
    renderApp(makeApi());
    await userEvent.click(await screen.findByRole('button', { name: vi.zalo.stay }));
    expect(await loginTitle()).toBeInTheDocument();
  });

  it('E01-REQ-02: Chrome on a phone shows S11 before S01', async () => {
    setUserAgent(CHROME_ANDROID);
    renderApp(makeApi());
    expect(await screen.findByRole('heading', { name: vi.install.title })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: vi.login.title })).not.toBeInTheDocument();
  });

  it('E01-REQ-02: skipping goes to S01 and S11 stays away after a reload', async () => {
    setUserAgent(CHROME_ANDROID);
    const first = renderApp(makeApi());
    await userEvent.click(await screen.findByRole('button', { name: vi.install.skip }));
    expect(await loginTitle()).toBeInTheDocument();
    first.unmount();
    renderApp(makeApi());
    expect(await loginTitle()).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: vi.install.title })).not.toBeInTheDocument();
  });

  it('E01-REQ-02: the installed app (standalone) opens S01 without S11', async () => {
    setUserAgent(CHROME_ANDROID);
    setStandalone(true);
    renderApp(makeApi());
    expect(await loginTitle()).toBeInTheDocument();
  });

  it('E01-REQ-02: the Capacitor app opens S01 without S11', async () => {
    setUserAgent(CHROME_ANDROID);
    (window as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true };
    renderApp(makeApi());
    expect(await loginTitle()).toBeInTheDocument();
  });

  it('INV-3 desktop: a desktop browser goes straight to S01', async () => {
    renderApp(makeApi());
    expect(await loginTitle()).toBeInTheDocument();
  });

  it('E01-REQ-03: Android without a prompt shows the manual steps and no install button', async () => {
    setUserAgent(CHROME_ANDROID);
    renderApp(makeApi());
    expect(await screen.findByText(vi.install.manualHeading)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: vi.install.button })).not.toBeInTheDocument();
  });

  it('E01-REQ-03: Android with a prompt shows one "Cài ứng dụng" button that opens the dialog', async () => {
    setUserAgent(CHROME_ANDROID);
    const { startInstallPromptListener } = await import('./platform/install.ts');
    startInstallPromptListener();
    const prompt = vitest.fn().mockResolvedValue(undefined);
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    });
    window.dispatchEvent(event);
    renderApp(makeApi());
    await userEvent.click(await screen.findByRole('button', { name: vi.install.button }));
    expect(prompt).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.getByText(vi.install.done)).toBeInTheDocument());
  });

  it('E01-REQ-04: Safari on iPhone shows the three steps', async () => {
    setUserAgent(SAFARI_IPHONE);
    renderApp(makeApi());
    expect(await screen.findByText(vi.install.iosStep1)).toBeInTheDocument();
    expect(screen.getByText(vi.install.iosStep2)).toBeInTheDocument();
    expect(screen.getByText(vi.install.iosStep3)).toBeInTheDocument();
  });

  it('Guide again: /install shows S11 even on desktop', async () => {
    renderApp(makeApi(), '/install');
    expect(await screen.findByRole('heading', { name: vi.install.title })).toBeInTheDocument();
  });
});
