@echo off
REM SmartMed Android Studio Launcher with SAFE Gradle configuration

echo Setting up Gradle environment...
set GRADLE_USER_HOME=C:\Android\.gradle

echo Starting Android Studio...
start "" "C:\Program Files\Android\Android Studio\bin\studio64.exe" "C:\Users\USER\OneDrive\Desktop\smartmed\mobile-app\SmartMedApp\android"

echo Android Studio is starting with SAFE Gradle home
echo GRADLE_USER_HOME=%GRADLE_USER_HOME%
