import { ImageCandidate } from "@/types";
import { generateId, normalizePhoneNumber } from "@/utils/url";

/**
 * Fetch WhatsApp profile image using a third-party API.
 * 
 * IMPORTANT: This function requires you to configure your own WhatsApp API endpoint.
 * WhatsApp does not provide a public API for fetching profile images.
 * Options include WhatsApp Business API or third-party services.
 * 
 * Configure in Settings:
 * - API Key: Your authentication token for the service
 * - Base URL: The endpoint of your WhatsApp API service
 * 
 * Expected API response format:
 * {
 *   profileImageUrl?: string,
 *   phoneNumber: string
 * }
 * 
 * Security Note: Ensure your API service uses HTTPS for secure communication.
 */
export async function fetchWhatsAppProfileImage(
  phoneNumber: string,
  apiKey: string,
  baseUrl?: string
): Promise<ImageCandidate | null> {
  if (!apiKey) {
    throw new Error("WhatsApp API key not configured. Please add it in Settings.");
  }

  if (!baseUrl) {
    throw new Error("WhatsApp API base URL not configured. Please add it in Settings.");
  }

  if (!baseUrl.startsWith("https://")) {
    console.warn("Security Warning: WhatsApp API endpoint should use HTTPS for secure communication.");
  }

  const endpoint = baseUrl;
  const normalizedPhone = normalizePhoneNumber(phoneNumber);

  try {
    const response = await fetch(`${endpoint}/profile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ phoneNumber: normalizedPhone }),
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();

    if (data.profileImageUrl) {
      return {
        id: generateId(),
        source: "whatsapp",
        fullImageUrl: data.profileImageUrl,
        thumbnailUrl: data.profileImageUrl,
        label: `WhatsApp profile: ${phoneNumber}`,
      };
    }

    return null;
  } catch (error) {
    console.error("WhatsApp profile fetch error:", error);
    throw error;
  }
}

/**
 * Test the WhatsApp API configuration.
 */
export async function testWhatsAppApi(
  apiKey: string,
  baseUrl?: string
): Promise<{ success: boolean; message: string }> {
  if (!apiKey) {
    return { success: false, message: "API key is required" };
  }

  const endpoint = baseUrl || "https://your-whatsapp-api.example.com";

  try {
    const response = await fetch(`${endpoint}/health`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (response.ok) {
      return { success: true, message: "API connection successful" };
    }

    return { success: false, message: `API returned status ${response.status}` };
  } catch (error) {
    return { success: false, message: `Connection failed: ${(error as Error).message}` };
  }
}
