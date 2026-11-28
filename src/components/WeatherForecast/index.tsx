import type WeatherData from "../../types/weatherApiForecast";
import CurrentWeather from "./weatherComponents/CurrentWeather";
import WeatherInfo from "./weatherComponents/WeatherInfo";
import ForecastScroll from "./weatherComponents/ForecastScroll";

interface WeatherForecastProps {
  weatherData: WeatherData | null;
  isLoading: boolean;
  error: Error | null;
}

/**
 * WeatherForecast component
 *
 * - combines all weatherComponents into one WeatherForecast component
 *
 * @returns CurrentWeather WeatherInfo DayIndicator components
 */

function WeatherForecast({
  weatherData,
  isLoading,
  error,
}: WeatherForecastProps) {
  return (
    <main className="flex flex-col w-full lg:grid lg:grid-cols-2 lg:gap-x-10 xl:gap-x-12">
      <CurrentWeather
        weatherData={weatherData}
        isLoading={isLoading}
        error={error}
      />
      <WeatherInfo
        weatherData={weatherData}
        isLoading={isLoading}
        error={error}
      />
      <ForecastScroll
        weatherData={weatherData}
        isLoading={isLoading}
        error={error}
      />
    </main>
  );
}

export default WeatherForecast;
