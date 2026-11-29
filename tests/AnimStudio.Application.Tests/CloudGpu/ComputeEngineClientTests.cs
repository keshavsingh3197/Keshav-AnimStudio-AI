using System.Net;
using System.Text;
using AnimStudio.Infrastructure.CloudGpu;
using Microsoft.Extensions.Logging.Abstractions;

namespace AnimStudio.Application.Tests.CloudGpu;

public sealed class ComputeEngineClientTests
{
    private static readonly ComputeTarget Target = new("keshav-ecosystem-cloud", "asia-south1-b", "animstudio-gpu");
    private const string InstanceUrl =
        "https://compute.googleapis.com/compute/v1/projects/keshav-ecosystem-cloud/zones/asia-south1-b/instances/animstudio-gpu";

    private sealed class FakeHandler(HttpStatusCode status, string body) : HttpMessageHandler
    {
        public List<HttpRequestMessage> Requests { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request);
            return Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") });
        }
    }

    private static (ComputeEngineClient Client, FakeHandler Handler) Client(HttpStatusCode status, string body)
    {
        var handler = new FakeHandler(status, body);
        return (new ComputeEngineClient(NullLogger<ComputeEngineClient>.Instance, handler), handler);
    }

    [Fact]
    public async Task Get_reads_status_machine_gpu_and_timestamps()
    {
        const string json = """
        {
          "name": "animstudio-gpu",
          "status": "RUNNING",
          "machineType": "https://www.googleapis.com/compute/v1/projects/p/zones/asia-south1-b/machineTypes/n1-standard-4",
          "guestAccelerators": [ { "acceleratorType": "projects/p/zones/asia-south1-b/acceleratorTypes/nvidia-tesla-t4", "acceleratorCount": 1 } ],
          "lastStartTimestamp": "2026-11-16T03:04:05.123-08:00",
          "lastStopTimestamp": "2026-11-15T10:00:00.000-08:00",
          "creationTimestamp": "2026-11-10T06:00:00.000-08:00"
        }
        """;
        var (client, handler) = Client(HttpStatusCode.OK, json);

        var info = await client.GetInstanceAsync("token-123", Target, CancellationToken.None);

        Assert.Equal("RUNNING", info.Status);
        Assert.Equal("n1-standard-4", info.MachineType);
        Assert.Equal("1 × nvidia-tesla-t4", info.Gpu);
        Assert.Equal(new DateTime(2026, 11, 16, 11, 4, 5, 123, DateTimeKind.Utc), info.LastStartTimestamp);
        Assert.Equal(new DateTime(2026, 11, 10, 14, 0, 0, DateTimeKind.Utc), info.CreationTimestamp);
        var request = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Get, request.Method);
        Assert.Equal(InstanceUrl, request.RequestUri!.ToString());
        Assert.Equal("Bearer", request.Headers.Authorization!.Scheme);
        Assert.Equal("token-123", request.Headers.Authorization.Parameter);
        Assert.DoesNotContain("token", request.RequestUri.Query);
    }

    [Fact]
    public async Task Get_404_means_the_vm_does_not_exist()
    {
        var (client, _) = Client(HttpStatusCode.NotFound, """{"error":{"code":404,"errors":[{"reason":"notFound"}]}}""");
        var info = await client.GetInstanceAsync("t", Target, CancellationToken.None);
        Assert.Equal("NOT_FOUND", info.Status);
    }

    [Fact]
    public async Task Start_posts_to_start_and_returns_the_operation()
    {
        var (client, handler) = Client(HttpStatusCode.OK, """{"name":"operation-1700000000000-abc-def","status":"RUNNING"}""");
        var op = await client.StartAsync("t", Target, CancellationToken.None);

        Assert.Equal("operation-1700000000000-abc-def", op);
        var request = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Post, request.Method);
        Assert.Equal(InstanceUrl + "/start", request.RequestUri!.ToString());
    }

    [Fact]
    public async Task Stop_posts_to_stop()
    {
        var (client, handler) = Client(HttpStatusCode.OK, """{"name":"operation-2","status":"PENDING"}""");
        await client.StopAsync("t", Target, CancellationToken.None);
        Assert.Equal(InstanceUrl + "/stop", Assert.Single(handler.Requests).RequestUri!.ToString());
    }

    [Theory]
    [InlineData(HttpStatusCode.NotFound, "cloud-gpu-not-found")]
    [InlineData(HttpStatusCode.Forbidden, "cloud-gpu-forbidden")]
    [InlineData(HttpStatusCode.Unauthorized, "cloud-gpu-unauthorized")]
    [InlineData(HttpStatusCode.Conflict, "cloud-gpu-conflict")]
    [InlineData(HttpStatusCode.TooManyRequests, "cloud-gpu-rate-limited")]
    [InlineData(HttpStatusCode.ServiceUnavailable, "cloud-gpu-google-error")]
    [InlineData(HttpStatusCode.BadRequest, "cloud-gpu-failed")]
    public async Task Start_errors_map_to_safe_codes(HttpStatusCode status, string code)
    {
        var (client, _) = Client(status, """{"error":{"code":0,"message":"secret internal detail","errors":[{"reason":"someReason"}]}}""");
        var ex = await Assert.ThrowsAsync<CloudGpuException>(() => client.StartAsync("t", Target, CancellationToken.None));
        Assert.Equal(code, ex.Code);
        Assert.DoesNotContain("secret internal detail", ex.Message);
    }

    [Theory]
    [InlineData(HttpStatusCode.BadRequest)]
    [InlineData(HttpStatusCode.Conflict)]
    [InlineData(HttpStatusCode.ServiceUnavailable)]
    public async Task Gpu_stockout_says_no_free_t4(HttpStatusCode status)
    {
        var (client, _) = Client(status,
            """{"error":{"code":400,"message":"The zone does not have enough resources (ZONE_RESOURCE_POOL_EXHAUSTED).","errors":[{"reason":"resourceNotReady"}]}}""");
        var ex = await Assert.ThrowsAsync<CloudGpuException>(() => client.StartAsync("t", Target, CancellationToken.None));
        Assert.Equal("cloud-gpu-stockout", ex.Code);
        Assert.Contains("no free T4", ex.Message);
    }

    [Fact]
    public async Task Failed_operation_reports_stockout()
    {
        var (client, _) = Client(HttpStatusCode.OK,
            """{"name":"operation-3","status":"DONE","error":{"errors":[{"code":"ZONE_RESOURCE_POOL_EXHAUSTED","message":"x"}]}}""");
        var op = await client.GetOperationAsync("t", Target, "operation-3", CancellationToken.None);
        Assert.True(op.Done);
        Assert.Equal("ZONE_RESOURCE_POOL_EXHAUSTED", op.ErrorCode);
        Assert.Equal("cloud-gpu-stockout", ComputeEngineClient.OperationFailure(op.ErrorCode).Code);
    }

    [Fact]
    public async Task Operation_names_are_allowlisted()
    {
        var (client, handler) = Client(HttpStatusCode.OK, "{}");
        await Assert.ThrowsAsync<CloudGpuException>(() => client.GetOperationAsync("t", Target, "../../evil", CancellationToken.None));
        Assert.Empty(handler.Requests);
    }

    [Theory]
    [InlineData("evil.com/x", "asia-south1-b", "animstudio-gpu")]
    [InlineData("keshav-ecosystem-cloud", "asia-south1-b/../../x", "animstudio-gpu")]
    [InlineData("keshav-ecosystem-cloud", "asia-south1-b", "gpu?x=1")]
    public async Task Invalid_targets_never_reach_the_network(string project, string zone, string name)
    {
        var (client, handler) = Client(HttpStatusCode.OK, "{}");
        var ex = await Assert.ThrowsAsync<CloudGpuException>(() =>
            client.GetInstanceAsync("t", new ComputeTarget(project, zone, name), CancellationToken.None));
        Assert.Equal("cloud-gpu-config-invalid", ex.Code);
        Assert.Empty(handler.Requests);
    }
}
