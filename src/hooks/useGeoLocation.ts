import { useEffect } from "react";
import { useWeatherStore } from "../store/weatherStore";

const DEFAULT_CITY = "London";

// Show the default city if the user hasn't answered the permission prompt by then
const PROMPT_FALLBACK_DELAY = 5000;

/**
 * Custom hook to get user's geolocation and set it in the weather store
 *
 * @returns set city name from current geolocation in `searchQuery` variable
 */

export const useGeoLocation = () => {
  useEffect(() => {
    const { setSearchQuery } = useWeatherStore.getState();
    let isActive = true;

    // Set the default city unless some city is already shown
    const applyDefaultCity = () => {
      if (isActive && !useWeatherStore.getState().searchQuery) {
        setSearchQuery(DEFAULT_CITY);
      }
    };

    // Geolocation is missing in old browsers and on plain http
    if (!("geolocation" in navigator)) {
      applyDefaultCity();
      return;
    }

    // An unanswered permission prompt would otherwise keep the skeleton forever
    const fallbackTimer = setTimeout(applyDefaultCity, PROMPT_FALLBACK_DELAY);

    // Request geolocation from the browser
    const onSuccess = (position: GeolocationPosition) => {
      clearTimeout(fallbackTimer);

      // Permission granted late: don't replace a city the user picked by hand
      if (!isActive || useWeatherStore.getState().isManualSearch) return;

      const { latitude, longitude } = position.coords;
      const coords = `${latitude},${longitude}`;
      setSearchQuery(coords);
    };

    // Handle geolocation errors by setting default city
    const onError = (error: GeolocationPositionError) => {
      clearTimeout(fallbackTimer);
      console.warn("Geolocation denied or failed:", error.message);
      applyDefaultCity();
    };

    // Invoke geolocation API
    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
      timeout: 10_000,
      maximumAge: 10 * 60 * 1000,
    });

    return () => {
      isActive = false;
      clearTimeout(fallbackTimer);
    };
  }, []);
};
