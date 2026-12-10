// node_modules/.nitro/vite/services/ssr/assets/consent-yeAcTX1u.js
var key = (userId) => `aurea.consent.${userId}`;
function getConsent(userId) {
	if (typeof window === "undefined") return null;
	try {
		const raw = window.localStorage.getItem(key(userId));
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
}
function saveConsent(userId, record) {
	if (typeof window === "undefined") return;
	window.localStorage.setItem(key(userId), JSON.stringify(record));
}
function requestLocation() {
	return new Promise((resolve, reject) => {
		if (typeof navigator === "undefined" || !navigator.geolocation) {
			reject(/* @__PURE__ */ new Error("Location isn't supported on this device"));
			return;
		}
		navigator.geolocation.getCurrentPosition((pos) => resolve({
			lat: pos.coords.latitude,
			lon: pos.coords.longitude
		}), (err) => reject(new Error(err.message || "Location permission denied")), {
			enableHighAccuracy: false,
			timeout: 1e4,
			maximumAge: 3e5
		});
	});
}
export { requestLocation as n, saveConsent as r, getConsent as t };
