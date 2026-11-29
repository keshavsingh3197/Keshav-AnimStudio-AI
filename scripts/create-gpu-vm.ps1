<#
.SYNOPSIS
  Creates the AnimStudio GPU render VM (n1-standard-4 + 1x NVIDIA T4) in the first zone
  that has a free T4, then stops it straight away so only the disk keeps billing.

.DESCRIPTION
  Google often runs out of T4 cards in a zone (ZONE_RESOURCE_POOL_EXHAUSTED). This tries
  the zones in order of price, skips "no capacity" answers, and halts on any other error.
  The VM gets a Google-side 4-hour run limit (it stops itself even if AnimStudio is off),
  no snapshot schedule, and no HTTP/HTTPS firewall tags.

  Needs the Google Cloud CLI signed in once: gcloud auth login
  Nothing here stores a credential; gcloud keeps its own login.

.EXAMPLE
  .\scripts\create-gpu-vm.ps1
  .\scripts\create-gpu-vm.ps1 -Zones europe-west1-b,europe-west1-c
#>
[CmdletBinding()]
param(
    [ValidatePattern('^[a-z][a-z0-9-]{4,28}[a-z0-9]$')]
    [string]$Project = 'keshav-ecosystem-cloud',

    [ValidatePattern('^[a-z](?:[-a-z0-9]{0,61}[a-z0-9])?$')]
    [string]$Name = 'animstudio-gpu',

    [ValidatePattern('^[a-z]{2,20}-[a-z]{2,20}[0-9]{1,2}-[a-z]$')]
    [string[]]$Zones = @(
        'us-central1-a', 'us-central1-b', 'us-central1-c', 'us-central1-f',
        'us-east1-c', 'us-east1-d', 'us-east4-a', 'us-east4-b', 'us-east4-c',
        'us-west1-a', 'us-west1-b',
        'europe-west1-b', 'europe-west1-c', 'europe-west1-d',
        'europe-west4-a', 'europe-west4-b', 'europe-west4-c',
        'europe-west2-a', 'europe-west2-b',
        'asia-southeast1-a', 'asia-southeast1-b', 'asia-southeast1-c',
        'asia-south1-a', 'asia-south1-b'
    ),

    # Leave the VM running after it is created (default: stop it at once).
    [switch]$KeepRunning
)

# Not 'Stop': Windows PowerShell 5.1 turns gcloud's ordinary stderr notes into terminating
# errors. Every failure that matters below is checked and thrown explicitly.
$ErrorActionPreference = 'Continue'

if (-not (Get-Command gcloud -ErrorAction SilentlyContinue)) {
    throw 'The Google Cloud CLI (gcloud) is not installed.'
}
$account = gcloud auth list --filter=status:ACTIVE --format='value(account)' 2>$null
if (-not $account) {
    throw 'gcloud is not signed in. Run: gcloud auth login'
}

# Capacity answers worth trying the next zone for; anything else stops the run.
$capacityPattern = 'ZONE_RESOURCE_POOL_EXHAUSTED|resource pool exhausted|currently unavailable|does not have enough resources|not available in zone|was not found'

foreach ($zone in $Zones) {
    Write-Host "== $zone" -ForegroundColor Cyan
    $output = & gcloud compute instances create $Name `
        "--project=$Project" "--zone=$zone" `
        '--machine-type=n1-standard-4' `
        '--accelerator=type=nvidia-tesla-t4,count=1' `
        '--maintenance-policy=TERMINATE' `
        '--provisioning-model=STANDARD' `
        '--max-run-duration=4h' '--instance-termination-action=STOP' `
        '--image-family=common-cu129-ubuntu-2204-nvidia-580' `
        '--image-project=deeplearning-platform-release' `
        '--boot-disk-size=50GB' '--boot-disk-type=pd-balanced' 2>&1 | Out-String
    $created = $LASTEXITCODE -eq 0

    if ($created) {
        Write-Host "Created $Name in $zone" -ForegroundColor Green
        if (-not $KeepRunning) {
            & gcloud compute instances stop $Name "--project=$Project" "--zone=$zone" --quiet
            Write-Host 'Stopped. Only the 50 GB disk bills now.' -ForegroundColor Green
        }
        Write-Host "Set CloudGpu:Zone = $zone in AnimStudio (Admin > Cloud GPU)."
        return
    }

    if ($output -match $capacityPattern) {
        Write-Host '   no free T4 here, trying the next zone' -ForegroundColor DarkYellow
        continue
    }

    Write-Host $output
    throw "Stopped on an unexpected error in $zone (not a capacity problem)."
}

Write-Warning 'No zone had a free T4 right now. Try again later, or ask for an L4 GPU quota.'
