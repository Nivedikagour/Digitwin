import { createServerFn } from "@tanstack/react-start";

export type WeatherNow = {
  city: string;
  country: string;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKph: number;
  condition: string;
  description: string;
  icon: string;
  isDay: boolean;
};

/**
 * Current weather + place name for a coordinate pair.
 * OpenWeatherMap's current-weather response already carries the city name,
 * so no separate reverse-geocoding provider is needed.
 */
export const getWeather = createServerFn({ method: "GET" })
  .inputValidator((input: { lat: number; lon: number }) => {
    if (typeof input?.lat !== "number" || typeof input?.lon !== "number") {
      throw new Error("lat and lon are required");
    }
    return { lat: input.lat, lon: input.lon };
  })
  .handler(async ({ data }): Promise<WeatherNow> => {
    const key = process.env["OPENWEATHER_API_KEY"];
    if (!key) throw new Error("Weather is not configured yet");

    const url = new URL("https://api.openweathermap.org/data/2.5/weather");
    url.searchParams.set("lat", String(data.lat));
    url.searchParams.set("lon", String(data.lon));
    url.searchParams.set("units", "metric");
    url.searchParams.set("appid", key);

    const res = await fetch(url);
    if (!res.ok) throw new Error("Couldn't reach the weather service");
    const json = (await res.json()) as {
      name?: string;
      sys?: { country?: string };
      main?: { temp?: number; feels_like?: number; humidity?: number };
      wind?: { speed?: number };
      weather?: { main?: string; description?: string; icon?: string }[];
    };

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
      isDay: (w?.icon ?? "01d").endsWith("d"),
    };
  });
