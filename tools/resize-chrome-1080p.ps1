# Makes the Chrome window that is open now 1920 x 1080, in the middle of the main screen, so the
# clock shows what a full HD screen shows. Press F11 in Chrome to drop the tabs and address bar too.
#   powershell -ExecutionPolicy Bypass -File tools/resize-chrome-1080p.ps1
# Windows gives one main window for each Chrome, so with more Chrome windows open, only one moves.

Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ChromeWindow {
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int command);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr window, int x, int y, int width, int height, bool repaint);
}
"@

$width = 1920
$height = 1080
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$left = [Math]::Max(0, [int](($screen.Width - $width) / 2))
$top = [Math]::Max(0, [int](($screen.Height - $height) / 2))
# 9 takes a maximized window back to its normal size, so it can be moved.
$restore = 9

$windows = Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 }
if ($null -eq $windows) {
  Write-Output "No Chrome window is open."
  exit 1
}
foreach ($process in $windows) {
  [ChromeWindow]::ShowWindow($process.MainWindowHandle, $restore) | Out-Null
  [ChromeWindow]::MoveWindow($process.MainWindowHandle, $left, $top, $width, $height, $true) | Out-Null
  Write-Output ("1920 x 1080: " + $process.MainWindowTitle)
}
