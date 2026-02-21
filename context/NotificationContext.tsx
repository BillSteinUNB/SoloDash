import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { InAppNotification } from "@/types/domain";

type NotificationContextValue = {
  notifications: InAppNotification[];
  unreadCount: number;
  addNotification: (notification: Omit<InAppNotification, "id" | "createdAt" | "read">) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
};

const STORAGE_KEY = "businessdash_notifications";

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);

  useEffect(() => {
    const load = async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as InAppNotification[];
      setNotifications(parsed);
    };

    void load();

    const listener = Notifications.addNotificationReceivedListener((event) => {
      const content = event.request.content;
      void addNotification({
        type: "task",
        message: content.body ?? content.title ?? "New notification",
        targetPath: undefined
      });
    });

    return () => {
      listener.remove();
    };
  }, []);

  const persist = useCallback(async (next: InAppNotification[]) => {
    setNotifications(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const addNotification = useCallback<NotificationContextValue["addNotification"]>(
    async (notification) => {
      const entry: InAppNotification = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        read: false,
        ...notification
      };
      await persist([entry, ...notifications].slice(0, 250));
    },
    [notifications, persist]
  );

  const markAsRead = useCallback(async (id: string) => {
    const next = notifications.map((item) => (item.id === id ? { ...item, read: true } : item));
    await persist(next);
  }, [notifications, persist]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      addNotification,
      markAsRead
    }),
    [notifications, unreadCount, addNotification, markAsRead]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotificationCenter() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotificationCenter must be used within NotificationProvider");
  }
  return context;
}
