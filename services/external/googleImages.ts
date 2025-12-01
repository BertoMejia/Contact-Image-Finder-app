import { ImageCandidate } from "@/types";
import { generateId } from "@/utils/url";

/**
 * Search for images using Google Custom Search API.
 * 
 * This integration uses Google's official Custom Search JSON API.
 * The user must configure their own Google API key and Custom Search Engine ID (CX).
 * 
 * Setup Instructions:
 * 1. Go to Google Cloud Console (console.cloud.google.com)
 * 2. Create a new project or select an existing one
 * 3. Enable the "Custom Search API" in APIs & Services
 * 4. Create an API key in Credentials
 * 5. Go to Programmable Search Engine (programmablesearchengine.google.com)
 * 6. Create a new search engine configured for "Image search"
 * 7. Enable "Search the entire web" option
 * 8. Copy the Search Engine ID (CX)
 * 
 * Configure in Settings:
 * - API Key: Your Google Cloud API key
 * - Search Engine ID (CX): Your Programmable Search Engine ID
 * 
 * Usage Limits: Free tier allows 100 queries/day. Additional queries require billing.
 */
export async function searchGoogleImages(
  query: string,
  apiKey: string,
  cx: string
): Promise<ImageCandidate[]> {
  if (!apiKey) {
    throw new Error("Google API key not configured. Please add it in Settings.");
  }

  if (!cx) {
    throw new Error("Google Search CX not configured. Please add it in Settings.");
  }

  try {
    const params = new URLSearchParams({
      key: apiKey,
      cx: cx,
      q: query,
      searchType: "image",
      num: "10",
      imgType: "face",
      safe: "active",
    });

    const response = await fetch(
      `https://www.googleapis.com/customsearch/v1?${params.toString()}`
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || `API request failed: ${response.status}`
      );
    }

    const data = await response.json();

    if (!data.items || data.items.length === 0) {
      return [];
    }

    return data.items.map(
      (item: {
        link: string;
        image: { thumbnailLink: string; width: number; height: number };
        title: string;
        displayLink: string;
      }) => ({
        id: generateId(),
        source: "google" as const,
        fullImageUrl: item.link,
        thumbnailUrl: item.image?.thumbnailLink || item.link,
        originUrl: item.displayLink,
        label: item.title || "Google image result",
        width: item.image?.width,
        height: item.image?.height,
      })
    );
  } catch (error) {
    console.error("Google image search error:", error);
    throw error;
  }
}

/**
 * Generate search query presets for a contact.
 */
export function getSearchPresets(
  name: string,
  company?: string,
  jobTitle?: string
): Array<{ label: string; query: string }> {
  const presets: Array<{ label: string; query: string }> = [
    { label: "Name only", query: name },
  ];

  if (jobTitle) {
    presets.push({ label: "Name + Job Title", query: `${name} ${jobTitle}` });
  }

  if (company) {
    presets.push({ label: "Name + Company", query: `${name} ${company}` });
  }

  if (jobTitle && company) {
    presets.push({
      label: "Full search",
      query: `${name} ${jobTitle} ${company}`,
    });
  }

  return presets;
}

/**
 * Test the Google API configuration.
 */
export async function testGoogleApi(
  apiKey: string,
  cx: string
): Promise<{ success: boolean; message: string }> {
  if (!apiKey) {
    return { success: false, message: "API key is required" };
  }

  if (!cx) {
    return { success: false, message: "Search Engine ID (CX) is required" };
  }

  try {
    const params = new URLSearchParams({
      key: apiKey,
      cx: cx,
      q: "test",
      searchType: "image",
      num: "1",
    });

    const response = await fetch(
      `https://www.googleapis.com/customsearch/v1?${params.toString()}`
    );

    if (response.ok) {
      return { success: true, message: "API connection successful" };
    }

    const errorData = await response.json().catch(() => ({}));
    return {
      success: false,
      message: errorData.error?.message || `API returned status ${response.status}`,
    };
  } catch (error) {
    return { success: false, message: `Connection failed: ${(error as Error).message}` };
  }
}
