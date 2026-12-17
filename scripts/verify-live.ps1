param(
  [string]$BaseUrl = "https://ngminhtue.id.vn",
  [int]$Probes = 3,
  [int]$DelaySeconds = 10
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$normalizedUrl = $BaseUrl.Trim().TrimEnd("/")
if (-not $normalizedUrl.StartsWith("https://")) {
  Write-Error "[K2 FAIL] BaseUrl phai bat dau bang https:// (hien tai: $normalizedUrl)"
  exit 1
}

function Get-Utf8Body {
  param($Response)
  if ($null -ne $Response.RawContentStream) {
    return [System.Text.Encoding]::UTF8.GetString($Response.RawContentStream.ToArray())
  }
  return [string]$Response.Content
}

function Get-UnauthenticatedStatus {
  param([string]$Uri)
  try {
    $resp = Invoke-WebRequest -UseBasicParsing -Uri $Uri -MaximumRedirection 0 -TimeoutSec 15 -ErrorAction Stop
    return [int]$resp.StatusCode
  } catch [System.Net.WebException] {
    if ($null -ne $_.Exception.Response) {
      return [int]$_.Exception.Response.StatusCode
    }
    return -1
  }
}

$allPassed = $true
$results = New-Object System.Collections.Generic.List[object]

function Add-Result {
  param([string]$Code, [string]$Check, [bool]$Passed, [string]$Detail)
  $script:results.Add([PSCustomObject]@{
    Checklist = $Code
    Check     = $Check
    Status    = $(if ($Passed) { "PASS" } else { "FAIL" })
    Detail    = $Detail
  })
  if (-not $Passed) {
    $script:allPassed = $false
  }
}

Write-Host "=== Nghiem thu Cloud Live: $normalizedUrl ===" -ForegroundColor Cyan

# 1. K1 + K2: 3 timed probes <= 60s over HTTPS
for ($i = 1; $i -le $Probes; $i++) {
  if ($i -gt 1) {
    Start-Sleep -Seconds $DelaySeconds
  }

  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  try {
    $homeResp = Invoke-WebRequest -UseBasicParsing -Uri "$normalizedUrl/" -TimeoutSec 65
    $healthResp = Invoke-WebRequest -UseBasicParsing -Uri "$normalizedUrl/api/health" -TimeoutSec 65
    $sw.Stop()

    $elapsedSec = [Math]::Round($sw.Elapsed.TotalSeconds, 2)
    $healthJson = (Get-Utf8Body $healthResp) | ConvertFrom-Json
    $ok = ($homeResp.StatusCode -eq 200) -and ($healthResp.StatusCode -eq 200) -and ($healthJson.database -eq "connected") -and ($elapsedSec -le 60)
    Add-Result -Code "K1/K2" -Check "Probe #$i (/ + /api/health)" -Passed $ok -Detail "HTTP $($homeResp.StatusCode)/$($healthResp.StatusCode), db=$($healthJson.database), time=${elapsedSec}s"
  } catch {
    $sw.Stop()
    $elapsedSec = [Math]::Round($sw.Elapsed.TotalSeconds, 2)
    Add-Result -Code "K1/K2" -Check "Probe #$i (/ + /api/health)" -Passed $false -Detail "Error after ${elapsedSec}s: $($_.Exception.Message)"
  }
}

# 2. K4 / K13: Public HTML real content (no lorem ipsum / placeholder)
try {
  $pageResp = Invoke-WebRequest -UseBasicParsing -Uri "$normalizedUrl/" -TimeoutSec 30
  $html = Get-Utf8Body $pageResp
  $hasName = $html.Contains("Nguyễn Minh Tuệ")
  $lowerHtml = $html.ToLowerInvariant()
  $hasPlaceholder = $lowerHtml.Contains("lorem ipsum") -or $lowerHtml.Contains("your name")
  Add-Result -Code "K4/K13" -Check "Public HTML real content" -Passed ($pageResp.StatusCode -eq 200 -and $hasName -and (-not $hasPlaceholder)) -Detail "hasName=$hasName, hasPlaceholder=$hasPlaceholder"
} catch {
  Add-Result -Code "K4/K13" -Check "Public HTML real content" -Passed $false -Detail $_.Exception.Message
}

# 3. K4: Dynamic PostgreSQL M1-M7 via /api/portfolio
try {
  $portResp = Invoke-WebRequest -UseBasicParsing -Uri "$normalizedUrl/api/portfolio" -TimeoutSec 30
  $pj = (Get-Utf8Body $portResp) | ConvertFrom-Json
  $countsOk = ($null -ne $pj.profile) -and ($pj.educations.Count -ge 1) -and ($pj.skills.Count -ge 1) -and ($pj.projects.Count -ge 2) -and ($pj.certificates.Count -ge 1) -and ($pj.activities.Count -ge 1) -and ($pj.posts.Count -ge 1)
  Add-Result -Code "K4" -Check "Dynamic DB M1-M7 (/api/portfolio)" -Passed ($portResp.StatusCode -eq 200 -and $countsOk) -Detail "edu=$($pj.educations.Count), skills=$($pj.skills.Count), proj=$($pj.projects.Count), certs=$($pj.certificates.Count), act=$($pj.activities.Count), posts=$($pj.posts.Count)"
} catch {
  Add-Result -Code "K4" -Check "Dynamic DB M1-M7 (/api/portfolio)" -Passed $false -Detail $_.Exception.Message
}

# 4. K4 (M1): Public CV PDF download
try {
  $cvResp = Invoke-WebRequest -UseBasicParsing -Uri "$normalizedUrl/cv/CV_NguyenMinhTue.pdf" -TimeoutSec 30
  $ct = [string]$cvResp.Headers["Content-Type"]
  $cvOk = ($cvResp.StatusCode -eq 200) -and ($ct -like "*application/pdf*") -and ($cvResp.RawContentLength -gt 1000)
  Add-Result -Code "K4(M1)" -Check "CV PDF download" -Passed $cvOk -Detail "HTTP $($cvResp.StatusCode), Content-Type=$ct, bytes=$($cvResp.RawContentLength)"
} catch {
  Add-Result -Code "K4(M1)" -Check "CV PDF download" -Passed $false -Detail $_.Exception.Message
}

# 5. RBAC: Unauthenticated GUEST blocked on protected APIs
$adminStatus = Get-UnauthenticatedStatus -Uri "$normalizedUrl/api/admin/profile"
Add-Result -Code "RBAC" -Check "Guest blocked on /api/admin/profile" -Passed ($adminStatus -eq 401) -Detail "HTTP $adminStatus (expected 401)"

$verifierStatus = Get-UnauthenticatedStatus -Uri "$normalizedUrl/api/verifier/certificates"
Add-Result -Code "RBAC" -Check "Guest blocked on /api/verifier/certificates" -Passed ($verifierStatus -eq 401) -Detail "HTTP $verifierStatus (expected 401)"

$results | Format-Table -AutoSize

if (-not $allPassed) {
  Write-Error "Co it nhat 1 tieu chi nghiem thu KHONG DAT."
  exit 1
}

Write-Host "TAT CA TIEU CHI K1/K2/K4/K13/RBAC DEU DAT!" -ForegroundColor Green
exit 0
