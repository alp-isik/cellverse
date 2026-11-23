# Opens the clock in a Chrome window of 1920 x 1080, in the middle of the main screen, so it shows
# what a full HD screen shows. It uses its own Chrome profile, so Chrome takes the size even when
# another Chrome window is open.
#   powershell -File tools/open-chrome-1080p.ps1
#   powershell -File tools/open-chrome-1080p.ps1 -Url "http://localhost:5173/?demo"

param([string]$Url = "http://localhost:5173/?demo")

Add-Type -AssemblyName System.Windows.Forms
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$width = 1920
$height = 1080
$left = [Math]::Max(0, [int](($screen.Width - $width) / 2))
$top = [Math]::Max(0, [int](($screen.Height - $height) / 2))

$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$profileDir = Join-Path $env:TEMP "clock-chrome-1080p"
# --app opens the page without tabs and the address bar, so almost all of the window is the page.
& $chrome "--user-data-dir=$profileDir" "--window-size=$width,$height" "--window-position=$left,$top" "--app=$Url"
