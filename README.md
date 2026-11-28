# Weather Forecast

Current weather and a 3-day forecast for any city.

**Live:** [weather.kasian.dev](https://weather.kasian.dev)

## About

One of my first React projects. The app detects your location (or falls back to London),
shows the current weather with a 3-day forecast, and lets you search for any city.
The background and icons follow the weather and the time of day in the selected city.

### Features

- Geolocation with a fallback city
- City search with autocomplete (debounced, stale requests are cancelled)
- 3-day forecast with day switching
- Weather-based gradients and icons, separate day and night themes
- Loading skeletons and readable error messages
- Responsive layout from phones to wide monitors

### History

- **January – February 2026:** the original project, written by hand (all commits before the
  `portfolio refresh` merge). It called weatherapi.com straight from the browser and was hosted on Vercel.
- **November 2026:** a refresh before moving to my own VPS, done together with an AI coding agent
  (Claude Code): bug fixes, a small desktop layout cleanup, and an ASP.NET Core proxy so the
  API key no longer ships to the browser. The original design and structure were kept on purpose.

## Stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, Zustand, Lucide icons

**Backend:** ASP.NET Core 10 Minimal API (proxy to [weatherapi.com](https://www.weatherapi.com))

**Hosting:** Docker on a VPS behind Caddy

## Architecture

```
Browser ──► Caddy (HTTPS, weather.kasian.dev)
              │
              ▼
          ASP.NET Core container
            ├── /            built React app (wwwroot)
            ├── /api/forecast ─┐
            ├── /api/search  ──┴──► weatherapi.com (API key added on the server)
            └── /health
```

The proxy:

- keeps the API key on the server (Vite inlines every `VITE_*` variable into the public bundle)
- caches identical queries for 5 minutes (output caching) to save the API quota
- limits each IP to 60 requests per minute (rate limiting)
- returns errors as problem details, e.g. `"No matching location found."`

## Running locally

Requirements: Node.js 22+, .NET SDK 10, a free key from [weatherapi.com](https://www.weatherapi.com).

```bash
npm install

# Store the API key once (kept outside the repository)
dotnet user-secrets set "WeatherApi:ApiKey" "<your-key>" --project server/WeatherProxy

# Terminal 1: API proxy on http://localhost:5080
npm run dev:api

# Terminal 2: Vite on http://localhost:5173 (forwards /api to the proxy)
npm run dev
```

## Deployment

The `Dockerfile` builds the React app and the proxy into a single image.

On the server:

```bash
git clone https://github.com/shimiio/weather-app.git && cd weather-app

# The API key and the Docker network of the Caddy container (see `docker network ls`)
cat > .env <<'ENV'
WEATHER_API_KEY=<your-key>
CADDY_NETWORK=<caddy-network>
ENV

docker compose up -d --build
```

Caddy runs in its own container on the same Docker network, terminates HTTPS
and forwards to the app by its container name:

```caddy
weather.kasian.dev {
	encode zstd gzip
	reverse_proxy weather-app:8080
}
```

The app is not exposed to the internet directly. Port `127.0.0.1:5080` on the VPS
is only for checks like `curl 127.0.0.1:5080/health`.

To update: `git pull && docker compose up -d --build`.
