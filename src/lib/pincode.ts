export interface PinLookupResult {
  pin: string;
  district: string;
  state: string;
  area?: string;
}

// In-memory cache so repeated PIN lookups respond in 0 ms
const pinCache = new Map<string, PinLookupResult | null>();

const STATE_NORMALIZE: Record<string, string> = {
  "jammu and kashmir": "Jammu & Kashmir",
  "andaman and nicobar islands": "Andaman & Nicobar Islands",
  "dadra and nagar haveli": "Dadra & Nagar Haveli and Daman & Diu",
  "daman and diu": "Dadra & Nagar Haveli and Daman & Diu",
  "the dadra and nagar haveli and daman and diu": "Dadra & Nagar Haveli and Daman & Diu",
  "nct of delhi": "Delhi",
  "orissa": "Odisha",
  "pondicherry": "Puducherry",
};

/**
 * Resolves ANY of India's 19,000+ 6-digit PIN codes to District + State
 * using India Post's free public API (no API key, ₹0 forever).
 */
export async function lookupIndianPincode(pin: string): Promise<PinLookupResult | null> {
  if (!/^\d{6}$/.test(pin)) return null;
  if (pinCache.has(pin)) return pinCache.get(pin) ?? null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
      cache: "force-cache",
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = (await res.json()) as Array<{
      Status?: string;
      PostOffice?: Array<{ Name?: string; District?: string; State?: string }>;
    }>;
    const first = json?.[0]?.PostOffice?.[0];
    if (!first || !first.District || !first.State) {
      pinCache.set(pin, null);
      return null;
    }

    const rawState = first.State.trim();
    const normalizedState =
      STATE_NORMALIZE[rawState.toLowerCase()] ?? rawState;

    const result: PinLookupResult = {
      pin,
      district: first.District.trim(),
      state: normalizedState,
      area: first.Name?.trim(),
    };
    pinCache.set(pin, result);
    return result;
  } catch {
    return null;
  }
}
