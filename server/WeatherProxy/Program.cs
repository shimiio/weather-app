using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Options;
using WeatherProxy.WeatherApi;

var builder = WebApplication.CreateBuilder(args);

// weatherapi.com settings. The app refuses to start if the API key is missing.
builder.Services.AddOptions<WeatherApiOptions>()
    .BindConfiguration(WeatherApiOptions.SectionName)
    .ValidateDataAnnotations()
    .ValidateOnStart();

// Typed HttpClient, created and pooled by IHttpClientFactory
builder.Services.AddHttpClient<WeatherApiClient>((services, client) =>
{
    var options = services.GetRequiredService<IOptions<WeatherApiOptions>>().Value;
    client.BaseAddress = new Uri(options.BaseUrl.TrimEnd('/') + "/");
    client.Timeout = TimeSpan.FromSeconds(10);
});

// The same query within 5 minutes is answered from memory, which saves the API quota.
// The size limit keeps memory bounded even if someone sends thousands of different cities.
builder.Services.AddOutputCache(options =>
{
    options.SizeLimit = 50 * 1024 * 1024;
    options.AddPolicy(WeatherEndpoints.CachePolicy, policy => policy
        .Expire(TimeSpan.FromMinutes(5))
        .SetVaryByQuery("q"));
});

// 60 requests per minute per IP, so nobody can drain the API quota through the proxy
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy(WeatherEndpoints.RateLimitPolicy, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 60,
                Window = TimeSpan.FromMinutes(1),
            }));

    options.OnRejected = async (context, _) =>
    {
        var problemDetails = context.HttpContext.RequestServices
            .GetRequiredService<IProblemDetailsService>();

        await problemDetails.WriteAsync(new ProblemDetailsContext
        {
            HttpContext = context.HttpContext,
            ProblemDetails =
            {
                Status = StatusCodes.Status429TooManyRequests,
                Title = "Too many requests",
                Detail = "Too many requests. Please try again in a minute.",
            },
        });
    };
});

// Errors are returned as RFC 7807 problem details: { "title": ..., "detail": ... }
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();

// The app runs behind Caddy, so the real client IP and scheme come from X-Forwarded-* headers.
// Trusting any proxy is fine only because the app is reachable just from the VPS itself
// and from Caddy's Docker network (see docker-compose.yml), never from the internet.
//
// In production the chain is Cloudflare -> Caddy -> app, so X-Forwarded-For ends with
// "<visitor>, <cloudflare node>". ForwardLimit = 2 picks the visitor, so rate limiting works
// per visitor, not per Cloudflare node. It can't be spoofed: Cloudflare appends the real IP,
// and Caddy drops the header for requests that don't come from Cloudflare (trusted_proxies).
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 2;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

app.UseForwardedHeaders();

// Security headers for every response.
// The built page has no inline scripts or styles, so the CSP can stay strict:
// only our own files, plus Google Fonts for the Quicksand font.
app.Use(async (context, next) =>
{
    var headers = context.Response.Headers;
    headers.ContentSecurityPolicy =
        "default-src 'self'; script-src 'self'; " +
        "style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; " +
        "img-src 'self' data:; connect-src 'self'; object-src 'none'; " +
        "base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
    headers.XContentTypeOptions = "nosniff";
    headers.XFrameOptions = "DENY";
    headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    headers["Permissions-Policy"] = "geolocation=(self), camera=(), microphone=(), payment=(), usb=()";

    await next();
});

// Tell browsers to use HTTPS only (Caddy reports the original scheme via X-Forwarded-Proto)
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

app.UseExceptionHandler();
app.UseStatusCodePages();

// Serve the built React app from wwwroot (copied there by the Dockerfile).
// Vite puts content hashes into asset file names, so those can be cached forever,
// while index.html must always be revalidated to pick up a new deploy.
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = context =>
    {
        var headers = context.Context.Response.Headers;

        if (context.Context.Request.Path.StartsWithSegments("/assets"))
        {
            headers.CacheControl = "public, max-age=31536000, immutable";
        }
        else if (context.File.Name == "index.html")
        {
            headers.CacheControl = "no-cache";
        }
    },
});

app.UseRateLimiter();
app.UseOutputCache();

app.MapWeatherEndpoints();
app.MapHealthChecks("/health");

app.Run();
