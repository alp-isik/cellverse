# Makes the page in the open Chrome window as big as the screen allows, with every canvas pixel a whole
# block of real pixels, so all the detail of the canvas shows, sharp and even.
#   powershell -ExecutionPolicy Bypass -File tools/resize-chrome-max-detail.ps1
# The canvas is 640 x 360 pixels (320 x 180 grid steps, 2 pixels per step). The page gets a whole
# number of real pixels per canvas pixel: on a 3840 x 2160 screen, 5 (a page of 3200 x 1799 at 150% scaling), because
# Chrome's bars and the taskbar take room. F11 in Chrome hides the bars and gives 6.
# The script measures the page inside the window, so it works with or without the bookmarks bar.
# Windows gives one main window for each Chrome, so with more Chrome windows open, only one moves.

Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class ChromeWindow {
  [StructLayout(LayoutKind.Sequential)]
  public struct Rect { public int Left; public int Top; public int Right; public int Bottom; }
  public delegate bool ChildWindowCallback(IntPtr window, IntPtr data);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SystemParametersInfo(int action, int param, ref Rect rect, int winIni);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int command);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr window, int x, int y, int width, int height, bool repaint);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr window, out Rect rect);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr parent, ChildWindowCallback callback, IntPtr data);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr window, StringBuilder name, int size);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int width, int height, uint flags);

  // The part of a Chrome window that shows the page: its visible child window of the class
  // Chrome_RenderWidgetHostHWND. Returns false when there is none.
  public static bool FindPageRect(IntPtr chromeWindow, out Rect pageRect) {
    Rect found = new Rect();
    bool isFound = false;
    EnumChildWindows(chromeWindow, (child, data) => {
      StringBuilder className = new StringBuilder(64);
      GetClassName(child, className, 64);
      if (className.ToString() == "Chrome_RenderWidgetHostHWND" && IsWindowVisible(child)) {
        GetWindowRect(child, out found);
        isFound = true;
        return false;
      }
      return true;
    }, IntPtr.Zero);
    pageRect = found;
    return isFound;
  }
}
"@

# Real pixels, not the pixels that Windows scaling makes (a 4K screen at 150% looks like 2560 x 1440).
[ChromeWindow]::SetProcessDPIAware() | Out-Null

# The screen without the taskbar. 48 is SPI_GETWORKAREA.
$workArea = New-Object ChromeWindow+Rect
[ChromeWindow]::SystemParametersInfo(48, 0, [ref]$workArea, 0) | Out-Null
$workWidth = $workArea.Right - $workArea.Left
$workHeight = $workArea.Bottom - $workArea.Top

$canvasWidth = 640
$canvasHeight = 360
# 9 takes a maximized or full screen window back to its normal size, so it can be moved.
$restore = 9
# Chrome needs a moment to lay out the page after the window changes size.
$layoutWaitMs = 500

# The size of the window and of the page in it, in real pixels.
function Measure-ChromeWindow($window) {
  $windowRect = New-Object ChromeWindow+Rect
  $pageRect = New-Object ChromeWindow+Rect
  [ChromeWindow]::GetWindowRect($window, [ref]$windowRect) | Out-Null
  if (-not [ChromeWindow]::FindPageRect($window, [ref]$pageRect)) {
    return $null
  }
  return @{
    windowWidth = $windowRect.Right - $windowRect.Left
    windowHeight = $windowRect.Bottom - $windowRect.Top
    pageWidth = $pageRect.Right - $pageRect.Left
    pageHeight = $pageRect.Bottom - $pageRect.Top
    pageLeftInWindow = $pageRect.Left - $windowRect.Left
  }
}

$windows = Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 }
if ($null -eq $windows) {
  Write-Output "No Chrome window is open."
  exit 1
}
foreach ($process in $windows) {
  $window = $process.MainWindowHandle
  [ChromeWindow]::ShowWindow($window, $restore) | Out-Null
  # Chrome draws no page in a window that another window covers, so there is nothing to measure.
  # Topmost, then back to normal: the window ends on top, but the keyboard stays where it was.
  $noSizeMoveActivate = 0x13
  [ChromeWindow]::SetWindowPos($window, [IntPtr](-1), 0, 0, 0, 0, $noSizeMoveActivate) | Out-Null
  [ChromeWindow]::SetWindowPos($window, [IntPtr](-2), 0, 0, 0, 0, $noSizeMoveActivate) | Out-Null
  Start-Sleep -Milliseconds $layoutWaitMs

  # The room that is not page: the bars at the top, and the borders around the window.
  $before = Measure-ChromeWindow $window
  if ($null -eq $before) {
    Write-Output ("No page found in: " + $process.MainWindowTitle)
    continue
  }
  $extraWidth = $before.windowWidth - $before.pageWidth
  $extraHeight = $before.windowHeight - $before.pageHeight

  # The biggest whole number of real pixels per canvas pixel that fits in the work area.
  $scale = [Math]::Min([Math]::Floor(($workWidth - $extraWidth) / $canvasWidth), [Math]::Floor(($workHeight - $extraHeight) / $canvasHeight))
  if ($scale -lt 1) {
    Write-Output "The screen is too small for the whole canvas."
    exit 1
  }
  $pageWidth = $canvasWidth * $scale
  $pageHeight = $canvasHeight * $scale

  # The page in the middle of the work area.
  $left = $workArea.Left + [int](($workWidth - $pageWidth) / 2) - $before.pageLeftInWindow
  $top = $workArea.Top + [Math]::Max(0, [int](($workHeight - $pageHeight - $extraHeight) / 2))
  $windowWidth = $pageWidth + $extraWidth
  $windowHeight = $pageHeight + $extraHeight
  [ChromeWindow]::MoveWindow($window, $left, $top, $windowWidth, $windowHeight, $true) | Out-Null
  Start-Sleep -Milliseconds $layoutWaitMs
  $after = Measure-ChromeWindow $window

  # At 150% scaling, Chrome sizes the page in steps of 1.5 real pixels, so the wanted size may not
  # exist: 1800 comes out as 1799 or 1801. A page too big makes the scale-up uneven (1801 / 360 is
  # not a whole 5), and a page 1 pixel too small only cuts a real pixel row. So shrink until it fits.
  for ($try = 0; $try -lt 3 -and ($after.pageWidth -gt $pageWidth -or $after.pageHeight -gt $pageHeight); $try++) {
    $windowWidth -= [Math]::Max(0, $after.pageWidth - $pageWidth)
    $windowHeight -= [Math]::Max(0, $after.pageHeight - $pageHeight)
    [ChromeWindow]::MoveWindow($window, $left, $top, $windowWidth, $windowHeight, $true) | Out-Null
    Start-Sleep -Milliseconds $layoutWaitMs
    $after = Measure-ChromeWindow $window
  }

  Write-Output ("Page " + $after.pageWidth + " x " + $after.pageHeight + ", " + $scale + " real pixels per canvas pixel: " + $process.MainWindowTitle)
  if ($after.pageWidth -gt $pageWidth -or $after.pageHeight -gt $pageHeight -or $pageWidth - $after.pageWidth -gt 1 -or $pageHeight - $after.pageHeight -gt 1) {
    Write-Output ("Wanted " + $pageWidth + " x " + $pageHeight + ". Run the script again.")
  }
}
