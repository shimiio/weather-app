import { useWeatherStore } from "../store/weatherStore";
import { getCondition } from "../data/conditions";
import type WeatherData from "../types/weatherApiForecast";

/**
 * Picks the theme (icon, background, card style) for the selected forecast day
 *
 * - today follows the real day/night state of the city
 * - forecast days always use the day theme
 * - before the data arrives, the user's local time decides
 *
 * @param weatherData the full API response object
 * @returns the active theme, whether it is daytime, and the card background class
 */

export const useWeatherTheme = (weatherData: WeatherData | null) => {
  const dayOffset = useWeatherStore((state) => state.dayOffset);

  const code =
    dayOffset === 0
      ? weatherData?.current.condition.code
      : weatherData?.forecast.forecastday[dayOffset]?.day.condition.code;

  const condition = getCondition(code);

  let isDay: boolean;
  if (dayOffset !== 0) {
    isDay = true;
  } else if (weatherData) {
    isDay = weatherData.current.is_day === 1;
  } else {
    const currentHour = new Date().getHours();
    isDay = currentHour >= 6 && currentHour < 18;
  }

  return {
    theme: isDay ? condition.day : condition.night,
    isDay,
    // Darker cards on bright day backgrounds, lighter cards at night
    cardBg: isDay ? "bg-black/10" : "bg-white/10",
  };
};
