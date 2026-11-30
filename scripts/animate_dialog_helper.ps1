param(
    [int]$Seconds = 600,
    [int]$IntervalMs = 600
)
# DEV-ONLY helper: while an Adobe Animate dialog (#32770) is open, bring it to the
# foreground/topmost and press Enter so a running JSFL script can proceed.
# Do NOT ship this with human handoff packages.
$ErrorActionPreference = 'SilentlyContinue'
$src = @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public class AnimateDialogTick {
    public delegate bool EnumProc(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder sb, int n);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool f);
    [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
    [DllImport("user32.dll")] public static extern IntPtr PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
    public static int Tick(uint target) {
        int count = 0;
        EnumWindows((h, l) => {
            uint p; GetWindowThreadProcessId(h, out p);
            if (p != target) return true;
            var cn = new StringBuilder(64); GetClassName(h, cn, 64);
            if (cn.ToString() == "#32770") {
                SetWindowPos(h, (IntPtr)(-1), 0, 0, 0, 0, 0x0043); // topmost|nomove|nosize|show
                uint fgpid; var fg = GetForegroundWindow();
                uint fgt = GetWindowThreadProcessId(fg, out fgpid);
                AttachThreadInput(GetCurrentThreadId(), fgt, true);
                SetForegroundWindow(h);
                AttachThreadInput(GetCurrentThreadId(), fgt, false);
                PostMessage(h, 0x0100, (IntPtr)0x0D, IntPtr.Zero); // WM_KEYDOWN Enter
                PostMessage(h, 0x0101, (IntPtr)0x0D, IntPtr.Zero); // WM_KEYUP Enter
                count++;
            }
            return true;
        }, IntPtr.Zero);
        return count;
    }
}
'@
try { Add-Type -TypeDefinition $src -Language CSharp } catch { Write-Output ("ADD-TYPE FAILED: " + $_); exit 1 }
$deadline = (Get-Date).AddSeconds($Seconds)
while ((Get-Date) -lt $deadline) {
    $p = Get-Process Animate -ErrorAction SilentlyContinue
    if ($p) {
        $n = [AnimateDialogTick]::Tick([uint32]$p.Id)
        if ($n -gt 0) { Write-Output ("handled dialogs: " + $n) }
    }
    Start-Sleep -Milliseconds $IntervalMs
}
Write-Output "helper finished"