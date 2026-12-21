import { beforeEach, describe, expect, it } from 'vitest';
import { detectOs, isInAppBrowser, isInstalled, isPhone, type PlatformInfo } from './install.ts';
import { isInstallGuideSkipped, skipInstallGuide } from './storage.ts';

const ZALO_ANDROID = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 Zalo/22.1';
const CHROME_ANDROID = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
const SAFARI_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
const DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36';

const info = (userAgent: string, rest: Partial<PlatformInfo> = {}): PlatformInfo => ({ userAgent, standalone: false, native: false, ...rest });

describe('platform detection', () => {
  it('E01-REQ-01: recognises Zalo and other in-app browsers', () => {
    expect(isInAppBrowser(info(ZALO_ANDROID))).toBe(true);
    expect(isInAppBrowser(info(CHROME_ANDROID))).toBe(false);
    expect(isInAppBrowser(info(SAFARI_IPHONE))).toBe(false);
  });

  it('E01-REQ-04: iPhone and iPad are ios, Android is android', () => {
    expect(detectOs(SAFARI_IPHONE)).toBe('ios');
    expect(detectOs(CHROME_ANDROID)).toBe('android');
  });

  it('INV-3 / desktop: desktop is not a phone', () => {
    expect(isPhone(info(DESKTOP))).toBe(false);
    expect(isPhone(info(CHROME_ANDROID))).toBe(true);
  });

  it('E01-REQ-02: standalone and native count as installed', () => {
    expect(isInstalled(info(CHROME_ANDROID))).toBe(false);
    expect(isInstalled(info(CHROME_ANDROID, { standalone: true }))).toBe(true);
    expect(isInstalled(info(CHROME_ANDROID, { native: true }))).toBe(true);
  });
});

describe('install guide skip flag', () => {
  beforeEach(() => window.localStorage.clear());

  it('E01-REQ-02: is remembered after skipping', () => {
    expect(isInstallGuideSkipped()).toBe(false);
    skipInstallGuide();
    expect(isInstallGuideSkipped()).toBe(true);
  });
});
