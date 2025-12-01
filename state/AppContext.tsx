import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Contact, ImageCandidate, AppSettings, RecentUpdate, SharedItem } from "@/types";

const SETTINGS_KEY = "contactpic_settings";
const RECENTS_KEY = "contactpic_recents";
const SYNC_STATUS_KEY = "contactpic_sync_status";

interface AppState {
  currentContact: Contact | null;
  contacts: Contact[];
  settings: AppSettings;
  recentUpdates: RecentUpdate[];
  pendingSharedItem: SharedItem | null;
  pendingImageCandidate: ImageCandidate | null;
  isLoading: boolean;
  syncStatus: Map<string, { status: "syncing" | "synced" | "failed"; timestamp: number }>;
}

interface AppContextValue extends AppState {
  setCurrentContact: (contact: Contact | null) => void;
  setContacts: (contacts: Contact[]) => void;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  addRecentUpdate: (update: RecentUpdate) => Promise<void>;
  clearRecentUpdates: () => Promise<void>;
  setPendingSharedItem: (item: SharedItem | null) => void;
  setPendingImageCandidate: (candidate: ImageCandidate | null) => void;
  setIsLoading: (loading: boolean) => void;
  refreshContacts: () => void;
  getApiKey: (key: keyof Pick<AppSettings, "instagramApiKey" | "googleApiKey" | "whatsappApiKey">) => Promise<string | null>;
  updateSyncStatus: (contactId: string, status: "syncing" | "synced" | "failed") => void;
  getSyncStatus: (contactId: string) => { status: "syncing" | "synced" | "failed"; timestamp: number } | undefined;
}

const defaultSettings: AppSettings = {
  themePreference: "system",
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentContact, setCurrentContact] = useState<Contact | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [recentUpdates, setRecentUpdates] = useState<RecentUpdate[]>([]);
  const [pendingSharedItem, setPendingSharedItem] = useState<SharedItem | null>(null);
  const [pendingImageCandidate, setPendingImageCandidate] = useState<ImageCandidate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [syncStatus, setSyncStatus] = useState<Map<string, { status: "syncing" | "synced" | "failed"; timestamp: number }>>(new Map());

  useEffect(() => {
    loadSettings();
    loadRecents();
  }, []);

  const loadSettings = async () => {
    try {
      const storedSettings = await AsyncStorage.getItem(SETTINGS_KEY);
      if (storedSettings) {
        setSettings({ ...defaultSettings, ...JSON.parse(storedSettings) });
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  };

  const loadRecents = async () => {
    try {
      const storedRecents = await AsyncStorage.getItem(RECENTS_KEY);
      if (storedRecents) {
        setRecentUpdates(JSON.parse(storedRecents));
      }
    } catch (error) {
      console.error("Failed to load recent updates:", error);
    }
  };

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    try {
      const apiKeyFields = ["instagramApiKey", "googleApiKey", "whatsappApiKey"] as const;
      const secureSettings: Partial<AppSettings> = {};
      const regularSettings: Partial<AppSettings> = {};

      for (const [key, value] of Object.entries(newSettings)) {
        if (apiKeyFields.includes(key as any)) {
          if (value) {
            await SecureStore.setItemAsync(key, value as string);
          } else {
            await SecureStore.deleteItemAsync(key);
          }
        } else {
          (regularSettings as any)[key] = value;
        }
      }

      const updatedSettings = { ...settings, ...regularSettings };
      setSettings(updatedSettings);
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch (error) {
      console.error("Failed to save settings:", error);
      throw error;
    }
  };

  const getApiKey = async (key: keyof Pick<AppSettings, "instagramApiKey" | "googleApiKey" | "whatsappApiKey">) => {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error(`Failed to get API key ${key}:`, error);
      return null;
    }
  };

  const addRecentUpdate = async (update: RecentUpdate) => {
    try {
      const filtered = recentUpdates.filter((r) => r.contactId !== update.contactId);
      const newRecents = [update, ...filtered].slice(0, 50);
      setRecentUpdates(newRecents);
      await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(newRecents));
    } catch (error) {
      console.error("Failed to save recent update:", error);
    }
  };

  const clearRecentUpdates = async () => {
    try {
      setRecentUpdates([]);
      await AsyncStorage.removeItem(RECENTS_KEY);
    } catch (error) {
      console.error("Failed to clear recent updates:", error);
    }
  };

  const refreshContacts = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  const updateSyncStatus = (contactId: string, status: "syncing" | "synced" | "failed") => {
    const newStatus = new Map(syncStatus);
    newStatus.set(contactId, { status, timestamp: Date.now() });
    setSyncStatus(newStatus);
  };

  const getSyncStatus = (contactId: string) => {
    return syncStatus.get(contactId);
  };

  return (
    <AppContext.Provider
      value={{
        currentContact,
        contacts,
        settings,
        recentUpdates,
        pendingSharedItem,
        pendingImageCandidate,
        isLoading,
        syncStatus,
        setCurrentContact,
        setContacts,
        updateSettings,
        addRecentUpdate,
        clearRecentUpdates,
        setPendingSharedItem,
        setPendingImageCandidate,
        setIsLoading,
        refreshContacts,
        getApiKey,
        updateSyncStatus,
        getSyncStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
}
