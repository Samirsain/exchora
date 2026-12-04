"use client";

export function navigateAfterAuth(path: string): void {
  window.location.href = path;
}

export async function logoutAndRedirect(redirectTo = "/login"): Promise<void> {
  try {
    await fetch("/api/auth/session", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    // Proceed with redirect even on transient network hiccups
  }
  navigateAfterAuth(redirectTo);
}
