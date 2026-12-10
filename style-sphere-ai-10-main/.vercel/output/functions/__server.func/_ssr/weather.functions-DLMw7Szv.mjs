import { t as createServerRpc } from "./createServerRpc-D1WeggDt.mjs";
import { i as createServerFn } from "./server-3N6MPjjx.mjs";
// node_modules/.nitro/vite/services/ssr/assets/weather.functions-DLMw7Szv.js
var getWeather_createServerFn_handler = createServerRpc({
	id: "033e843dbe075ef3eae8090052a7e4a7d0f3b362f3e3f463b4ad9ddf481d7d44",
	name: "getWeather",
	filename: "src/lib/weather.functions.ts"
}, (opts) => getWeather.__executeServer(opts));
var getWeather = createServerFn({ method: "GET" }).inputValidator((input) => {
	if (typeof input?.lat !== "number" || typeof input?.lon !== "number") throw new Error("lat and lon are required");
	return {
		lat: input.lat,
		lon: input.lon
	};
}).handler(getWeather_createServerFn_handler, async ({ data }) => {
	const key = process.env["OPENWEATHER_API_KEY"];
	if (!key) throw new Error("Weather is not configured yet");
	const url = new URL("https://api.openweathermap.org/data/2.5/weather");
	url.searchParams.set("lat", String(data.lat));
	url.searchParams.set("lon", String(data.lon));
	url.searchParams.set("units", "metric");
	url.searchParams.set("appid", key);
	const res = await fetch(url);
	if (!res.ok) throw new Error("Couldn't reach the weather service");
	const json = await res.json();
	const w = json.weather?.[0];
	return {
		city: json.name ?? "Your area",
		country: json.sys?.country ?? "",
		tempC: Math.round(json.main?.temp ?? 0),
		feelsLikeC: Math.round(json.main?.feels_like ?? 0),
		humidity: json.main?.humidity ?? 0,
		windKph: Math.round((json.wind?.speed ?? 0) * 3.6),
		condition: w?.main ?? "Clear",
		description: w?.description ?? "clear sky",
		icon: w?.icon ?? "01d",
		isDay: (w?.icon ?? "01d").endsWith("d")
	};
});
export { getWeather_createServerFn_handler };
