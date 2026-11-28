using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;

namespace WeatherProxy.WeatherApi;

/// <summary>
/// Typed HttpClient for weatherapi.com.
/// Adds the API key to each request and passes successful JSON responses through unchanged,
/// so the frontend keeps working with the same response types.
/// </summary>
public sealed class WeatherApiClient(
    HttpClient httpClient,
    IOptions<WeatherApiOptions> options,
    ILogger<WeatherApiClient> logger)
{
    public Task<IResult> GetForecastAsync(string query, CancellationToken ct) =>
        SendAsync("forecast.json", new()
        {
            ["q"] = query,
            ["days"] = "3",
            ["aqi"] = "no",
            ["alerts"] = "no",
        }, ct);

    public Task<IResult> SearchAsync(string query, CancellationToken ct) =>
        SendAsync("search.json", new() { ["q"] = query }, ct);

    private async Task<IResult> SendAsync(
        string path,
        Dictionary<string, string?> parameters,
        CancellationToken ct)
    {
        parameters["key"] = options.Value.ApiKey;
        var uri = QueryHelpers.AddQueryString(path, parameters);

        HttpResponseMessage response;
        try
        {
            response = await httpClient.GetAsync(uri, ct);
        }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested)
        {
            // HttpClient.Timeout elapsed (the browser did not cancel the request)
            logger.LogWarning("weatherapi.com did not respond in time");
            return Results.Problem(
                statusCode: StatusCodes.Status504GatewayTimeout,
                title: "Weather service timeout",
                detail: "The weather service did not respond in time. Please try again.");
        }
        catch (HttpRequestException ex)
        {
            logger.LogError(ex, "Request to weatherapi.com failed");
            return ServiceUnavailable();
        }

        using (response)
        {
            var body = await response.Content.ReadAsStringAsync(ct);

            if (response.IsSuccessStatusCode)
            {
                return Results.Content(body, "application/json");
            }

            var message = TryReadErrorMessage(body);

            // 400 means a problem with the user's input, e.g. "No matching location found."
            if (response.StatusCode == HttpStatusCode.BadRequest)
            {
                return Results.Problem(
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Bad request",
                    detail: message ?? "The weather service could not process this request.");
            }

            // 401/403 and the rest are our problems (invalid key, exceeded quota):
            // log the details, but don't show them to the user
            logger.LogError(
                "weatherapi.com returned {StatusCode}: {Message}",
                (int)response.StatusCode,
                message);

            return ServiceUnavailable();
        }
    }

    private static IResult ServiceUnavailable() =>
        Results.Problem(
            statusCode: StatusCodes.Status502BadGateway,
            title: "Weather service unavailable",
            detail: "The weather service is unavailable right now. Please try again later.");

    /// <summary>
    /// weatherapi.com errors look like { "error": { "code": 1006, "message": "..." } }
    /// </summary>
    private static string? TryReadErrorMessage(string body)
    {
        try
        {
            using var document = JsonDocument.Parse(body);
            return document.RootElement.TryGetProperty("error", out var error)
                && error.TryGetProperty("message", out var message)
                    ? message.GetString()
                    : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
