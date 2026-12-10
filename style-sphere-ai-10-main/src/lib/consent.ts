export type ConsentRecord = {
  privacy: boolean;
  analytics: boolean;
  location: "granted" | "denied" | "skipped";
  city?: string | null;
  coords?: { lat: number; lon: number } | null;
  at: string;
};

const key = (userId: string) => `aurea.consent.${userId}`;

export function getConsent(userId: string): ConsentRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key(userId));
    return raw ? (JSON.parse(raw) as ConsentRecord) : null;
  } catch {
    return null;
  }
}

export function saveConsent(userId: string, record: ConsentRecord) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key(userId), JSON.stringify(record));
}

export function requestLocation(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location isn't supported on this device"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(new Error(err.message || "Location permission denied")),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  });
}
