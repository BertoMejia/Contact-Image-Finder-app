import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { Contact } from "@/types";

const CONTACT_DETECTION_KEY = "contactpic_contact_detection_v1";
const NOTIFICATION_CHANNEL_ID = "contact-updates";

interface ContactDetectionState {
  knownIds: string[];
  pendingContactIds: string[];
}

let detectionQueue: Promise<void> = Promise.resolve();

export function detectNewContacts(contacts: Contact[]): Promise<void> {
  const nextDetection = detectionQueue.then(() => processNewContacts(contacts));
  detectionQueue = nextDetection.catch((error) => {
    console.error("Failed to check for new contacts:", error);
  });
  return nextDetection;
}

async function processNewContacts(contacts: Contact[]): Promise<void> {
  if (Platform.OS === "web") return;

  const currentContacts = contacts.filter((contact) => contact.id);
  const currentById = new Map(
    currentContacts.map((contact) => [contact.id, contact]),
  );
  const storedState = await AsyncStorage.getItem(CONTACT_DETECTION_KEY);

  if (!storedState) {
    await saveState({
      knownIds: currentContacts.map((contact) => contact.id),
      pendingContactIds: [],
    });
    return;
  }

  let state: ContactDetectionState;
  try {
    const parsed = JSON.parse(storedState) as Partial<ContactDetectionState>;
    state = {
      knownIds: Array.isArray(parsed.knownIds) ? parsed.knownIds : [],
      pendingContactIds: Array.isArray(parsed.pendingContactIds)
        ? parsed.pendingContactIds
        : [],
    };
  } catch {
    // A damaged local snapshot is reset to the current address book rather than
    // treating every existing contact as new.
    await saveState({
      knownIds: currentContacts.map((contact) => contact.id),
      pendingContactIds: [],
    });
    return;
  }

  const knownIds = new Set(state.knownIds);
  const pendingIds = new Set(state.pendingContactIds);

  for (const contact of currentContacts) {
    if (!knownIds.has(contact.id) && !hasProfilePhoto(contact)) {
      pendingIds.add(contact.id);
    }
    knownIds.add(contact.id);
  }

  const pendingContacts = [...pendingIds]
    .map((id) => currentById.get(id))
    .filter((contact): contact is Contact =>
      Boolean(contact && !hasProfilePhoto(contact)),
    );

  state = {
    knownIds: [...knownIds],
    pendingContactIds: pendingContacts.map((contact) => contact.id),
  };
  await saveState(state);

  if (pendingContacts.length === 0) return;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
      name: "New contacts",
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#007AFF",
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (!permission.granted) return;

  for (const contact of pendingContacts) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "New contact needs a photo",
        body: `Add a profile image for ${contact.displayName}.`,
        data: { contactId: contact.id },
      },
      trigger: null,
    });

    state = {
      ...state,
      pendingContactIds: state.pendingContactIds.filter(
        (id) => id !== contact.id,
      ),
    };
    await saveState(state);
  }
}

function hasProfilePhoto(contact: Contact): boolean {
  return contact.photoAvailable || Boolean(contact.photoUri);
}

async function saveState(state: ContactDetectionState): Promise<void> {
  await AsyncStorage.setItem(CONTACT_DETECTION_KEY, JSON.stringify(state));
}
