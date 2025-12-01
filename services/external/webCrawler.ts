import { ImageCandidate } from "@/types";
import { generateId } from "@/utils/url";

const MIN_IMAGE_SIZE = 200;

/**
 * Extract image URLs from an HTML string using a simple regex-based approach.
 * 
 * TODO: For more robust parsing, consider using a proper HTML parser library.
 */
function extractImagesFromHtml(html: string, baseUrl: string): string[] {
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  const srcsetRegex = /srcset=["']([^"']+)["']/gi;
  const bgImageRegex = /background(?:-image)?:\s*url\(['"]?([^'")\s]+)['"]?\)/gi;
  
  const images: string[] = [];
  let match;

  while ((match = imgRegex.exec(html)) !== null) {
    images.push(match[1]);
  }

  while ((match = bgImageRegex.exec(html)) !== null) {
    images.push(match[1]);
  }

  return images
    .map((src) => {
      if (src.startsWith("//")) {
        return `https:${src}`;
      }
      if (src.startsWith("/")) {
        try {
          const url = new URL(baseUrl);
          return `${url.origin}${src}`;
        } catch {
          return src;
        }
      }
      if (!src.startsWith("http")) {
        try {
          return new URL(src, baseUrl).href;
        } catch {
          return src;
        }
      }
      return src;
    })
    .filter((url) => {
      if (!url.startsWith("http")) return false;
      if (url.includes("data:")) return false;
      if (url.includes(".svg")) return false;
      if (url.includes("icon") || url.includes("logo")) return false;
      if (url.includes("1x1") || url.includes("pixel")) return false;
      return true;
    });
}

/**
 * Extract width and height from img tag attributes.
 */
function extractDimensionsFromHtml(
  html: string,
  imgSrc: string
): { width?: number; height?: number } {
  const escapedSrc = imgSrc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const imgTagRegex = new RegExp(
    `<img[^>]*src=["']${escapedSrc}["'][^>]*>`,
    "i"
  );
  const match = html.match(imgTagRegex);

  if (!match) return {};

  const imgTag = match[0];
  const widthMatch = imgTag.match(/width=["']?(\d+)/i);
  const heightMatch = imgTag.match(/height=["']?(\d+)/i);

  return {
    width: widthMatch ? parseInt(widthMatch[1], 10) : undefined,
    height: heightMatch ? parseInt(heightMatch[1], 10) : undefined,
  };
}

/**
 * Crawl a web page and extract images that meet minimum size requirements.
 */
export async function crawlPageForImages(url: string): Promise<ImageCandidate[]> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch page: ${response.status}`);
    }

    const html = await response.text();
    const imageUrls = extractImagesFromHtml(html, url);

    const candidates: ImageCandidate[] = [];

    for (const imageUrl of imageUrls.slice(0, 20)) {
      const dimensions = extractDimensionsFromHtml(html, imageUrl);

      if (
        dimensions.width &&
        dimensions.height &&
        (dimensions.width < MIN_IMAGE_SIZE || dimensions.height < MIN_IMAGE_SIZE)
      ) {
        continue;
      }

      candidates.push({
        id: generateId(),
        source: "web",
        fullImageUrl: imageUrl,
        thumbnailUrl: imageUrl,
        originUrl: url,
        label: "Web page image",
        width: dimensions.width,
        height: dimensions.height,
      });
    }

    return candidates;
  } catch (error) {
    console.error("Web crawl error:", error);
    throw error;
  }
}

/**
 * Verify if an image URL is accessible and optionally get its dimensions.
 */
export async function verifyImageUrl(
  imageUrl: string
): Promise<{ valid: boolean; width?: number; height?: number }> {
  try {
    const response = await fetch(imageUrl, {
      method: "HEAD",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15",
      },
    });

    if (!response.ok) {
      return { valid: false };
    }

    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.startsWith("image/")) {
      return { valid: false };
    }

    return { valid: true };
  } catch (error) {
    return { valid: false };
  }
}
