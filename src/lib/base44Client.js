import { createClient } from "@base44/sdk";

const appId = import.meta.env.VITE_BASE44_APP_ID;
const appBaseUrl = import.meta.env.VITE_BASE44_APP_BASE_URL;

export const base44Enabled = Boolean(appId);

export const base44 = base44Enabled
  ? createClient({
      appId,
      token: null,
      functionsVersion: null,
      serverUrl: "",
      requiresAuth: false,
      appBaseUrl: appBaseUrl || undefined,
    })
  : null;
