# Makes the Chrome window that is open now show the page at 2560 x 1440 real pixels, in the middle of the
# screen. The scene is 16:9 (320 x 180 grid steps), so a 16:9 page shows all of it: 8 real pixels per
# grid step. Chrome's tabs and address bar sit above the page, so the window is that much taller.
#   powershell -ExecutionPolicy Bypass -File tools/resize-chrome-1440p.ps1
# Windows gives one main window for each Chrome, so with more Chrome windows open, only one moves.
# F11 in Chrome hides the bars too: then a 16:9 screen shows the whole scene.

Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ChromeWindow {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int index);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int command);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr window, int x, int y, int width, int height, bool repaint);
}
"@

# Real pixels, not the pixels that Windows scaling makes (a 4K screen at 150% looks like 2560 x 1440).
[ChromeWindow]::SetProcessDPIAware() | Out-Null
$screenWidth = [ChromeWindow]::GetSystemMetrics(0)
$screenHeight = [ChromeWindow]::GetSystemMetrics(1)

$pageWidth = 2560
$pageHeight = 1440
# The height of Chrome's tabs and address bar, in real pixels, at 150% scaling. Change it if the page
# is not 16:9 on another screen.
$browserBarsHeight = 130
$windowHeight = $pageHeight + $browserBarsHeight
$left = [Math]::Max(0, [int](($screenWidth - $pageWidth) / 2))
$top = [Math]::Max(0, [int](($screenHeight - $windowHeight) / 2))
# 9 takes a maximized window back to its normal size, so it can be moved.
$restore = 9

$windows = Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 }
if ($null -eq $windows) {
  Write-Output "No Chrome window is open."
  exit 1
}
foreach ($process in $windows) {
  [ChromeWindow]::ShowWindow($process.MainWindowHandle, $restore) | Out-Null
  [ChromeWindow]::MoveWindow($process.MainWindowHandle, $left, $top, $pageWidth, $windowHeight, $true) | Out-Null
  Write-Output ("Page 2560 x 1440 on a " + $screenWidth + " x " + $screenHeight + " screen: " + $process.MainWindowTitle)
}
