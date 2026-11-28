using System.ComponentModel.DataAnnotations;

namespace WeatherProxy.WeatherApi;

/// <summary>
/// Settings for weatherapi.com, bound from the "WeatherApi" configuration section.
/// The key never reaches the browser: set it with user-secrets locally
/// and with the WeatherApi__ApiKey environment variable in production.
/// </summary>
public sealed class WeatherApiOptions
{
    public const string SectionName = "WeatherApi";

    [Required, Url]
    public string BaseUrl { get; init; } = string.Empty;

    [Required]
    public string ApiKey { get; init; } = string.Empty;
}
