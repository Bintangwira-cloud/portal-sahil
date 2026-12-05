"use client";

import { useEffect } from "react";
import { datadogRum } from "@datadog/browser-rum";
import { useAuth } from "@/context/AuthContext";

let isRumInitialized = false;

export default function DatadogRumProvider() {
  const { user } = useAuth();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (process.env.NODE_ENV !== "production") return;

    if (!isRumInitialized) {
      try {
        datadogRum.init({
          applicationId: "375b86dc-ea99-457d-acb2-8a03fca5708c",
          clientToken: "pub345e179e874b4ed83eaef167b6f6f0b6",
          remoteConfiguration: {
            id: "0ec1012a-312e-4b4a-ba5d-07731dd3b6ae",
          },
          site: "us5.datadoghq.com",
          service: "portal-sahil",
          env: process.env.NODE_ENV === "production" ? "production" : "development",
          version: "1.0.0",
          sessionSampleRate: 100,
          sessionReplaySampleRate: 20,
          trackResources: true,
          trackUserInteractions: true,
          trackLongTasks: true,
          defaultPrivacyLevel: "mask-user-input",
        });

        datadogRum.startSessionReplayRecording();
        isRumInitialized = true;
      } catch (err) {
        console.warn("Datadog RUM initialization failed:", err);
      }
    }
  }, []);

  // Sync user context into Datadog RUM for actionable telemetry
  useEffect(() => {
    if (!isRumInitialized || typeof window === "undefined") return;

    try {
      if (user) {
        datadogRum.setUser({
          id: user.id || user.username,
          name: user.name,
          role: user.role,
          ...(user.className ? { className: user.className } : {}),
        });
      } else {
        datadogRum.clearUser();
      }
    } catch {
      // Ignore context update failures silently
    }
  }, [user]);

  return null;
}
