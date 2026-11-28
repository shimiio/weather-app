import type WeatherData from "../types/weatherApiForecast";
import type SearchCity from "../types/weatherApiSearch";

/**
 * All requests go through our own ASP.NET Core proxy (`/api/*`),
 * which adds the weatherapi.com key on the server, so the key never reaches the browser.
 * In development Vite forwards `/api` to the proxy (see vite.config.ts).
 */

const DEFAULT_ERROR = "Failed to fetch weather data";

/**
 * GET request to the proxy that turns error responses into readable messages
 *
 * @param path the proxy endpoint with query string
 * @param signal aborts the request when it is no longer needed
 * @returns parsed JSON response
 */

const request = async <T>(path: string, signal?: AbortSignal): Promise<T> => {
  const response = await fetch(path, { signal });

  // The proxy returns errors as problem details: { title, detail }
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.detail ?? problem?.title ?? DEFAULT_ERROR);
  }

  return response.json() as Promise<T>;
};

/**
 * Fetches the current weather and a 3-day forecast
 *
 * @param city city name, "lat,lon" coordinates or a city url from search
 * @param signal aborts the request when it is no longer needed
 * @returns strictly typed WeatherData object
 */

export const fetchWeather = (
  city: string,
  signal?: AbortSignal,
): Promise<WeatherData> =>
  request<WeatherData>(`/api/forecast?q=${encodeURIComponent(city)}`, signal);

/**
 * searchCities function to fetch city search results
 *
 * @param query the city name query string
 * @param signal aborts the request when the input changes
 * @returns a list of SearchCity objects matching the query
 */

export const searchCities = async (
  query: string,
  signal?: AbortSignal,
): Promise<SearchCity[]> => {
  if (!query || query.trim().length < 3) return [];

  return request<SearchCity[]>(
    `/api/search?q=${encodeURIComponent(query.trim())}`,
    signal,
  );
};
