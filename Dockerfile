# syntax=docker/dockerfile:1

# 1. Build the React app
FROM node:22-alpine AS client
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig*.json ./
COPY public ./public
COPY src ./src
RUN npm run build

# 2. Publish the ASP.NET Core proxy
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS server
WORKDIR /src
COPY server/WeatherProxy/WeatherProxy.csproj server/WeatherProxy/
RUN dotnet restore server/WeatherProxy/WeatherProxy.csproj
COPY server ./server
RUN dotnet publish server/WeatherProxy/WeatherProxy.csproj -c Release -o /app --no-restore

# 3. Runtime: the proxy serves both /api and the built React app from wwwroot
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=server /app ./
COPY --from=client /src/dist ./wwwroot
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "WeatherProxy.dll"]
