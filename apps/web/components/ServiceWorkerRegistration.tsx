"use client";

import { useEffect } from "react";

// En desarrollo el service worker guardaría archivos que cambian en cada recarga.
const isProduction = process.env.NODE_ENV === "production";

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!isProduction || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js");
  }, []);

  return null;
}
