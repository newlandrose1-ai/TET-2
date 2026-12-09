import type { CapacitorConfig } from '@capacitor/cli';

const serverUrl = process.env.TET2_ANDROID_URL?.trim();

const config: CapacitorConfig = {
  appId: 'ai.newlandrose.tet2',
  appName: 'Tank Eat Tank 2',
  webDir: 'android/web',
  android: {
    allowMixedContent: false,
  },
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: serverUrl.startsWith('http://'),
        },
      }
    : {}),
};

export default config;
