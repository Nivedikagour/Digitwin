import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/useAuth";
import { getConsent, requestLocation } from "@/lib/consent";
import { getWeather } from "@/lib/weather.functions";
import { getStylistBrief } from "@/lib/stylist.functions";
import { useProfile } from "@/hooks/useWardrobe";

export type Coords = { lat: number; lon: number };

export function useCoords() {
  const { user } = useAuth();
  const [coords, setCoords] = useState<Coords | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    if (!user) return;
    const saved = getConsent(user.id)?.coords;
    if (saved) {
      setCoords(saved);
      return;
    }
    if (getConsent(user.id)?.location !== "granted") return;
    let alive = true;
    requestLocation()
      .then((c) => alive && setCoords(c))
      .catch(() => alive && setDenied(true));
    return () => {
      alive = false;
    };
  }, [user]);

  return { coords, denied };
}

export function useLiveWeather() {
  const { coords, denied } = useCoords();
  const weatherFn = useServerFn(getWeather);

  const weather = useQuery({
    queryKey: ["weather", coords?.lat, coords?.lon],
    queryFn: () => weatherFn({ data: coords as Coords }),
    enabled: !!coords,
    staleTime: 10 * 60 * 1000,
  });

  return { ...weather, coords, denied };
}

export function useStylistBrief() {
  const { data: weather } = useLiveWeather();
  const { data: profile } = useProfile();
  const { user } = useAuth();
  const briefFn = useServerFn(getStylistBrief);

  return useQuery({
    queryKey: ["stylist", weather?.city, weather?.condition, weather?.tempC, profile?.id],
    queryFn: () =>
      briefFn({
        data: {
          city: weather?.city ?? null,
          weather: weather?.description ?? null,
          tempC: weather?.tempC ?? null,
          humidity: weather?.humidity ?? null,
        },
      }),
    enabled: !!profile && !!user && getConsent(user.id)?.privacy === true,
    staleTime: 30 * 60 * 1000,
  });
}
