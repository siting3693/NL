"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createWebsiteHistoryRefreshHandlers } from "@/lib/website/history-navigation";

export function WebsiteHistoryRefresh() {
  const router = useRouter();

  useEffect(() => {
    const handlers = createWebsiteHistoryRefreshHandlers(
      () => window.location.pathname,
      () => router.refresh(),
    );
    const onPageShow = (event: PageTransitionEvent) =>
      handlers.onPageShow(event);

    window.addEventListener("popstate", handlers.onPopState);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("popstate", handlers.onPopState);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [router]);

  return null;
}
