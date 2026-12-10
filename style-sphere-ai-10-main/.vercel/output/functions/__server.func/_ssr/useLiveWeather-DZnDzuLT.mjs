import { i as __toESM } from "../_runtime.mjs";
import { m as require_react } from "../_libs/@react-three/drei+[...].mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { Bt as isRedirect, x as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { n as requestLocation, t as getConsent } from "./consent-yeAcTX1u.mjs";
import { t as createSsrRpc } from "./createSsrRpc-CYMrOxm6.mjs";
import { a as stringType, i as objectType, r as numberType } from "../_libs/zod.mjs";
import { i as createServerFn } from "./server-3N6MPjjx.mjs";
import { t as requireSupabaseAuth } from "./auth-middleware-DWWb8NtB.mjs";
import { a as useProfile } from "./useWardrobe-BMQUcvVK.mjs";
// node_modules/.nitro/vite/services/ssr/assets/useLiveWeather-DZnDzuLT.js
var import_react = /* @__PURE__ */ __toESM(require_react());
function useServerFn(serverFn) {
	const router = useRouter();
	return import_react.useCallback(async (...args) => {
		try {
			const res = await serverFn(...args);
			if (isRedirect(res)) throw res;
			return res;
		} catch (err) {
			if (isRedirect(err)) {
				err.options._fromLocation = router.stores.location.get();
				return router.navigate(router.resolveRedirect(err).options);
			}
			throw err;
		}
	}, [router, serverFn]);
}
/**
* Current weather + place name for a coordinate pair.
* OpenWeatherMap's current-weather response already carries the city name,
* so no separate reverse-geocoding provider is needed.
*/
var getWeather = createServerFn({ method: "GET" }).inputValidator((input) => {
	if (typeof input?.lat !== "number" || typeof input?.lon !== "number") throw new Error("lat and lon are required");
	return {
		lat: input.lat,
		lon: input.lon
	};
}).handler(createSsrRpc("033e843dbe075ef3eae8090052a7e4a7d0f3b362f3e3f463b4ad9ddf481d7d44"));
var stylistInputSchema = objectType({
	city: stringType().trim().max(100).nullable().optional(),
	weather: stringType().trim().max(120).nullable().optional(),
	tempC: numberType().min(-100).max(70).nullable().optional(),
	humidity: numberType().min(0).max(100).nullable().optional(),
	question: stringType().trim().max(500).nullable().optional()
});
var getStylistBrief = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => stylistInputSchema.parse(input ?? {})).handler(createSsrRpc("4560cf9f7281713534b29d82f7b0c9aacf1fa882eef7e5863055202c9212351e"));
function useCoords() {
	const { user } = useAuth();
	const [coords, setCoords] = (0, import_react.useState)(null);
	const [denied, setDenied] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!user) return;
		const saved = getConsent(user.id)?.coords;
		if (saved) {
			setCoords(saved);
			return;
		}
		if (getConsent(user.id)?.location !== "granted") return;
		let alive = true;
		requestLocation().then((c) => alive && setCoords(c)).catch(() => alive && setDenied(true));
		return () => {
			alive = false;
		};
	}, [user]);
	return {
		coords,
		denied
	};
}
function useLiveWeather() {
	const { coords, denied } = useCoords();
	const weatherFn = useServerFn(getWeather);
	return {
		...useQuery({
			queryKey: [
				"weather",
				coords?.lat,
				coords?.lon
			],
			queryFn: () => weatherFn({ data: coords }),
			enabled: !!coords,
			staleTime: 6e5
		}),
		coords,
		denied
	};
}
function useStylistBrief() {
	const { data: weather } = useLiveWeather();
	const { data: profile } = useProfile();
	const { user } = useAuth();
	const briefFn = useServerFn(getStylistBrief);
	return useQuery({
		queryKey: [
			"stylist",
			weather?.city,
			weather?.condition,
			weather?.tempC,
			profile?.id
		],
		queryFn: () => briefFn({ data: {
			city: weather?.city ?? null,
			weather: weather?.description ?? null,
			tempC: weather?.tempC ?? null,
			humidity: weather?.humidity ?? null
		} }),
		enabled: !!profile && !!user && getConsent(user.id)?.privacy === true,
		staleTime: 18e5
	});
}
export { useStylistBrief as n, useLiveWeather as t };
