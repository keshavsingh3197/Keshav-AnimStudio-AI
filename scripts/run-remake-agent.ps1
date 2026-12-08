<#
.SYNOPSIS
    Local machine CLI runner for AnimStudio AI's YouTube Remake & Delivery Agent.
.DESCRIPTION
    Queues and monitors an end-to-end YouTube Remake & Delivery job against your local
    running AnimStudio API (http://localhost:5172) from any YouTube URL and/or custom content,
    targeting a specific connected YouTube channel.
.EXAMPLE
    .\scripts\run-remake-agent.ps1 -Url "https://youtu.be/wsgyi1KV7Y8" -Channel "KeshavSinghWorld" -PublishMode SchedulePeakSeo
.EXAMPLE
    .\scripts\run-remake-agent.ps1 -Content "5 AI Tools Every Indian Creator Needs in 2026" -Channel "KeshavSinghWorld" -Language hi -FlowImage "C:\Users\DEV01\Downloads\flow.png"
#>
[CmdletBinding()]
param(
    [string]$ApiBase = "http://localhost:5172",
    [string]$Url = "",
    [string]$Content = "",
    [string]$StyleNotes = "",
    [Parameter(Mandatory = $true)]
    [string]$Channel,
    [ValidateSet("hi", "en")]
    [string]$Language = "hi",
    [string]$VoiceId = "Orus",
    [string]$CategoryId = "27",
    [ValidateSet("ReviewFirst", "SchedulePeakSeo", "PublishNow")]
    [string]$PublishMode = "ReviewFirst",
    [string]$FlowImage = "",
    [string]$BearerToken = $env:ANIMSTUDIO_TOKEN,
    [switch]$Watch
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($Url) -and [string]::IsNullOrWhiteSpace($Content)) {
    throw "Provide -Url (YouTube video link) and/or -Content (your topic or script notes)."
}

$headers = @{ "Accept" = "application/json" }
if (-not [string]::IsNullOrWhiteSpace($BearerToken)) {
    $headers["Authorization"] = "Bearer $BearerToken"
}

Write-Host "Connecting to local AnimStudio Remake Agent at $ApiBase ..." -ForegroundColor Cyan
$cfgResp = Invoke-RestMethod -Uri "$ApiBase/api/remake-agent/config" -Headers $headers -Method Get
if (-not $cfgResp.success) {
    throw "Failed to fetch agent config: $($cfgResp.message)"
}

$channels = @($cfgResp.data.channels)
$matched = $channels | Where-Object {
    $_.channelId -eq $Channel -or
    $_.channelTitle -like "*$Channel*" -or
    ($_.channelHandle -and $_.channelHandle -like "*$Channel*")
} | Select-Object -First 1

if (-not $matched) {
    $avail = ($channels | ForEach-Object { "$($_.channelTitle) ($($_.channelHandle) / $($_.channelId))" }) -join ", "
    throw "Connected channel matching '$Channel' not found. Available connected channels: $avail"
}

Write-Host "Target Channel locked: $($matched.channelTitle) [$($matched.channelId)]" -ForegroundColor Green

$body = @{
    sourceYouTubeUrl      = $Url
    customContentPrompt   = $Content
    styleNotes            = $StyleNotes
    targetChannelId       = $matched.channelId
    language              = $Language
    voiceId               = $VoiceId
    categoryId            = $CategoryId
    bgmPresetId           = "neon-cyber"
    generateFullVideo     = $true
    generateShort         = $true
    generateThumbnail     = $true
    generateCommunityPack = $true
    publishMode           = $PublishMode
} | ConvertTo-Json -Depth 5

$createResp = Invoke-RestMethod -Uri "$ApiBase/api/remake-agent/jobs" -Headers $headers -Method Post -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($body))
if (-not $createResp.success) {
    throw "Could not queue job: $($createResp.message)"
}

$job = $createResp.data
Write-Host "Queued Remake Delivery Job: $($job.id)" -ForegroundColor Yellow
Write-Host "Manage visually in AnimStudio UI: http://localhost:4200/automation/remake-agent" -ForegroundColor Cyan

if (-not [string]::IsNullOrWhiteSpace($FlowImage) -and (Test-Path $FlowImage)) {
    Write-Host "Uploading custom Google Flow backdrop ($FlowImage)..." -ForegroundColor Cyan
    Add-Type -AssemblyName System.Net.Http
    $httpClient = [System.Net.Http.HttpClient]::new()
    try {
        if (-not [string]::IsNullOrWhiteSpace($BearerToken)) {
            $httpClient.DefaultRequestHeaders.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new("Bearer", $BearerToken)
        }
        $multipart = [System.Net.Http.MultipartFormDataContent]::new()
        $fileBytes = [System.IO.File]::ReadAllBytes((Resolve-Path $FlowImage).Path)
        $byteContent = [System.Net.Http.ByteArrayContent]::new($fileBytes)
        $multipart.Add($byteContent, "file", [System.IO.Path]::GetFileName($FlowImage))
        $uploadResp = $httpClient.PostAsync("$ApiBase/api/remake-agent/jobs/$($job.id)/backdrop", $multipart).GetAwaiter().GetResult()
        if (-not $uploadResp.IsSuccessStatusCode) {
            throw "Backdrop upload failed with HTTP $([int]$uploadResp.StatusCode): $($uploadResp.Content.ReadAsStringAsync().GetAwaiter().GetResult())"
        }
        Write-Host "Backdrop attached!" -ForegroundColor Green
    }
    finally {
        $httpClient.Dispose()
    }
}

if ($Watch) {
    Write-Host "Watching local delivery worker progress..." -ForegroundColor Cyan
    while ($true) {
        Start-Sleep -Seconds 4
        $poll = (Invoke-RestMethod -Uri "$ApiBase/api/remake-agent/jobs/$($job.id)" -Headers $headers -Method Get).data
        Write-Host ("[{0}%] {1} — {2}" -f $poll.progressPercent, $poll.status, $poll.currentStepLabel)
        if ($poll.status -in @("ReadyForReview", "Scheduled", "Published", "Failed", "Cancelled", 7, 9, 10, 11, 12)) {
            if ($poll.fullYouTubeUrl)  { Write-Host "Full Video: $($poll.fullYouTubeUrl)" -ForegroundColor Green }
            if ($poll.shortYouTubeUrl) { Write-Host "Short URL:  $($poll.shortYouTubeUrl)" -ForegroundColor Green }
            if ($poll.fullVideoPath)   { Write-Host "Local Full MP4:  $($poll.fullVideoPath)" -ForegroundColor Gray }
            if ($poll.shortVideoPath)  { Write-Host "Local Short MP4: $($poll.shortVideoPath)" -ForegroundColor Gray }
            if ($poll.errorMessage)    { Write-Host "Error: $($poll.errorMessage)" -ForegroundColor Red }
            break
        }
    }
}
