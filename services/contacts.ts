import * as Contacts from "expo-contacts";
import * as FileSystem from "expo-file-system";
import { Platform, Alert, Linking } from "react-native";
import { Contact, PhoneNumber, Email } from "@/types";
import { extractUrls } from "@/utils/url";

export async function requestContactsPermission(): Promise<boolean> {
  const { status } = await Contacts.requestPermissionsAsync();
  return status === "granted";
}

export async function checkContactsPermission(): Promise<Contacts.PermissionStatus> {
  const { status } = await Contacts.getPermissionsAsync();
  return status;
}

export async function getContacts(): Promise<Contact[]> {
  try {
    const { data } = await Contacts.getContactsAsync({
      fields: [
        Contacts.Fields.ID,
        Contacts.Fields.Name,
        Contacts.Fields.FirstName,
        Contacts.Fields.LastName,
        Contacts.Fields.PhoneNumbers,
        Contacts.Fields.Emails,
        Contacts.Fields.UrlAddresses,
        Contacts.Fields.Note,
        Contacts.Fields.Image,
        Contacts.Fields.Company,
        Contacts.Fields.JobTitle,
      ],
      sort: Contacts.SortTypes.FirstName,
    });

    return data.map((contact) => ({
      id: contact.id || "",
      displayName: contact.name || `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || "Unknown",
      firstName: contact.firstName,
      lastName: contact.lastName,
      phoneNumbers: (contact.phoneNumbers || []).map((p) => ({
        label: p.label,
        number: p.number || "",
      })),
      emails: (contact.emails || []).map((e) => ({
        label: e.label,
        email: e.email || "",
      })),
      websiteUrls: (contact.urlAddresses || []).map((u) => u.url || "").filter(Boolean),
      notes: contact.note || "",
      photoAvailable: contact.imageAvailable || false,
      photoUri: contact.image?.uri,
      company: contact.company,
      jobTitle: contact.jobTitle,
    }));
  } catch (error) {
    console.error("Failed to get contacts:", error);
    throw error;
  }
}

export async function getContactById(id: string): Promise<Contact | null> {
  try {
    const contact = await Contacts.getContactByIdAsync(id, {
      fields: [
        Contacts.Fields.ID,
        Contacts.Fields.Name,
        Contacts.Fields.FirstName,
        Contacts.Fields.LastName,
        Contacts.Fields.PhoneNumbers,
        Contacts.Fields.Emails,
        Contacts.Fields.UrlAddresses,
        Contacts.Fields.Note,
        Contacts.Fields.Image,
        Contacts.Fields.Company,
        Contacts.Fields.JobTitle,
      ],
    });

    if (!contact) return null;

    return {
      id: contact.id || "",
      displayName: contact.name || `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || "Unknown",
      firstName: contact.firstName,
      lastName: contact.lastName,
      phoneNumbers: (contact.phoneNumbers || []).map((p) => ({
        label: p.label,
        number: p.number || "",
      })),
      emails: (contact.emails || []).map((e) => ({
        label: e.label,
        email: e.email || "",
      })),
      websiteUrls: (contact.urlAddresses || []).map((u) => u.url || "").filter(Boolean),
      notes: contact.note || "",
      photoAvailable: contact.imageAvailable || false,
      photoUri: contact.image?.uri,
      company: contact.company,
      jobTitle: contact.jobTitle,
    };
  } catch (error) {
    console.error("Failed to get contact by id:", error);
    return null;
  }
}

export async function setContactPhoto(contactId: string, imageUri: string): Promise<void> {
  try {
    if (Platform.OS === "web") {
      Alert.alert("Not Available", "Updating contact photos is not available on web. Please use the Expo Go app on your device.");
      return;
    }

    const contact = await Contacts.getContactByIdAsync(contactId);
    if (!contact) {
      throw new Error("Contact not found");
    }

    let imageData: string;
    
    if (imageUri.startsWith("data:")) {
      const base64Match = imageUri.match(/^data:image\/\w+;base64,(.+)$/);
      if (base64Match) {
        imageData = base64Match[1];
      } else {
        throw new Error("Invalid base64 image format");
      }
    } else {
      imageData = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
    }

    const updatedContact: Contacts.Contact = {
      ...contact,
      [Contacts.Fields.Image]: {
        base64: imageData,
      } as Contacts.Image,
    };

    await Contacts.updateContactAsync(updatedContact);
  } catch (error) {
    console.error("Failed to set contact photo:", error);
    throw error;
  }
}

export async function updateContactNotes(contactId: string, additionalNote: string): Promise<void> {
  try {
    if (Platform.OS === "web") {
      return;
    }

    const contact = await Contacts.getContactByIdAsync(contactId, {
      fields: [Contacts.Fields.Note],
    });
    
    if (!contact) {
      throw new Error("Contact not found");
    }

    const currentNote = contact.note || "";
    const newNote = currentNote ? `${currentNote}\n${additionalNote}` : additionalNote;

    const updatedContact: Contacts.Contact = {
      ...contact,
      [Contacts.Fields.Note]: newNote,
    };

    await Contacts.updateContactAsync(updatedContact);
  } catch (error) {
    console.error("Failed to update contact notes:", error);
  }
}

export function searchContacts(contacts: Contact[], query: string): Contact[] {
  if (!query.trim()) return contacts;

  const lowerQuery = query.toLowerCase();

  return contacts.filter((contact) => {
    if (contact.displayName.toLowerCase().includes(lowerQuery)) return true;
    if (contact.firstName?.toLowerCase().includes(lowerQuery)) return true;
    if (contact.lastName?.toLowerCase().includes(lowerQuery)) return true;
    if (contact.company?.toLowerCase().includes(lowerQuery)) return true;
    if (contact.phoneNumbers.some((p) => p.number.includes(query))) return true;
    if (contact.emails.some((e) => e.email.toLowerCase().includes(lowerQuery))) return true;
    return false;
  });
}

export function getContactInitials(contact: Contact): string {
  if (contact.firstName && contact.lastName) {
    return `${contact.firstName[0]}${contact.lastName[0]}`.toUpperCase();
  }
  if (contact.displayName) {
    const parts = contact.displayName.split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return contact.displayName.slice(0, 2).toUpperCase();
  }
  return "??";
}

export function groupContactsByLetter(contacts: Contact[]): Map<string, Contact[]> {
  const grouped = new Map<string, Contact[]>();

  for (const contact of contacts) {
    const letter = (contact.displayName[0] || "#").toUpperCase();
    const key = /[A-Z]/.test(letter) ? letter : "#";
    
    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key)!.push(contact);
  }

  const sorted = new Map(
    [...grouped.entries()].sort((a, b) => {
      if (a[0] === "#") return 1;
      if (b[0] === "#") return -1;
      return a[0].localeCompare(b[0]);
    })
  );

  return sorted;
}

export async function openSettings(): Promise<void> {
  if (Platform.OS !== "web") {
    try {
      await Linking.openSettings();
    } catch (error) {
      console.error("Failed to open settings:", error);
    }
  }
}
