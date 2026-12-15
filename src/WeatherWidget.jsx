
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Cloud,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  Sun,
  Wind,
  MapPin,
  Search,
  Droplets,
  Thermometer,
  Clock3,
  RefreshCw,
} from "lucide-react";

const WEATHER_CODES = {
  0: { label: "Clear sky", icon: "sun" },
  1: { label: "Mainly clear", icon: "sun" },
  2: { label: "Partly cloudy", icon: "cloud" },
  3: { label: "Overcast", icon: "cloud" },
  45: { label: "Foggy", icon: "cloud" },
  48: { label: "Rime fog", icon: "cloud" },
  51: { label: "Light drizzle", icon: "rain" },
  53: { label: "Drizzle", icon: "rain" },
  55: { label: "Heavy drizzle", icon: "rain" },
  56: { label: "Freezing drizzle", icon: "rain" },
  57: { label: "Freezing drizzle", icon: "rain" },
  61: { label: "Light rain", icon: "rain" },
  63: { label: "Moderate rain", icon: "rain" },
  65: { label: "Heavy rain", icon: "rain" },
  66: { label: "Freezing rain", icon: "rain" },
  67: { label: "Freezing rain", icon: "rain" },
  71: { label: "Light snowfall", icon: "snow" },
  73: { label: "Snowfall", icon: "snow" },
  75: { label: "Heavy snowfall", icon: "snow" },
  77: { label: "Snow grains", icon: "snow" },
  80: { label: "Rain showers", icon: "rain" },
  81: { label: "Rain showers", icon: "rain" },
  82: { label: "Heavy rain showers", icon: "rain" },
  85: { label: "Snow showers", icon: "snow" },
  86: { label: "Heavy snow showers", icon: "snow" },
  95: { label: "Thunderstorm", icon: "rain" },
  96: { label: "Thunderstorm with hail", icon: "rain" },
  99: { label: "Heavy thunderstorm", icon: "rain" },
};

function getWeatherMessage(code, windSpeed, temperature) {
  if (code >= 95) return "A little stormy outside. Stay safe and cozy. ♡";
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return "A magical snowy day. Keep yourself warm. ❄";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return "A rainy day is perfect for a warm drink and a little journaling. ☕";
  if (windSpeed >= 25)
    return "The breeze is dancing outside. Take a little moment to enjoy it. 🍃";
  if (temperature >= 32)
    return "It's quite warm today. Stay hydrated and take it slow. 🌷";
  if (temperature <= 15)
    return "A chilly little day. Wrap yourself in something cozy. 🧣";
  if (code === 0 || code === 1)
    return "A lovely sunny day. Let a little sunshine find you. ☀";
  return "A gentle day for collecting little moments. ♡";
}

function WeatherIcon({ code, size = 46 }) {
  const type = WEATHER_CODES[code]?.icon || "cloud";

  if (type === "sun") return <Sun size={size} strokeWidth={1.4} />;
  if (type === "rain") return <CloudRain size={size} strokeWidth={1.4} />;
  if (type === "snow") return <CloudSnow size={size} strokeWidth={1.4} />;
  return <Cloud size={size} strokeWidth={1.4} />;
}

