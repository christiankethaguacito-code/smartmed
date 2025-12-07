# SmartMed Android Studio Launcher (PowerShell)
# Sets proper Gradle configuration before launching Android Studio

Write-Host "Closing any existing Android Studio instances..." -ForegroundColor Yellow
Stop-Process -Name "studio64" -ErrorAction SilentlyContinue
Stop-Process -Name "java" -ErrorAction SilentlyContinue

Write-Host "Setting up Gradle environment..." -ForegroundColor Cyan
$env:GRADLE_USER_HOME = "C:\Android\.gradle"

# Also set it permanently for the user
[Environment]::SetEnvironmentVariable("GRADLE_USER_HOME", "C:\Android\.gradle", "User")

Write-Host "Starting Android Studio..." -ForegroundColor Green
Start-Process "C:\Program Files\Android\Android Studio\bin\studio64.exe" -ArgumentList "C:\Users\USER\OneDrive\Desktop\smartmed\mobile-app\SmartMedApp\android"

Write-Host "`nAndroid Studio is starting with SAFE Gradle home" -ForegroundColor Yellow
Write-Host "GRADLE_USER_HOME=$env:GRADLE_USER_HOME" -ForegroundColor Gray
