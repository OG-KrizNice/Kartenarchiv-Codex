using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

internal static class Launcher
{
    const string Address = "http://127.0.0.1:4179/";

const string AppId = "OGKrizNice.MeinKartenarchiv";
    const string AppDisplayName = "Mein Kartenarchiv";

    [StructLayout(LayoutKind.Sequential)]
    struct PropertyKey
    {
        public Guid Format;
        public uint Id;
    }

    [StructLayout(LayoutKind.Explicit, Size = 24)]
    struct PropVariant
    {
        [FieldOffset(0)] public ushort Type;
        [FieldOffset(8)] public IntPtr Value;
    }

    [ComImport, Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPropertyStore
    {
        [PreserveSig] int GetCount(out uint count);
        [PreserveSig] int GetAt(uint index, out PropertyKey key);
        [PreserveSig] int GetValue(ref PropertyKey key, out PropVariant value);
        [PreserveSig] int SetValue(ref PropertyKey key, ref PropVariant value);
        [PreserveSig] int Commit();
    }

    [DllImport("shell32.dll")]
    static extern int SHGetPropertyStoreForWindow(IntPtr window, ref Guid iid,
        [MarshalAs(UnmanagedType.Interface)] out IPropertyStore properties);

    [DllImport("ole32.dll")]
    static extern int PropVariantClear(ref PropVariant value);

    static bool SetWindowProperty(IPropertyStore store, uint id, string text)
    {
        var key = new PropertyKey { Format = new Guid("9f4c2855-9f79-4b39-a8d0-e1d42de1d5f3"), Id = id };
        var value = new PropVariant { Type = 31, Value = Marshal.StringToCoTaskMemUni(text) };
        try { return store.SetValue(ref key, ref value) == 0; }
        finally { PropVariantClear(ref value); }
    }

    static void SetTaskbarIdentity(IntPtr window, string executable)
    {
        IPropertyStore properties;
        var iid = typeof(IPropertyStore).GUID;
        if (SHGetPropertyStoreForWindow(window, ref iid, out properties) != 0 || properties == null) return;
        try
        {
            // Set the relaunch metadata before Windows assigns the window to the explicit group.
            if (SetWindowProperty(properties, 2, "\"" + executable + "\"") &&
                SetWindowProperty(properties, 3, executable + ",-32512") &&
                SetWindowProperty(properties, 4, AppDisplayName) &&
                SetWindowProperty(properties, 5, AppId))
                properties.Commit();
        }
        catch (COMException) { /* Use the window icon set below even if Windows denies taskbar metadata. */ }
        finally { Marshal.ReleaseComObject(properties); }
    }

    [DllImport("user32.dll")]
    static extern IntPtr SendMessageTimeout(IntPtr window, uint message, UIntPtr kind, IntPtr icon,
        uint flags, uint timeout, out UIntPtr result);

    [STAThread]
    static int Main(string[] args)
    {
        bool smoke = args.Length == 1 && args[0] == "--smoke-test";
        using (var mutex = new Mutex(false, @"Local\MeinKartenarchiv.Windows"))
        {
            try { if (!mutex.WaitOne(0)) return 0; }
            catch (AbandonedMutexException) { }
            try { Run(smoke); return 0; }
            catch (Exception error)
            {
                if (!smoke) MessageBox.Show(error.Message, "Mein Kartenarchiv", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
            finally { mutex.ReleaseMutex(); }
        }
    }

    static void Run(bool smoke)
    {
        using (var resource = Assembly.GetExecutingAssembly().GetManifestResourceStream("archive-web.zip"))
        using (var assets = new ZipArchive(resource, ZipArchiveMode.Read))
        using (var icon = smoke ? null : Icon.ExtractAssociatedIcon(Application.ExecutablePath))
        {
            var server = new TcpListener(IPAddress.Loopback, 4179);
            server.Start();
            Process browser = null;
            try
            {
                if (!smoke)
                {
                    var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "Mein Kartenarchiv", "Browserprofil");
                    Directory.CreateDirectory(profile);
                    browser = Process.Start(new ProcessStartInfo(FindBrowser(),
                        "--user-data-dir=\"" + profile + "\" --no-first-run --disable-background-mode --app=" + Address)
                        { UseShellExecute = false });
                }

                var deadline = DateTime.UtcNow.AddSeconds(60);
                var nextIconCheck = DateTime.MinValue;
                var decorated = IntPtr.Zero;
                while (smoke ? DateTime.UtcNow < deadline : !browser.HasExited)
                {
                    if (icon != null && browser != null && DateTime.UtcNow >= nextIconCheck)
                    {
                        browser.Refresh();
                        var window = browser.MainWindowHandle;
                        if (window != IntPtr.Zero && window != decorated)
                        {
                            SetTaskbarIdentity(window, Application.ExecutablePath);
                            UIntPtr ignored;
                            var small = SendMessageTimeout(window, 0x80, UIntPtr.Zero, icon.Handle, 2, 100, out ignored);
                            var large = SendMessageTimeout(window, 0x80, new UIntPtr(1), icon.Handle, 2, 100, out ignored);
                            if (small != IntPtr.Zero && large != IntPtr.Zero) decorated = window;
                        }
                        nextIconCheck = DateTime.UtcNow.AddSeconds(1);
                    }
                    if (server.Pending()) using (var client = server.AcceptTcpClient()) Serve(client, assets);
                    else Thread.Sleep(40);
                }
            }
            finally { server.Stop(); if (browser != null) browser.Dispose(); }
        }
    }

    static string FindBrowser()
    {
        foreach (var root in new[] { Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) })
        {
            foreach (var relative in new[] { @"Google\Chrome\Application\chrome.exe", @"Microsoft\Edge\Application\msedge.exe" })
            {
                var path = Path.Combine(root, relative);
                if (File.Exists(path)) return path;
            }
        }
        throw new InvalidOperationException("Bitte installiere Google Chrome oder Microsoft Edge.");
    }

    static void Serve(TcpClient client, ZipArchive assets)
    {
        client.ReceiveTimeout = 1000;
        client.SendTimeout = 2000;
        try
        {
            var stream = client.GetStream();
            var header = new StringBuilder();
            var deadline = DateTime.UtcNow.AddSeconds(3);
            bool complete = false;
            while (header.Length < 16384 && DateTime.UtcNow < deadline)
            {
                int next = stream.ReadByte();
                if (next < 0) return;
                header.Append((char)next);
                int n = header.Length;
                if (n >= 4 && header[n-4] == '\r' && header[n-3] == '\n' && header[n-2] == '\r' && header[n-1] == '\n')
                { complete = true; break; }
            }
            if (!complete) { Reply(stream, "400 Bad Request"); return; }
            var lines = header.ToString().Split(new[] { "\r\n" }, StringSplitOptions.None);
            var request = lines[0].Split(' ');
            if (request.Length != 3 || !request[1].StartsWith("/") ||
                !Array.Exists(lines, line => line.Equals("Host: 127.0.0.1:4179", StringComparison.OrdinalIgnoreCase)))
            { Reply(stream, "400 Bad Request"); return; }
            if (request[0] != "GET" && request[0] != "HEAD") { Reply(stream, "405 Method Not Allowed"); return; }
            var path = Uri.UnescapeDataString(request[1].Split('?')[0]).TrimStart('/');
            if (path.Length == 0) path = "index.html";
            var entry = assets.GetEntry(path);
            var type = MimeType(Path.GetExtension(path));
            if (entry == null || type == null) { Reply(stream, "404 Not Found"); return; }
            Reply(stream, "200 OK", type, entry.Length);
            if (request[0] == "GET") using (var file = entry.Open()) file.CopyTo(stream);
        }
        catch (IOException) { }
        catch (ArgumentException) { }
    }

    static void Reply(Stream stream, string status, string type = "text/plain", long length = 0)
    {
        var header = Encoding.ASCII.GetBytes("HTTP/1.1 " + status + "\r\nConnection: close\r\nContent-Type: " + type +
            "\r\nContent-Length: " + length + "\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff" +
            "\r\nReferrer-Policy: strict-origin-when-cross-origin\r\n\r\n");
        stream.Write(header, 0, header.Length);
    }

    static string MimeType(string extension)
    {
        switch (extension)
        {
            case ".html": return "text/html; charset=utf-8";
            case ".js": return "text/javascript; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".png": return "image/png";
            case ".svg": return "image/svg+xml";
            case ".json": return "application/json";
            case ".webmanifest": return "application/manifest+json";
            default: return null;
        }
    }
}
