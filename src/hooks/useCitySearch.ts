import { useState, useEffect } from "react";
import { searchCities } from "../api/weatherApi";
import type SearchCity from "../types/weatherApiSearch";

/**
 * useCitySearch custom hook to search for cities
 *
 * @param cityInput the city name input string
 * @returns a list of SearchCity options
 */

export const useCitySearch = (cityInput: string) => {
  const [options, setOptions] = useState<SearchCity[]>([]);

  useEffect(() => {
    // Clear options if input is empty or too short
    if (cityInput.trim().length < 3) {
      return;
    }

    // Aborts the request if the input changes before the response arrives,
    // so a slow old response can't replace the results for the new input
    const controller = new AbortController();

    // Debounce the search to avoid excessive API calls
    const timeId = setTimeout(async () => {
      try {
        const result = await searchCities(cityInput, controller.signal);
        setOptions(result);
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error(error);
        setOptions([]);
      }
    }, 500);

    // Cleanup function to clear timeout, abort the request and reset options
    return () => {
      clearTimeout(timeId);
      controller.abort();
      setOptions([]);
    };
  }, [cityInput]);

  return options;
};
