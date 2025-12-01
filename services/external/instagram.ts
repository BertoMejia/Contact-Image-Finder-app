import { ImageCandidate } from "@/types";
import { generateId } from "@/utils/url";

/**
 * Fetch profile images from Instagram via a third-party API.
 * 
 * IMPORTANT: This function requires you to configure your own Instagram API endpoint.
 * Instagram does not provide a public API for fetching profile images directly.
 * You will need to use a third-party service or host your own scraping solution.
 * 
 * Configure in Settings:
 * - API Key: Your authentication token for the service
 * - Base URL: The endpoint of your Instagram API service
 * 
 * Expected API response format:
 * {
 *   profileImageUrl: string,
 *   username: string
 * }
 * 
 * Security Note: Ensure your API service uses HTTPS for secure communication.
 */
export async function fetchInstagramProfileImages(
  profileUrl: string,
  apiKey: string,
  baseUrl?: string
): Promise<ImageCandidate[]> {
  if (!apiKey) {
    throw new Error("Instagram API key not configured. Please add it in Settings.");
  }

  if (!baseUrl) {
    throw new Error("Instagram API base URL not configured. Please add it in Settings.");
  }

  if (!baseUrl.startsWith("https://")) {
    console.warn("Security Warning: Instagram API endpoint should use HTTPS for secure communication.");
  }

  const endpoint = baseUrl;

  try {
    const response = await fetch(`${endpoint}/profile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ profileUrl }),
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();

    if (data.profileImageUrl) {
      return [
        {
          id: generateId(),
          source: "instagram",
          fullImageUrl: data.profileImageUrl,
          thumbnailUrl: data.profileImageUrl,
          originUrl: profileUrl,
          label: `Instagram profile: ${data.username || "Unknown"}`,
        },
      ];
    }

    return [];
  } catch (error) {
    console.error("Instagram profile fetch error:", error);
    throw error;
  }
}

/**
 * Fetch images from an Instagram post via a third-party API.
 * 
 * TODO: Configure your own Instagram API endpoint that extracts post images.
 * The user must provide their own API key in Settings.
 * 
 * Expected API response format:
 * {
 *   isPrivate: boolean,
 *   images: Array<{ url: string, width?: number, height?: number }>
 * }
 */
export async function fetchInstagramPostImages(
  postUrl: string,
  apiKey: string,
  baseUrl?: string
): Promise<{ isPrivate: boolean; images: ImageCandidate[] }> {
  if (!apiKey) {
    throw new Error("Instagram API key not configured. Please add it in Settings.");
  }

  const endpoint = baseUrl || "https://your-instagram-api.example.com";

  try {
    const response = await fetch(`${endpoint}/post`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ postUrl }),
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();

    if (data.isPrivate) {
      return { isPrivate: true, images: [] };
    }

    const images: ImageCandidate[] = (data.images || []).map(
      (img: { url: string; width?: number; height?: number }, index: number) => ({
        id: generateId(),
        source: "instagram" as const,
        fullImageUrl: img.url,
        thumbnailUrl: img.url,
        originUrl: postUrl,
        label: `Instagram post image ${index + 1}`,
        width: img.width,
        height: img.height,
      })
    );

    return { isPrivate: false, images };
  } catch (error) {
    console.error("Instagram post fetch error:", error);
    throw error;
  }
}
