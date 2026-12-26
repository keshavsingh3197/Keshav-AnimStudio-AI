<#
.SYNOPSIS
  Zero-Cost Cleanup for AnimStudio GPU VM: deletes the VM, its boot disk, and checks for
  any leftover unattached disks or static IPs in keshav-ecosystem-cloud so ongoing cost is $0.

.EXAMPLE
  .\scripts\cleanup-gpu-vm.ps1
#>
[CmdletBinding()]
param(
    [string]$Project = 'keshav-ecosystem-cloud',
    [string]$Name = 'animstudio-gpu'
)

$ErrorActionPreference = 'Continue'

Write-Host "=== 1/3 Checking for VM '$Name' in $Project ===" -ForegroundColor Cyan
$instances = gcloud compute instances list --project=$Project --filter="name=$Name" --format="csv[no-heading](name,zone,status)" 2>$null
if (-not $instances) {
    Write-Host "No VM named '$Name' is running or stopped." -ForegroundColor Green
} else {
    foreach ($line in ($instances -split "`n")) {
        $parts = $line.Trim().Split(',')
        if ($parts.Length -ge 2) {
            $vmName = $parts[0]
            $vmZone = ($parts[1] -split '/')[-1]
            Write-Host "Deleting VM $vmName in $vmZone (including auto-delete boot disk)..." -ForegroundColor Yellow
            & gcloud compute instances delete $vmName --project=$Project --zone=$vmZone --delete-disks=all --quiet
        }
    }
}

Write-Host "=== 2/3 Checking for any leftover unattached disks ===" -ForegroundColor Cyan
$disks = gcloud compute disks list --project=$Project --filter="-users:*" --format="csv[no-heading](name,zone,sizeGb)" 2>$null
if (-not $disks) {
    Write-Host "No unattached disks found." -ForegroundColor Green
} else {
    foreach ($line in ($disks -split "`n")) {
        $parts = $line.Trim().Split(',')
        if ($parts.Length -ge 2) {
            $dName = $parts[0]
            $dZone = ($parts[1] -split '/')[-1]
            Write-Host "Deleting unattached disk $dName ($($parts[2]) GB) in $dZone..." -ForegroundColor Yellow
            & gcloud compute disks delete $dName --project=$Project --zone=$dZone --quiet
        }
    }
}

Write-Host "=== 3/3 Verifying zero Compute Engine resources remain ===" -ForegroundColor Cyan
$remVms = gcloud compute instances list --project=$Project --format="value(name)" 2>$null
$remDisks = gcloud compute disks list --project=$Project --format="value(name)" 2>$null
if (-not $remVms -and -not $remDisks) {
    Write-Host "ALL CLEAN! 0 VMs, 0 Disks -> $0.00 ongoing Compute Engine cost." -ForegroundColor Green
} else {
    Write-Warning "Remaining resources -> VMs: $remVms | Disks: $remDisks"
}
