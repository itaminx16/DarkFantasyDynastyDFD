$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class UiSheetPacker {
    private struct Seg {
        public int Start, End;
        public Seg(int s, int e) { Start = s; End = e; }
    }

    private static List<Seg> FindSegments(int[] proj, int minVal, int minLen) {
        var segs = new List<Seg>();
        bool inSeg = false;
        int start = 0;
        for (int i = 0; i < proj.Length; i++) {
            if (proj[i] >= minVal && !inSeg) {
                inSeg = true;
                start = i;
            } else if (proj[i] < minVal && inSeg) {
                inSeg = false;
                if (i - start >= minLen) segs.Add(new Seg(start, i));
            }
        }
        if (inSeg && proj.Length - start >= minLen) segs.Add(new Seg(start, proj.Length));
        return segs;
    }

    private static bool IsWhiteBg(byte b, byte g, byte r) {
        return r > 232 && g > 232 && b > 232;
    }

    private static Bitmap CleanAndCropCell(Bitmap srcCell) {
        int w = srcCell.Width;
        int h = srcCell.Height;
        Bitmap bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(bmp)) {
            g.DrawImage(srcCell, 0, 0, w, h);
        }

        BitmapData bd = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = bd.Stride;
        byte[] px = new byte[stride * h];
        Marshal.Copy(bd.Scan0, px, 0, px.Length);

        bool[] visited = new bool[w * h];
        Queue<int> q = new Queue<int>();

        for (int x = 0; x < w; x++) {
            int[] ys = new int[] { 0, h - 1 };
            foreach (int y in ys) {
                int off = y * stride + x * 4;
                if (IsWhiteBg(px[off], px[off + 1], px[off + 2])) {
                    int idx = y * w + x;
                    if (!visited[idx]) { visited[idx] = true; q.Enqueue(idx); }
                }
            }
        }
        for (int y = 0; y < h; y++) {
            int[] xs = new int[] { 0, w - 1 };
            foreach (int x in xs) {
                int off = y * stride + x * 4;
                if (IsWhiteBg(px[off], px[off + 1], px[off + 2])) {
                    int idx = y * w + x;
                    if (!visited[idx]) { visited[idx] = true; q.Enqueue(idx); }
                }
            }
        }

        int[] dxs = new int[] { -1, 1, 0, 0 };
        int[] dys = new int[] { 0, 0, -1, 1 };
        while (q.Count > 0) {
            int cur = q.Dequeue();
            int cx = cur % w;
            int cy = cur / w;
            int off = cy * stride + cx * 4;
            px[off] = 0; px[off + 1] = 0; px[off + 2] = 0; px[off + 3] = 0;
            for (int k = 0; k < 4; k++) {
                int nx = cx + dxs[k];
                int ny = cy + dys[k];
                if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                    int nIdx = ny * w + nx;
                    if (!visited[nIdx]) {
                        int noff = ny * stride + nx * 4;
                        if (IsWhiteBg(px[noff], px[noff + 1], px[noff + 2])) {
                            visited[nIdx] = true;
                            q.Enqueue(nIdx);
                        }
                    }
                }
            }
        }

        // Anti-alias outer edge
        byte[] alphaPatch = new byte[w * h];
        bool[] hasPatch = new bool[w * h];
        int minX = w, minY = h, maxX = -1, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int off = y * stride + x * 4;
                if (px[off + 3] == 0) continue;
                int lum = (px[off] + px[off + 1] + px[off + 2]) / 3;
                if (lum > 195 && x > 0 && x < w - 1 && y > 0 && y < h - 1) {
                    bool adjT = px[off - 1] == 0 || px[off + 7] == 0 || px[off - stride + 3] == 0 || px[off + stride + 3] == 0;
                    if (adjT) {
                        int na = Math.Max(0, Math.Min(255, (int)((242 - lum) * 3.8)));
                        alphaPatch[y * w + x] = (byte)na;
                        hasPatch[y * w + x] = true;
                    }
                }
            }
        }
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int off = y * stride + x * 4;
                if (hasPatch[y * w + x]) px[off + 3] = alphaPatch[y * w + x];
                if (px[off + 3] > 12) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        Marshal.Copy(px, 0, bd.Scan0, px.Length);
        bmp.UnlockBits(bd);

        if (maxX < minX || maxY < minY) return bmp;
        Rectangle cropR = new Rectangle(minX, minY, maxX - minX + 1, maxY - minY + 1);
        Bitmap cropped = bmp.Clone(cropR, PixelFormat.Format32bppArgb);
        bmp.Dispose();
        return cropped;
    }

    public static string PackSheet(string srcPath, string dstPath) {
        using (Bitmap src = new Bitmap(srcPath)) {
            int w = src.Width;
            int h = src.Height;
            Bitmap argb = new Bitmap(w, h, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(argb)) g.DrawImage(src, 0, 0, w, h);

            BitmapData bd = argb.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            int stride = bd.Stride;
            byte[] px = new byte[stride * h];
            Marshal.Copy(bd.Scan0, px, 0, px.Length);
            argb.UnlockBits(bd);
            argb.Dispose();

            int[] rowCounts = new int[h];
            int[] colCounts = new int[w];
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int off = y * stride + x * 4;
                    if (px[off + 2] < 235 || px[off + 1] < 235 || px[off] < 235) {
                        rowCounts[y]++;
                        colCounts[x]++;
                    }
                }
            }

            List<Seg> rows = FindSegments(rowCounts, 6, 60);
            List<Seg> cols = FindSegments(colCounts, 6, 60);

            if (rows.Count != 3) {
                int y0 = 0, y1 = h - 1;
                while (y0 < h && rowCounts[y0] < 6) y0++;
                while (y1 > y0 && rowCounts[y1] < 6) y1--;
                double sy = (y1 - y0 + 1) / 3.0;
                rows = new List<Seg>();
                for (int r = 0; r < 3; r++) rows.Add(new Seg((int)(y0 + r * sy), (int)(y0 + (r + 1) * sy)));
            }
            if (cols.Count != 3) {
                int x0 = 0, x1 = w - 1;
                while (x0 < w && colCounts[x0] < 6) x0++;
                while (x1 > x0 && colCounts[x1] < 6) x1--;
                double sx = (x1 - x0 + 1) / 3.0;
                cols = new List<Seg>();
                for (int c = 0; c < 3; c++) cols.Add(new Seg((int)(x0 + c * sx), (int)(x0 + (c + 1) * sx)));
            }

            using (Bitmap outBmp = new Bitmap(768, 768, PixelFormat.Format32bppArgb)) {
                using (Graphics og = Graphics.FromImage(outBmp)) {
                    og.Clear(Color.Transparent);
                    og.InterpolationMode = InterpolationMode.HighQualityBicubic;
                    og.SmoothingMode = SmoothingMode.HighQuality;
                    og.PixelOffsetMode = PixelOffsetMode.HighQuality;
                    og.CompositingQuality = CompositingQuality.HighQuality;

                    for (int ri = 0; ri < 3; ri++) {
                        for (int ci = 0; ci < 3; ci++) {
                            int pad = 8;
                            int rx0 = Math.Max(0, cols[ci].Start - pad);
                            int ry0 = Math.Max(0, rows[ri].Start - pad);
                            int rx1 = Math.Min(w, cols[ci].End + pad);
                            int ry1 = Math.Min(h, rows[ri].End + pad);
                            Rectangle cellRect = new Rectangle(rx0, ry0, Math.Max(1, rx1 - rx0), Math.Max(1, ry1 - ry0));
                            using (Bitmap cellRaw = src.Clone(cellRect, PixelFormat.Format32bppArgb))
                            using (Bitmap med = CleanAndCropCell(cellRaw)) {
                                double scale = Math.Min(244.0 / med.Width, 244.0 / med.Height);
                                int nw = Math.Max(1, (int)Math.Round(med.Width * scale));
                                int nh = Math.Max(1, (int)Math.Round(med.Height * scale));
                                int ox = ci * 256 + (256 - nw) / 2;
                                int oy = ri * 256 + (256 - nh) / 2;
                                og.DrawImage(med, ox, oy, nw, nh);
                            }
                        }
                    }
                }
                outBmp.Save(dstPath, ImageFormat.Png);
            }
            return string.Format("rows={0} cols={1}", rows.Count, cols.Count);
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$outDir = "b:\DynastyRPG\assets\ui"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$pairs = @(
    @("b:\DynastyRPG\raw_art\sheet_trade.png.jpg",   "b:\DynastyRPG\assets\ui\sheet_trade.png"),
    @("b:\DynastyRPG\raw_art\sheet_council.png.jpg", "b:\DynastyRPG\assets\ui\sheet_council.png"),
    @("b:\DynastyRPG\raw_art\sheet_ui.png.jpg",      "b:\DynastyRPG\assets\ui\sheet_ui.png")
)

foreach ($p in $pairs) {
    $res = [UiSheetPacker]::PackSheet($p[0], $p[1])
    Write-Host "Packed $($p[1]) ($res)"
}