function WeatherAtmosphere({ weather }) {
  if (!weather) return null;

  const code = weather.weather_code;
  const isRain = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code);
  const isSnow = [71, 73, 75, 77, 85, 86].includes(code);
  const isSunny = [0, 1].includes(code) && weather.is_day === 1;
  const isWindy = weather.wind_speed_10m >= 25;

  const effects = [
    ...(isRain ? ["rain"] : []),
    ...(isSnow ? ["snow"] : []),
    ...(isSunny ? ["sun"] : []),
    ...(isWindy ? ["wind"] : []),
  ];

  if (!effects.length) return null;

  return createPortal(
    <div className="weather-atmosphere" aria-hidden="true">
      {effects.includes("sun") && (
        <div className="weather-sun-glow" />
      )}

      {effects.includes("rain") && (
        <div className="weather-rain-layer">
          {Array.from({ length: 55 }, (_, i) => (
            <span
              key={i}
              style={{
                left: `${(i * 37) % 100}%`,
                animationDelay: `${(i % 13) * -0.31}s`,
                animationDuration: `${0.7 + (i % 5) * 0.16}s`,
              }}
            />
          ))}
        </div>
      )}

      {effects.includes("snow") && (
        <div className="weather-snow-layer">
          {Array.from({ length: 35 }, (_, i) => (
            <span
              key={i}
              style={{
                left: `${(i * 29) % 100}%`,
                animationDelay: `${(i % 12) * -0.8}s`,
                animationDuration: `${5 + (i % 6)}s`,
                fontSize: `${7 + (i % 4) * 3}px`,
              }}
            >
              ❄
            </span>
          ))}
        </div>
      )}

      {effects.includes("wind") && (
        <div className="weather-wind-layer">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              style={{
                top: `${8 + (i * 17) % 85}%`,
                animationDelay: `${(i % 6) * -1.2}s`,
                animationDuration: `${2.5 + (i % 4)}s`,
              }}
            >
              {i % 2 === 0 ? "🍃" : "✧"}
            </span>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}

export default function WeatherWidget() {
  const [city, setCity] = useState("Dhaka");
  const [cityInput, setCityInput] = useState("");
  const [weather, setWeather] = useState(null);
  const [hourly, setHourly] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [coordinates, setCoordinates] = useState({
    latitude: 23.8103,
    longitude: 90.4125,
  });

  const loadWeather = async (latitude, longitude) => {
    setLoading(true);
    setError("");

    try {
      const url = new URL("https://api.open-meteo.com/v1/forecast");

      url.search = new URLSearchParams({
        latitude,
        longitude,
        current: [
          "temperature_2m",
          "relative_humidity_2m",
          "apparent_temperature",
          "is_day",
          "weather_code",
          "wind_speed_10m",
        ].join(","),
        hourly: [
          "temperature_2m",
          "precipitation_probability",
          "weather_code",
        ].join(","),
        forecast_days: "1",
        timezone: "auto",
      }).toString();

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Weather data could not be loaded.");
      }

      const data = await response.json();

      setWeather(data.current);

      const currentIndex = data.hourly.time.findIndex(
        (time) => time >= data.current.time
      );

      const startIndex = currentIndex < 0 ? 0 : currentIndex;

      setHourly(
        data.hourly.time
          .slice(startIndex, startIndex + 6)
          .map((time, index) => ({
            time,
            temperature:
              data.hourly.temperature_2m[startIndex + index],
            rain:
              data.hourly.precipitation_probability[startIndex + index],
            code:
              data.hourly.weather_code[startIndex + index],
          }))
      );
    } catch (err) {
      setError("Couldn't load the weather. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWeather(coordinates.latitude, coordinates.longitude);
  }, [coordinates]);

  const searchCity = async (event) => {
    event.preventDefault();

    const query = cityInput.trim();
    if (!query) return;

    setLoading(true);
    setError("");

    try {
      const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
      url.search = new URLSearchParams({
        name: query,
        count: "1",
        language: "en",
        format: "json",
      }).toString();

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("City search failed.");
      }

      const data = await response.json();

      if (!data.results?.length) {
        setError("Couldn't find that city. Try another name.");
        setLoading(false);
        return;
      }

      const result = data.results[0];

      setCity(
        result.name +
          (result.country ? `, ${result.country}` : "")
      );
      setCoordinates({
        latitude: result.latitude,
        longitude: result.longitude,
      });
      setCityInput("");
    } catch {
      setError("City search failed. Please try again.");
      setLoading(false);
    }
  };

  const currentCode = weather?.weather_code;
  const currentCondition =
    WEATHER_CODES[currentCode]?.label || "Weather";

  const localTime = (value) =>
    new Date(value).toLocaleTimeString([], {
      hour: "numeric",
      hour12: true,
    });

  return (
    <>
      <section className="weather-widget">
        <div className="weather-heading">
          <div>
            <span className="eyebrow">
              <Sun size={13} /> TODAY'S LITTLE WEATHER
            </span>
            <h2>A little outside update.</h2>
            <p>Let's see what the sky is up to today.</p>
          </div>

          <span className="weather-heading-flower">☁</span>
        </div>

        <form className="weather-search" onSubmit={searchCity}>
          <MapPin size={16} />
          <input
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            placeholder="Search another city..."
            aria-label="Search city"
          />
          <button type="submit" aria-label="Search city" disabled={loading}>
            <Search size={16} />
          </button>
        </form>

        {error && <p className="weather-error">{error}</p>}

        {loading && !weather ? (
          <div className="weather-loading">
            <RefreshCw size={20} className="weather-spinner" />
            <span>Looking at the sky...</span>
          </div>
        ) : weather ? (
          <>
            <div className="weather-main-card">
              <div className="weather-current">
                <div className="weather-location">
                  <MapPin size={14} />
                  {city}
                </div>

                <div className="weather-temperature">
                  <WeatherIcon code={currentCode} size={58} />
                  <strong>
                    {Math.round(weather.temperature_2m)}°
                  </strong>
                  <span>°C</span>
                </div>

                <h3>{currentCondition}</h3>
                <p>
                  Feels like {Math.round(weather.apparent_temperature)}°C
                </p>
              </div>

              <div className="weather-message">
                <span>♡ A LITTLE NOTE FOR TODAY</span>
                <p>
                  {getWeatherMessage(
                    currentCode,
                    weather.wind_speed_10m,
                    weather.temperature_2m
                  )}
                </p>
              </div>
            </div>

            <div className="weather-details">
              <div>
                <Thermometer size={18} />
                <span>Feels like</span>
                <strong>{Math.round(weather.apparent_temperature)}°C</strong>
              </div>

              <div>
                <Droplets size={18} />
                <span>Humidity</span>
                <strong>{weather.relative_humidity_2m}%</strong>
              </div>

              <div>
                <Wind size={18} />
                <span>Wind speed</span>
                <strong>{Math.round(weather.wind_speed_10m)} km/h</strong>
              </div>
            </div>

            <div className="weather-hourly">
              <div className="weather-hourly-heading">
                <h3>
                  <Clock3 size={15} /> The next few hours
                </h3>
                <span>HOURLY FORECAST</span>
              </div>

              <div className="weather-hourly-list">
                {hourly.map((item) => (
                  <div className="weather-hour" key={item.time}>
                    <span>{localTime(item.time)}</span>
                    <WeatherIcon code={item.code} size={23} />
                    <strong>{Math.round(item.temperature)}°</strong>
                    <small>
                      <Droplets size={11} />
                      {item.rain ?? 0}%
                    </small>
                  </div>
                ))}
              </div>
            </div>

            <div className="weather-updated">
              Live weather · {new Date(weather.time).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              })}
              <button
                type="button"
                onClick={() => loadWeather(coordinates.latitude, coordinates.longitude)}
                disabled={loading}
                aria-label="Refresh weather"
              >
                <RefreshCw size={13} />
                Refresh
              </button>
            </div>

            <WeatherAtmosphere weather={weather} />
          </>
        ) : (
          <div className="weather-loading">
            Weather information is not available right now.
          </div>
        )}
      </section>
    </>
  );
}
