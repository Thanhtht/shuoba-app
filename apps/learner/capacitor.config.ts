import type { CapacitorConfig } from '@capacitor/cli';

// Capacitor shell for the learner app (AD-13). Test builds only: no store accounts, listings or signing yet.
// The native `android/` and `ios/` folders are generated in CI (`cap add`) and are not committed.
const config: CapacitorConfig = {
  appId: 'vn.shuoba.learner',
  appName: 'ShuoBa',
  webDir: 'dist',
};

export default config;
