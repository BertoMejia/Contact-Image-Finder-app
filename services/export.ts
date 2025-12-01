import { Contact, RecentUpdate } from "@/types";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";

export async function exportContactsAsJSON(contacts: Contact[]): Promise<string> {
  const data = {
    exportDate: new Date().toISOString(),
    appVersion: "1.0.0",
    totalContacts: contacts.length,
    contacts: contacts.map((c) => ({
      id: c.id,
      displayName: c.displayName,
      firstName: c.firstName,
      lastName: c.lastName,
      phoneNumbers: c.phoneNumbers,
      emails: c.emails,
      websiteUrls: c.websiteUrls,
      notes: c.notes,
      company: c.company,
      jobTitle: c.jobTitle,
    })),
  };
  return JSON.stringify(data, null, 2);
}

export async function exportContactsAsCSV(contacts: Contact[]): Promise<string> {
  const headers = [
    "Display Name",
    "First Name",
    "Last Name",
    "Phone Numbers",
    "Emails",
    "Website URLs",
    "Company",
    "Job Title",
    "Notes",
  ];

  const rows = contacts.map((c) => [
    c.displayName,
    c.firstName || "",
    c.lastName || "",
    c.phoneNumbers.map((p) => p.number).join("; "),
    c.emails.map((e) => e.email).join("; "),
    c.websiteUrls.join("; "),
    c.company || "",
    c.jobTitle || "",
    c.notes || "",
  ]);

  const csvContent = [
    headers.map((h) => `"${h}"`).join(","),
    ...rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
  ].join("\n");

  return csvContent;
}

export async function shareFile(content: string, fileName: string): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      const blob = new Blob([content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return true;
    }

    const fileUri = `${FileSystem.documentDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: "text/plain",
        UTI: "public.text",
      });
      return true;
    }

    return false;
  } catch (error) {
    console.error("Failed to share file:", error);
    throw error;
  }
}

export async function exportRecentUpdates(recents: RecentUpdate[]): Promise<string> {
  const data = {
    exportDate: new Date().toISOString(),
    totalUpdates: recents.length,
    updates: recents.map((r) => ({
      contactId: r.contactId,
      contactName: r.contactName,
      source: r.source,
      timestamp: new Date(r.timestamp).toISOString(),
    })),
  };
  return JSON.stringify(data, null, 2);
}
