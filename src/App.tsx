import Header from "./components/layout/Header";
import WeatherForecast from "./components/WeatherForecast";
import { useGeoLocation } from "./hooks/useGeoLocation";
import { useWeather } from "./hooks/useWeather";
import { useWeatherStore } from "./store/weatherStore";
import { useWeatherTheme } from "./hooks/useWeatherTheme";

/**
 * Main application component that renders the Header and WeatherForecast components.
 *
 * @returns Header and WeatherForecast components
 */

function App() {
  // Use custom hook to get user's geolocation
  useGeoLocation();

  const searchQuery = useWeatherStore((state) => state.searchQuery);

  // Fetch weather data through the proxy
  const {
    data,
    isLoading: isApiLoading,
    error,
  } = useWeather(searchQuery ?? "");

  // Determine if we should show the loading state
  const showLoading = isApiLoading || !searchQuery;

  // Background gradient for the selected day's weather
  const { theme } = useWeatherTheme(data ?? null);

  return (
    <div
      className={`min-h-screen flex flex-col p-6 pb-12 bg-linear-to-br ${theme.bg} transition-colors duration-1000 ease-in-out sm:px-17 sm:py-10 md:px-22 lg:justify-center lg:px-12 xl:px-16`}
    >
      {/* On desktop the content keeps a readable width and sits in the middle of the screen */}
      <div className="w-full lg:max-w-6xl lg:mx-auto 2xl:max-w-7xl">
        <Header weatherData={data ?? null} isLoading={showLoading} />

        <WeatherForecast
          weatherData={data ?? null}
          isLoading={showLoading}
          error={error}
        />
      </div>
    </div>
  );
}

export default App;
