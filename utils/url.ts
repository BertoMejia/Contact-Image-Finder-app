const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;

export function extractUrls(text: string): string[] {
  if (!text) return [];
  const matches = text.match(URL_REGEX);
  return matches ? [...new Set(matches)] : [];
}

export function isFacebookUrl(url: string): boolean {
  return /facebook\.com|fb\.com|fb\.me/i.test(url);
}

export function isLinkedInUrl(url: string): boolean {
  return /linkedin\.com/i.test(url);
}

export function isInstagramUrl(url: string): boolean {
  return /instagram\.com|instagr\.am/i.test(url);
}

export function isInstagramProfileUrl(url: string): boolean {
  return isInstagramUrl(url) && /instagram\.com\/[^\/]+\/?$/i.test(url);
}

export function isInstagramPostUrl(url: string): boolean {
  return isInstagramUrl(url) && /instagram\.com\/p\/|instagram\.com\/reel\//i.test(url);
}

export function isWhatsAppUrl(url: string): boolean {
  return /wa\.me|whatsapp\.com/i.test(url);
}

export function getFacebookSearchUrl(name: string): string {
  const encoded = encodeURIComponent(name);
  return `https://www.facebook.com/search/people/?q=${encoded}`;
}

export function getFacebookDeepLink(name: string): string {
  const encoded = encodeURIComponent(name);
  return `fb://search/?query=${encoded}`;
}

export function getLinkedInSearchUrl(name: string, company?: string): string {
  let query = name;
  if (company) {
    query += ` ${company}`;
  }
  const encoded = encodeURIComponent(query);
  return `https://www.linkedin.com/search/results/people/?keywords=${encoded}`;
}

export function getInstagramAppUrl(): string {
  return "instagram://app";
}

export function getInstagramWebUrl(): string {
  return "https://www.instagram.com";
}

export function normalizePhoneNumber(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  if (cleaned.length === 11 && cleaned.startsWith("1")) {
    return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  return phone;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
