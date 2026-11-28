import { useState, useRef, useEffect } from "react";
import { MapPin, MapPinPen } from "lucide-react";
import type WeatherData from "../../types/weatherApiForecast";
import { useWeatherStore } from "../../store/weatherStore";
import { useCitySearch } from "../../hooks/useCitySearch";
import { useWeatherTheme } from "../../hooks/useWeatherTheme";

interface HeaderProps {
  weatherData: WeatherData | null;
  isLoading: boolean;
}

/**
 * Header component
 *
 * @returns City search
 */

function Header({ weatherData, isLoading }: HeaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [cityInput, setCityInput] = useState("");

  // Create a ref to the search container
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Weather store variables and functions
  const setSearchQuery = useWeatherStore((state) => state.setSearchQuery);
  const setDayOffset = useWeatherStore((state) => state.setDayOffset);
  const isManualSearch = useWeatherStore((state) => state.isManualSearch);

  const options = useCitySearch(cityInput);

  // Handle clicks outside the search container to close it
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsEditing(false); // Close
        setCityInput(""); // Clear input when clicking outside
      }
    }

    if (isEditing) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isEditing]);

  // Handle search form submission
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();

    if (cityInput.trim()) {
      setSearchQuery(cityInput, true);
      setIsEditing(false);
      setDayOffset(0);
      setCityInput("");
    }
  };

  // Handle clicking on a city option
  const handleOptionClick = (cityUrl: string) => {
    setSearchQuery(cityUrl, true);
    setIsEditing(false);
    setDayOffset(0);
    setCityInput("");
  };

  // Day theme
  const { isDay, cardBg } = useWeatherTheme(weatherData);
  const dayTheme = `${cardBg} ${isDay ? "border-black/5" : "border-white/15"}`;

  return (
    <header className="flex flex-row justify-between mb-6 px-2 lg:px-0 lg:mb-7 2xl:mb-10">
      {isLoading ? (
        <div className="h-11 w-40 bg-gray-300/20 rounded-3xl animate-pulse"></div>
      ) : (
        // City search and display section
        <div className="text-white">
          {isEditing ? (
            <div ref={searchContainerRef} className="relative">
              <form
                onSubmit={handleSearch}
                className={`flex items-center border ${dayTheme} backdrop-blur-lg shadow-lg px-5 py-2 gap-1 rounded-3xl w-fit max-w-42 xl:max-w-49 xl:px-6`}
              >
                <MapPinPen className="shrink-0 opacity-30 w-4 h-4 xl:w-5 xl:h-5" />
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder={weatherData?.location?.name || "City not found"}
                  aria-label="Search for a city"
                  className="text-xl font-medium placeholder:opacity-20 outline-none focus:ring-0 min-w-0 xl:text-2xl"
                  autoFocus
                />
              </form>
              {options.length > 0 && isEditing && (
                <ul
                  className={`absolute text-xl z-10 space-y-4 p-2 px-4 pb-5 mt-2 border ${dayTheme} backdrop-blur-lg w-42 rounded-3xl left-0 xl:text-2xl xl:w-49 xl:pb-6 xl:pt-4 xl:px-5`}
                >
                  {options.map((city) => (
                    <li key={city.id}>
                      {/* A button, so the list also works with the keyboard */}
                      <button
                        type="button"
                        onClick={() => handleOptionClick(city.url)}
                        className="w-full text-left cursor-pointer hover:opacity-70 focus-visible:opacity-70 outline-none transition-opacity"
                      >
                        <div>{city.name}</div>
                        <div className="text-xs text-white/70">
                          {city.country}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            // Display current city name with edit button
            <>
              <button
                onClick={() => setIsEditing(true)}
                className={`flex items-center border ${dayTheme} px-5 py-2 rounded-3xl shadow-lg transition duration-1000 ease-in-out cursor-pointer xl:px-6`}
              >
                {isManualSearch ? (
                  <MapPinPen className="shrink-0 mr-1 w-4 h-4 xl:w-5 xl:h-5" />
                ) : (
                  <MapPin className="shrink-0 mr-1 w-4 h-4 xl:w-5 xl:h-5" />
                )}
                <span className="font-medium text-xl xl:text-2xl">
                  {weatherData?.location?.name || "City not found"}
                </span>
                <span className="text-white/50 ml-0.5">⌄</span>
              </button>
            </>
          )}
        </div>
      )}

      <div className="flex text-white/60 text-2xl font-bold items-center">
        °C
      </div>
    </header>
  );
}

export default Header;
