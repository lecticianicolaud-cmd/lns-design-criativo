
import { ActivityLogItem } from "../types";

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  try {
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      typeof Notification !== "undefined" &&
      typeof Notification.permission === "string"
    ) {
      return Notification.permission;
    }
  } catch (e) {
    console.warn("Error reading Notification.permission:", e);
  }
  return "unsupported";
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const perm = getNotificationPermission();
    if (perm === "unsupported") return false;
    if (perm === "granted") return true;

    if (perm !== "denied" && typeof Notification.requestPermission === "function") {
      const result = await Notification.requestPermission();
      return result === "granted";
    }
  } catch (e) {
    console.warn("Notification permission error:", e);
  }

  return false;
}

export function sendDesktopNotification(title: string, options?: NotificationOptions) {
  try {
    if (getNotificationPermission() === "granted") {
      new Notification(title, {
        icon: "/favicon.ico", // Path to your app icon
        ...options,
      });
    }
  } catch (err) {
    console.warn("Desktop notification not supported or blocked (e.g. mobile/iframe restrictions):", err);
  }
}

export function logActivity(type: ActivityLogItem['type'], title: string, description: string, userName?: string) {
  try {
    const stored = localStorage.getItem("lns_activity_logs");
    const logs: ActivityLogItem[] = stored ? JSON.parse(stored) : [];
    const newLog: ActivityLogItem = {
      id: "act-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
      type,
      title,
      description,
      timestamp: new Date().toISOString(),
      userName
    };
    const updated = [newLog, ...logs].slice(0, 100);
    localStorage.setItem("lns_activity_logs", JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to log activity:", e);
  }
}

