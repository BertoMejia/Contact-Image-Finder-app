export interface PhoneNumber {
  label?: string;
  number: string;
}

export interface Email {
  label?: string;
  email: string;
}

export interface Contact {
  id: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  phoneNumbers: PhoneNumber[];
  emails: Email[];
  websiteUrls: string[];
  notes: string;
  photoAvailable: boolean;
  photoUri?: string;
  company?: string;
  jobTitle?: string;
}

export type ImageSource =
  | "facebook"
  | "linkedin"
  | "instagram"
  | "whatsapp"
  | "google"
  | "web"
  | "local";

export interface ImageCandidate {
  id: string;
  source: ImageSource;
  thumbnailUrl?: string;
  fullImageUrl?: string;
  localUri?: string;
  originUrl?: string;
  label?: string;
  width?: number;
  height?: number;
}

export interface AppSettings {
  instagramApiKey?: string;
  instagramApiBaseUrl?: string;
  googleApiKey?: string;
  googleSearchCx?: string;
  whatsappApiKey?: string;
  whatsappApiBaseUrl?: string;
  displayName?: string;
  themePreference: "light" | "dark" | "system";
}

export interface RecentUpdate {
  contactId: string;
  contactName: string;
  photoUri?: string;
  timestamp: number;
  source: ImageSource;
}

export interface SharedItem {
  type: "image" | "url";
  uri?: string;
  url?: string;
}

export interface ContactPhotoHistory {
  contactId: string;
  photoUri: string;
  timestamp: number;
  source: ImageSource;
  base64?: string;
}

export interface BatchOperation {
  id: string;
  contactIds: string[];
  operationType: "update-photo" | "update-notes";
  status: "pending" | "in-progress" | "completed" | "failed";
  createdAt: number;
  completedAt?: number;
  photoUri?: string;
  notes?: string;
  successCount: number;
  failureCount: number;
}
