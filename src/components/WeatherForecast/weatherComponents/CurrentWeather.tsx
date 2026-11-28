import { useWeatherStore } from "../../../store/weatherStore";
import type WeatherData from "../../../types/weatherApiForecast";
import { getDayDate, getDayName } from "../../../utils/formatDate";
import { useWeatherTheme } from "../../../hooks/useWeatherTheme";

interface CurrentWeatherProps {
  weatherData: WeatherData | null;
  isLoading: boolean;
  error: Error | null;
}

/**
 * CurrentWeather component
 *
 * @param weatherData the full API response object
 * @param isLoading controls the skeleton loading UI
 * @param error error object if the API call fails
 */

function CurrentWeather({
  weatherData,
  isLoading,
  error,
}: CurrentWeatherProps) {
  const dayOffset = useWeatherStore((state) => state.dayOffset);

  // Get the forecast day data based on the current day offset
  const forecastDay = weatherData?.forecast?.forecastday[dayOffset];

  // Get the day of the week
  const dayName = getDayName(forecastDay?.date, "long");

  // Formatted date
  const formattedDate = getDayDate(forecastDay?.date);

  // Current condition
  const temperature =
    dayOffset === 0 ? weatherData?.current.temp_c : forecastDay?.day.avgtemp_c;

  const currentCondition =
    dayOffset === 0
      ? weatherData?.current.condition.text
      : forecastDay?.day.condition.text;

  // Weather icon and day theme
  const { theme, cardBg: dayTheme } = useWeatherTheme(weatherData);
  const Icon = theme.icon;

  return (
    <>
      {error ? (
        <div
          className={`${dayTheme} p-5 py-10 w-full rounded-3xl text-red-400 text-center text-2xl`}
        >
          {error.message}
        </div>
      ) : (
        <>
          {isLoading ? (
            <div className="h-107 w-full bg-gray-300/20 animate-pulse rounded-3xl mb-5 lg:mb-0 xl:h-130 2xl:h-150"></div>
          ) : (
            <div
              className={`text-white ${dayTheme} p-8 py-9 mb-5 rounded-3xl shadow transition-colors duration-1000 ease-in-out sm:py-12 lg:mb-0 xl:py-14 2xl:py-18 2xl:rounded-4xl`}
            >
              {/* day of the week and date */}
              <div className="mb-8 sm:px-6 xl:mb-9 2xl:px-8">
                <h2 className="text-5xl text-white font-medium mb-1 xl:mb-2 2xl:text-6xl">
                  {dayName}
                </h2>
                <h2 className="text-xl text-white/60 font-medium px-1 2xl:text-2xl">
                  {formattedDate}
                </h2>
              </div>

              {/* icon */}
              <div className="flex justify-center mb-6 xl:mb-8 2xl:mb-10">
                <Icon
                  className={`${theme.text} w-18 h-18 sm:w-20 sm:h-20 xl:w-22 xl:h-22 2xl:w-26 2xl:h-26`}
                />
              </div>

              {/* temperature */}
              <div className="flex justify-center mb-2 xl:mb-3">
                <span className="text-6xl text-white font-medium 2xl:text-7xl">
                  {Math.round(temperature ?? 0)}°
                </span>
              </div>

              {/* condition */}
              <div className="flex justify-center text-white/60 text-xl mb-6 sm:mb-8 xl:mb-10 2xl:mb-16 2xl:text-2xl">
                <span className="font-medium text-center">
                  {currentCondition}
                </span>
              </div>

              {/* temperature range */}
              <div className="flex flex-row justify-evenly text-xl xl:text-2xl">
                <span className="flex flex-row text-white/75">
                  L {Math.round(forecastDay?.day.mintemp_c ?? 0)}°
                </span>

                <span className="flex flex-row text-white/75">
                  H {Math.round(forecastDay?.day.maxtemp_c ?? 0)}°
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}

export default CurrentWeather;
