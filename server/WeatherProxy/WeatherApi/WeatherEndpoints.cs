namespace WeatherProxy.WeatherApi;

/// <summary>
/// /api/* endpoints that the React app calls instead of weatherapi.com.
/// </summary>
public static class WeatherEndpoints
{
    public const string RateLimitPolicy = "weather-api";
    public const string CachePolicy = "weather-api";

    private const int MaxQueryLength = 100;

    public static IEndpointRouteBuilder MapWeatherEndpoints(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api")
            .RequireRateLimiting(RateLimitPolicy)
            .CacheOutput(CachePolicy);

        // GET /api/forecast?q=London  (q can also be "lat,lon" or a city url from /api/search)
        api.MapGet("/forecast", async (string? q, WeatherApiClient client, CancellationToken ct) =>
        {
            if (Validate(q, minLength: 1) is { } problem)
            {
                return problem;
            }

            return await client.GetForecastAsync(q!.Trim(), ct);
        });

        // GET /api/search?q=Lon
        api.MapGet("/search", async (string? q, WeatherApiClient client, CancellationToken ct) =>
        {
            if (Validate(q, minLength: 3) is { } problem)
            {
                return problem;
            }

            return await client.SearchAsync(q!.Trim(), ct);
        });

        return app;
    }

    private static IResult? Validate(string? query, int minLength)
    {
        var length = query?.Trim().Length ?? 0;

        if (length >= minLength && length <= MaxQueryLength)
        {
            return null;
        }

        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["q"] = [$"Must be between {minLength} and {MaxQueryLength} characters."],
        });
    }
}
