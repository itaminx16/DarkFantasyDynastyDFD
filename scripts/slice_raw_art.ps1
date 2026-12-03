param(
  [string]$RawDir = "b:\DynastyRPG\raw_art",
  [string]$OutDir = "b:\DynastyRPG\assets"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class RawArtSlicer {
    public struct CellRect {
        public int X, Y, W, H;
        public CellRect(int x, int y, int w, int h) { X = x; Y = y; W = w; H = h; }
    }

    private struct Seg {
        public int Start, End;
        public Seg(int s, int e) { Start = s; End = e; }
    }

    public static bool DetectWhiteBg(byte[] px, int stride, int w, int h) {
        long sum = 0;
        int cnt = 0;
        int[] xs = new int[] { 0, 1, 2, 3, 4, w - 5, w - 4, w - 3, w - 2, w - 1 };
        int[] ys = new int[] { 0, 1, 2, 3, 4, h - 5, h - 4, h - 3, h - 2, h - 1 };
        foreach (int y in ys) {
            if (y < 0 || y >= h) continue;
            foreach (int x in xs) {
                if (x < 0 || x >= w) continue;
                int idx = y * stride + x * 4;
                sum += (px[idx] + px[idx + 1] + px[idx + 2]) / 3;
                cnt++;
            }
        }
        return cnt > 0 && (sum / cnt) > 190;
    }

    private static bool IsBgForProj(byte r, byte g, byte b, bool whiteBg) {
        if (whiteBg) {
            int mn = Math.Min(r, Math.Min(g, b));
            int mx = Math.Max(r, Math.Max(g, b));
            return mn >= 232 && (mx - mn) <= 24;
        } else {
            int mx = Math.Max(r, Math.Max(g, b));
            return mx <= 12;
        }
    }

    private static bool IsBgForFlood(byte r, byte g, byte b, bool whiteBg, int blackTol) {
        if (whiteBg) {
            int mn = Math.Min(r, Math.Min(g, b));
            int mx = Math.Max(r, Math.Max(g, b));
            return mn >= 224 && (mx - mn) <= 28;
        } else {
            int mx = Math.Max(r, Math.Max(g, b));
            return mx <= blackTol;
        }
    }

    private static List<Seg> MergeToCount(List<Seg> segs, int targetCount) {
        while (segs.Count > targetCount) {
            int bestIdx = 0;
            int bestScore = int.MaxValue;
            for (int i = 0; i < segs.Count - 1; i++) {
                int gap = segs[i + 1].Start - segs[i].End;
                int minSpan = Math.Min(segs[i].End - segs[i].Start, segs[i + 1].End - segs[i + 1].Start);
                int score = gap;
                if (minSpan < 25) score -= 50;
                if (score < bestScore) {
                    bestScore = score;
                    bestIdx = i;
                }
            }
            segs[bestIdx] = new Seg(segs[bestIdx].Start, segs[bestIdx + 1].End);
            segs.RemoveAt(bestIdx + 1);
        }
        return segs;
    }

    private static List<Seg> ExtractSegments(int[] counts, int len, int minActivePerLine, int targetCount) {
        List<Seg> segs = new List<Seg>();
        bool inSeg = false;
        int start = 0;
        for (int i = 0; i < len; i++) {
            bool active = counts[i] >= minActivePerLine;
            if (active && !inSeg) {
                inSeg = true;
                start = i;
            } else if (!active && inSeg) {
                inSeg = false;
                segs.Add(new Seg(start, i - 1));
            }
        }
        if (inSeg) segs.Add(new Seg(start, len - 1));

        // Filter tiny 1-2px noise specs if there are more segments than targetCount
        if (segs.Count > targetCount) {
            List<Seg> filtered = new List<Seg>();
            foreach (var s in segs) {
                if ((s.End - s.Start + 1) >= 6) filtered.Add(s);
            }
            if (filtered.Count >= targetCount) segs = filtered;
        }

        if (segs.Count > targetCount) {
            segs = MergeToCount(segs, targetCount);
        }
        return segs;
    }

    public static List<CellRect> FindCells(byte[] px, int stride, int w, int h, int expectedRows, int[] expectedColsPerRow, bool whiteBg, bool isUniformGridFallback) {
        int[] rowCounts = new int[h];
        for (int y = 0; y < h; y++) {
            int rowOff = y * stride;
            int cnt = 0;
            for (int x = 0; x < w; x++) {
                int i = rowOff + x * 4;
                if (!IsBgForProj(px[i + 2], px[i + 1], px[i], whiteBg)) cnt++;
            }
            rowCounts[y] = cnt;
        }

        int minRowPx = Math.Max(4, (int)(w * 0.005));
        List<Seg> rowSegs = ExtractSegments(rowCounts, h, minRowPx, expectedRows);

        if (rowSegs.Count != expectedRows) {
            rowSegs = new List<Seg>();
            for (int r = 0; r < expectedRows; r++) {
                int y0 = (int)Math.Round(r * (double)h / expectedRows);
                int y1 = (int)Math.Round((r + 1) * (double)h / expectedRows) - 1;
                rowSegs.Add(new Seg(y0, y1));
            }
        }

        List<CellRect> cells = new List<CellRect>();
        for (int r = 0; r < expectedRows; r++) {
            int y0 = rowSegs[r].Start;
            int y1 = rowSegs[r].End;
            int rowH = y1 - y0 + 1;
            int targetCols = expectedColsPerRow[r];

            int[] colCounts = new int[w];
            for (int x = 0; x < w; x++) {
                int cnt = 0;
                for (int y = y0; y <= y1; y++) {
                    int i = y * stride + x * 4;
                    if (!IsBgForProj(px[i + 2], px[i + 1], px[i], whiteBg)) cnt++;
                }
                colCounts[x] = cnt;
            }

            int minColPx = Math.Max(3, (int)(rowH * 0.02));
            List<Seg> colSegs = ExtractSegments(colCounts, w, minColPx, targetCols);

            if (colSegs.Count != targetCols || isUniformGridFallback) {
                if (colSegs.Count != targetCols) {
                    colSegs = new List<Seg>();
                    for (int c = 0; c < targetCols; c++) {
                        int x0 = (int)Math.Round(c * (double)w / targetCols);
                        int x1 = (int)Math.Round((c + 1) * (double)w / targetCols) - 1;
                        colSegs.Add(new Seg(x0, x1));
                    }
                }
            }

            for (int c = 0; c < targetCols; c++) {
                int x0 = colSegs[c].Start;
                int x1 = colSegs[c].End;
                // Check local vertical bands inside [x0..x1, y0..y1] so stray tips from an upper/lower row are dropped
                int cy0 = y0;
                int cy1 = y1;
                if (expectedRows > 1 && rowH > 40) {
                    int[] localRows = new int[rowH];
                    for (int y = y0; y <= y1; y++) {
                        int cnt = 0;
                        int rowOff = y * stride;
                        for (int x = x0; x <= x1; x++) {
                            int i = rowOff + x * 4;
                            if (!IsBgForProj(px[i + 2], px[i + 1], px[i], whiteBg)) cnt++;
                        }
                        localRows[y - y0] = cnt;
                    }
                    List<Seg> vBands = new List<Seg>();
                    bool inB = false;
                    int bStart = 0;
                    for (int ly = 0; ly < rowH; ly++) {
                        bool act = localRows[ly] >= 2;
                        if (act && !inB) { inB = true; bStart = ly; }
                        else if (!act && inB) { inB = false; vBands.Add(new Seg(bStart, ly - 1)); }
                    }
                    if (inB) vBands.Add(new Seg(bStart, rowH - 1));
                    if (vBands.Count > 1) {
                        // Pick the tallest vertical band (or merge bands close to it within 6px)
                        int bestIdx = 0;
                        int bestH = -1;
                        for (int bi = 0; bi < vBands.Count; bi++) {
                            int bh = vBands[bi].End - vBands[bi].Start;
                            if (bh > bestH) { bestH = bh; bestIdx = bi; }
                        }
                        int keepTop = vBands[bestIdx].Start;
                        int keepBot = vBands[bestIdx].End;
                        for (int bi = bestIdx - 1; bi >= 0; bi--) {
                            if (keepTop - vBands[bi].End <= 6) keepTop = vBands[bi].Start;
                            else break;
                        }
                        for (int bi = bestIdx + 1; bi < vBands.Count; bi++) {
                            if (vBands[bi].Start - keepBot <= 6) keepBot = vBands[bi].End;
                            else break;
                        }
                        cy0 = y0 + keepTop;
                        cy1 = y0 + keepBot;
                    }
                }

                // Compute tight bounding box inside [x0..x1, cy0..cy1]
                int minX = x1, maxX = x0, minY = cy1, maxY = cy0;
                bool any = false;
                for (int y = cy0; y <= cy1; y++) {
                    int rowOff = y * stride;
                    for (int x = x0; x <= x1; x++) {
                        int i = rowOff + x * 4;
                        if (!IsBgForProj(px[i + 2], px[i + 1], px[i], whiteBg)) {
                            any = true;
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }
                if (!any) {
                    cells.Add(new CellRect(x0, cy0, Math.Max(1, x1 - x0 + 1), Math.Max(1, cy1 - cy0 + 1)));
                } else {
                    int pad = 3;
                    int bx0 = Math.Max(x0, minX - pad);
                    int by0 = Math.Max(cy0, minY - pad);
                    int bx1 = Math.Min(x1, maxX + pad);
                    int by1 = Math.Min(cy1, maxY + pad);
                    cells.Add(new CellRect(bx0, by0, bx1 - bx0 + 1, by1 - by0 + 1));
                }
            }
        }
        return cells;
    }

    private static void SaveResized(Bitmap src, int outW, int outH, string outPath) {
        string dir = Path.GetDirectoryName(outPath);
        if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
        using (Bitmap dst = new Bitmap(outW, outH, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(dst)) {
                g.Clear(Color.Transparent);
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.CompositingQuality = CompositingQuality.HighQuality;
                g.DrawImage(src, 0, 0, outW, outH);
            }
            dst.Save(outPath, ImageFormat.Png);
        }
    }

    private static void SaveContainedTransparent(Bitmap cellBmp, int outSize, double fillRatio, string outPath) {
        string dir = Path.GetDirectoryName(outPath);
        if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
        int cw = cellBmp.Width;
        int ch = cellBmp.Height;
        using (Bitmap dst = new Bitmap(outSize, outSize, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(dst)) {
                g.Clear(Color.Transparent);
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.CompositingQuality = CompositingQuality.HighQuality;

                double maxDim = Math.Max(cw, ch);
                double scale = (outSize * fillRatio) / maxDim;
                float dw = (float)(cw * scale);
                float dh = (float)(ch * scale);
                float dx = (float)((outSize - dw) * 0.5);
                float dy = (float)((outSize - dh) * 0.5);
                g.DrawImage(cellBmp, dx, dy, dw, dh);
            }
            dst.Save(outPath, ImageFormat.Png);
        }
    }

    public static void ExportTransparentCell(byte[] px, int stride, int imgW, int imgH, CellRect cell, bool whiteBg, int blackTol, int outSize, string outPath) {
        // Add 2px bg border around cell so BFS flood-fill goes completely around object
        int pw = cell.W + 4;
        int ph = cell.H + 4;
        byte[] buf = new byte[pw * ph * 4];
        bool[] bgMask = new bool[pw * ph];

        byte bgFill = (byte)(whiteBg ? 255 : 0);
        for (int i = 0; i < pw * ph; i++) {
            buf[i * 4 + 0] = bgFill;
            buf[i * 4 + 1] = bgFill;
            buf[i * 4 + 2] = bgFill;
            buf[i * 4 + 3] = 255;
        }

        for (int y = 0; y < cell.H; y++) {
            int sy = cell.Y + y;
            if (sy < 0 || sy >= imgH) continue;
            for (int x = 0; x < cell.W; x++) {
                int sx = cell.X + x;
                if (sx < 0 || sx >= imgW) continue;
                int si = sy * stride + sx * 4;
                int di = ((y + 2) * pw + (x + 2)) * 4;
                buf[di + 0] = px[si + 0];
                buf[di + 1] = px[si + 1];
                buf[di + 2] = px[si + 2];
                buf[di + 3] = 255;
            }
        }

        Queue<int> q = new Queue<int>();
        bgMask[0] = true;
        q.Enqueue(0);

        int[] dx4 = new int[] { 1, -1, 0, 0 };
        int[] dy4 = new int[] { 0, 0, 1, -1 };

        while (q.Count > 0) {
            int cur = q.Dequeue();
            int cx = cur % pw;
            int cy = cur / pw;
            for (int d = 0; d < 4; d++) {
                int nx = cx + dx4[d];
                int ny = cy + dy4[d];
                if (nx < 0 || nx >= pw || ny < 0 || ny >= ph) continue;
                int ni = ny * pw + nx;
                if (bgMask[ni]) continue;
                int bi = ni * 4;
                if (IsBgForFlood(buf[bi + 2], buf[bi + 1], buf[bi + 0], whiteBg, blackTol)) {
                    bgMask[ni] = true;
                    q.Enqueue(ni);
                }
            }
        }

        // Apply transparency and 1px edge feathering ONLY to pixels adjacent to flood-filled bg
        int minX = pw, maxX = -1, minY = ph, maxY = -1;
        for (int y = 0; y < ph; y++) {
            for (int x = 0; x < pw; x++) {
                int ni = y * pw + x;
                int bi = ni * 4;
                if (bgMask[ni]) {
                    buf[bi + 3] = 0;
                    buf[bi + 0] = 0;
                    buf[bi + 1] = 0;
                    buf[bi + 2] = 0;
                    continue;
                }

                // Check 4-neighbor or 8-neighbor bg contact for soft edge anti-aliasing
                bool nearBg = false;
                for (int dy = -1; dy <= 1 && !nearBg; dy++) {
                    for (int dx = -1; dx <= 1; dx++) {
                        int nx = x + dx, ny = y + dy;
                        if (nx >= 0 && nx < pw && ny >= 0 && ny < ph && bgMask[ny * pw + nx]) {
                            nearBg = true;
                            break;
                        }
                    }
                }

                if (nearBg) {
                    byte r = buf[bi + 2], g = buf[bi + 1], b = buf[bi + 0];
                    if (whiteBg) {
                        int mn = Math.Min(r, Math.Min(g, b));
                        int mx = Math.Max(r, Math.Max(g, b));
                        if ((mx - mn) <= 32 && mn >= 180) {
                            double a = Math.Max(0.0, Math.Min(1.0, (236.0 - mn) / 56.0));
                            buf[bi + 3] = (byte)Math.Round(a * 255.0);
                            // De-fringe white bleed from near-edge pixels
                            if (a > 0.05 && a < 0.95) {
                                int bgEst = (int)Math.Round((1.0 - a) * 255.0);
                                buf[bi + 2] = (byte)Math.Max(0, Math.Min(255, (int)((r - bgEst) / a)));
                                buf[bi + 1] = (byte)Math.Max(0, Math.Min(255, (int)((g - bgEst) / a)));
                                buf[bi + 0] = (byte)Math.Max(0, Math.Min(255, (int)((b - bgEst) / a)));
                            }
                        }
                    } else {
                        int mx = Math.Max(r, Math.Max(g, b));
                        int fMax = Math.Max(blackTol + 6, Math.Min(18, blackTol * 3));
                        if (mx <= fMax) {
                            double a = Math.Max(0.0, Math.Min(1.0, (double)(mx - blackTol) / Math.Max(1.0, (double)(fMax - blackTol))));
                            buf[bi + 3] = (byte)Math.Round(a * 255.0);
                        }
                    }
                }

                if (buf[bi + 3] > 8) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxX < minX || maxY < minY) {
            minX = 2; maxX = pw - 3; minY = 2; maxY = ph - 3;
        }
        int trimW = maxX - minX + 1;
        int trimH = maxY - minY + 1;

        using (Bitmap trimmed = new Bitmap(trimW, trimH, PixelFormat.Format32bppArgb)) {
            BitmapData td = trimmed.LockBits(new Rectangle(0, 0, trimW, trimH), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            try {
                for (int y = 0; y < trimH; y++) {
                    IntPtr rowPtr = IntPtr.Add(td.Scan0, y * td.Stride);
                    int srcOff = ((minY + y) * pw + minX) * 4;
                    Marshal.Copy(buf, srcOff, rowPtr, trimW * 4);
                }
            } finally {
                trimmed.UnlockBits(td);
            }
            SaveContainedTransparent(trimmed, outSize, 0.90, outPath);
        }
    }

    public static void ExportPortraitCell(Bitmap fullBmp, CellRect cell, int outSize, string outPath) {
        // Keep dark painterly CK3 background intact, make clean square frame centered on top/middle
        int side = Math.Max(cell.W, cell.H);
        // Slightly prefer keeping top of head intact while cropping square if portrait is taller/wider
        int cx = cell.X + cell.W / 2;
        int sx = cx - side / 2;
        int sy = cell.Y;
        if (cell.H < side) {
            sy = cell.Y - (side - cell.H) / 2;
        }

        string dir = Path.GetDirectoryName(outPath);
        if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
        using (Bitmap dst = new Bitmap(outSize, outSize, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(dst)) {
                g.Clear(Color.FromArgb(255, 8, 7, 10));
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.CompositingQuality = CompositingQuality.HighQuality;
                Rectangle srcRect = new Rectangle(
                    Math.Max(0, cell.X),
                    Math.Max(0, cell.Y),
                    Math.Min(fullBmp.Width - Math.Max(0, cell.X), cell.W),
                    Math.Min(fullBmp.Height - Math.Max(0, cell.Y), cell.H)
                );
                // Cover-fit into outSize x outSize biased toward top-center so heads/crowns never clip
                double scale = Math.Max((double)outSize / srcRect.Width, (double)outSize / srcRect.Height);
                float dw = (float)(srcRect.Width * scale);
                float dh = (float)(srcRect.Height * scale);
                float dx = (float)((outSize - dw) * 0.5);
                float dy = (float)((outSize - dh) * 0.15);
                g.DrawImage(fullBmp, new RectangleF(dx, dy, dw, dh), srcRect, GraphicsUnit.Pixel);
            }
            dst.Save(outPath, ImageFormat.Png);
        }
    }

    public static void ExportOpaqueCell(Bitmap fullBmp, CellRect cell, int insetPx, int outW, int outH, string outPath) {
        int x = Math.Max(0, cell.X + insetPx);
        int y = Math.Max(0, cell.Y + insetPx);
        int w = Math.Max(4, Math.Min(fullBmp.Width - x, cell.W - insetPx * 2));
        int h = Math.Max(4, Math.Min(fullBmp.Height - y, cell.H - insetPx * 2));
        string dir = Path.GetDirectoryName(outPath);
        if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
        using (Bitmap dst = new Bitmap(outW, outH, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(dst)) {
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.CompositingQuality = CompositingQuality.HighQuality;
                g.DrawImage(fullBmp, new Rectangle(0, 0, outW, outH), new Rectangle(x, y, w, h), GraphicsUnit.Pixel);
            }
            dst.Save(outPath, ImageFormat.Png);
        }
    }

    public static void ProcessSheet(string srcPath, int rows, int[] colsPerRow, string mode, int outW, int outH, int insetPx, bool uniformFallback, int blackTol, string[] outPaths) {
        using (Bitmap src = new Bitmap(srcPath)) {
            using (Bitmap argb = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb)) {
                using (Graphics g = Graphics.FromImage(argb)) {
                    g.DrawImage(src, 0, 0, src.Width, src.Height);
                }
                int w = argb.Width;
                int h = argb.Height;
                BitmapData bd = argb.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                byte[] px = new byte[bd.Stride * h];
                Marshal.Copy(bd.Scan0, px, 0, px.Length);
                int stride = bd.Stride;
                argb.UnlockBits(bd);

                bool whiteBg = DetectWhiteBg(px, stride, w, h);
                List<CellRect> cells;
                if (uniformFallback && mode == "opaque" && insetPx >= 10) {
                    // Explicit uniform 2x2 grid for seamless biomes & event banners with crisp margins
                    cells = new List<CellRect>();
                    for (int r = 0; r < rows; r++) {
                        int y0 = (int)Math.Round(r * (double)h / rows);
                        int y1 = (int)Math.Round((r + 1) * (double)h / rows);
                        int cols = colsPerRow[r];
                        for (int c = 0; c < cols; c++) {
                            int x0 = (int)Math.Round(c * (double)w / cols);
                            int x1 = (int)Math.Round((c + 1) * (double)w / cols);
                            cells.Add(new CellRect(x0, y0, x1 - x0, y1 - y0));
                        }
                    }
                } else {
                    cells = FindCells(px, stride, w, h, rows, colsPerRow, whiteBg, uniformFallback);
                }

                if (cells.Count != outPaths.Length) {
                    throw new Exception("Cell count mismatch in " + Path.GetFileName(srcPath) + ": got " + cells.Count + ", expected " + outPaths.Length);
                }

                for (int i = 0; i < cells.Count; i++) {
                    string outPath = outPaths[i];
                    if (string.IsNullOrEmpty(outPath)) continue;
                    if (mode == "transparent") {
                        ExportTransparentCell(px, stride, w, h, cells[i], whiteBg, blackTol, outW, outPath);
                    } else if (mode == "portrait") {
                        ExportPortraitCell(argb, cells[i], outW, outPath);
                    } else {
                        ExportOpaqueCell(argb, cells[i], insetPx, outW, outH, outPath);
                    }
                }
            }
        }
    }

    public static void ProcessSingleBiggestComponent(string srcPath, int rx, int ry, int rw, int rh, int blackTol, int outSize, string outPath) {
        using (Bitmap src = new Bitmap(srcPath)) {
            using (Bitmap argb = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb)) {
                using (Graphics g = Graphics.FromImage(argb)) {
                    g.DrawImage(src, 0, 0, src.Width, src.Height);
                }
                int imgW = argb.Width, imgH = argb.Height;
                BitmapData bd = argb.LockBits(new Rectangle(0, 0, imgW, imgH), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                byte[] px = new byte[bd.Stride * imgH];
                Marshal.Copy(bd.Scan0, px, 0, px.Length);
                int stride = bd.Stride;
                argb.UnlockBits(bd);

                bool whiteBg = DetectWhiteBg(px, stride, imgW, imgH);
                int pw = rw + 4, ph = rh + 4;
                byte[] buf = new byte[pw * ph * 4];
                bool[] bgMask = new bool[pw * ph];
                byte bgFill = (byte)(whiteBg ? 255 : 0);
                for (int i = 0; i < pw * ph; i++) {
                    buf[i * 4 + 0] = bgFill; buf[i * 4 + 1] = bgFill; buf[i * 4 + 2] = bgFill; buf[i * 4 + 3] = 255;
                }
                for (int y = 0; y < rh; y++) {
                    int sy = ry + y;
                    if (sy < 0 || sy >= imgH) continue;
                    for (int x = 0; x < rw; x++) {
                        int sx = rx + x;
                        if (sx < 0 || sx >= imgW) continue;
                        int si = sy * stride + sx * 4;
                        int di = ((y + 2) * pw + (x + 2)) * 4;
                        buf[di + 0] = px[si + 0]; buf[di + 1] = px[si + 1]; buf[di + 2] = px[si + 2]; buf[di + 3] = 255;
                    }
                }
                Queue<int> q = new Queue<int>();
                bgMask[0] = true; q.Enqueue(0);
                int[] dx4 = new int[] { 1, -1, 0, 0 };
                int[] dy4 = new int[] { 0, 0, 1, -1 };
                while (q.Count > 0) {
                    int cur = q.Dequeue();
                    int cx = cur % pw, cy = cur / pw;
                    for (int d = 0; d < 4; d++) {
                        int nx = cx + dx4[d], ny = cy + dy4[d];
                        if (nx < 0 || nx >= pw || ny < 0 || ny >= ph) continue;
                        int ni = ny * pw + nx;
                        if (bgMask[ni]) continue;
                        int bi = ni * 4;
                        if (IsBgForFlood(buf[bi + 2], buf[bi + 1], buf[bi + 0], whiteBg, blackTol)) {
                            bgMask[ni] = true; q.Enqueue(ni);
                        }
                    }
                }

                // Connected components on foreground (!bgMask) pixels to keep ONLY the main character
                int[] comp = new int[pw * ph];
                int curComp = 0, bestComp = 0, bestCount = 0;
                for (int i = 0; i < pw * ph; i++) {
                    if (bgMask[i] || comp[i] != 0) continue;
                    curComp++;
                    int cnt = 0;
                    comp[i] = curComp;
                    q.Enqueue(i);
                    while (q.Count > 0) {
                        int cur = q.Dequeue();
                        cnt++;
                        int cx = cur % pw, cy = cur / pw;
                        for (int dy = -1; dy <= 1; dy++) {
                            for (int dx = -1; dx <= 1; dx++) {
                                if (dx == 0 && dy == 0) continue;
                                int nx = cx + dx, ny = cy + dy;
                                if (nx < 0 || nx >= pw || ny < 0 || ny >= ph) continue;
                                int ni = ny * pw + nx;
                                if (!bgMask[ni] && comp[ni] == 0) {
                                    comp[ni] = curComp;
                                    q.Enqueue(ni);
                                }
                            }
                        }
                    }
                    if (cnt > bestCount) { bestCount = cnt; bestComp = curComp; }
                }

                for (int i = 0; i < pw * ph; i++) {
                    if (!bgMask[i] && comp[i] != bestComp) bgMask[i] = true;
                }

                int minX = pw, maxX = -1, minY = ph, maxY = -1;
                for (int y = 0; y < ph; y++) {
                    for (int x = 0; x < pw; x++) {
                        int ni = y * pw + x, bi = ni * 4;
                        if (bgMask[ni]) {
                            buf[bi + 0] = 0; buf[bi + 1] = 0; buf[bi + 2] = 0; buf[bi + 3] = 0;
                            continue;
                        }
                        bool nearBg = false;
                        for (int dy = -1; dy <= 1 && !nearBg; dy++) {
                            for (int dx = -1; dx <= 1; dx++) {
                                int nx = x + dx, ny = y + dy;
                                if (nx >= 0 && nx < pw && ny >= 0 && ny < ph && bgMask[ny * pw + nx]) { nearBg = true; break; }
                            }
                        }
                        if (nearBg && whiteBg) {
                            byte r = buf[bi + 2], g2 = buf[bi + 1], b = buf[bi + 0];
                            int mn = Math.Min(r, Math.Min(g2, b)), mx = Math.Max(r, Math.Max(g2, b));
                            if ((mx - mn) <= 32 && mn >= 180) {
                                double a = Math.Max(0.0, Math.Min(1.0, (236.0 - mn) / 56.0));
                                buf[bi + 3] = (byte)Math.Round(a * 255.0);
                            }
                        }
                        if (buf[bi + 3] > 8) {
                            if (x < minX) minX = x; if (x > maxX) maxX = x;
                            if (y < minY) minY = y; if (y > maxY) maxY = y;
                        }
                    }
                }
                if (maxX < minX || maxY < minY) { minX = 2; maxX = pw - 3; minY = 2; maxY = ph - 3; }
                int trimW = maxX - minX + 1, trimH = maxY - minY + 1;
                using (Bitmap trimmed = new Bitmap(trimW, trimH, PixelFormat.Format32bppArgb)) {
                    BitmapData td = trimmed.LockBits(new Rectangle(0, 0, trimW, trimH), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                    try {
                        for (int y = 0; y < trimH; y++) {
                            Marshal.Copy(buf, ((minY + y) * pw + minX) * 4, IntPtr.Add(td.Scan0, y * td.Stride), trimW * 4);
                        }
                    } finally { trimmed.UnlockBits(td); }
                    SaveContainedTransparent(trimmed, outSize, 0.90, outPath);
                }
            }
        }
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

function Slice-Sheet {
  param(
    [string]$File,
    [int]$Rows,
    [int[]]$ColsPerRow,
    [string]$Mode,
    [int]$OutW,
    [int]$OutH,
    [int]$Inset = 0,
    [bool]$Uniform = $false,
    [int]$BlackTol = 7,
    [string[]]$Targets
  )
  $srcPath = Join-Path $RawDir $File
  if (!(Test-Path $srcPath)) {
    throw "Missing raw art file: $srcPath"
  }
  $absTargets = $Targets | ForEach-Object {
    if ([string]::IsNullOrEmpty($_)) { "" } else { Join-Path $OutDir $_ }
  }
  Write-Host ("Slicing {0} ({1}x[{2}], mode={3})..." -f $File, $Rows, ($ColsPerRow -join ','), $Mode)
  [RawArtSlicer]::ProcessSheet($srcPath, $Rows, $ColsPerRow, $Mode, $OutW, $OutH, $Inset, $Uniform, $BlackTol, [string[]]$absTargets)
}

# 1. Units (8 sheets 3x3 = 72 variants -> assets/units/)
Slice-Sheet -File "01_vampires.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "units\vamp_01.png", "units\vamp_02.png", "units\vamp_03.png",
  "units\vamp_04.png", "units\vamp_05.png", "units\vamp_06.png",
  "units\vamp_07.png", "units\vamp_08.png", "units\vamp_09.png"
)
Slice-Sheet -File "02_werewolves.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -BlackTol 2 -Targets @(
  "units\wolf_01.png", "units\wolf_02.png", "units\wolf_03.png",
  "units\wolf_04.png", "units\wolf_05.png", "units\wolf_06.png",
  "units\wolf_07.png", "units\wolf_08.png", "units\wolf_09.png"
)
Slice-Sheet -File "03_undead_dark.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "units\necro_01.png", "units\necro_02.png", "units\witch_01.png",
  "units\witch_02.png", "units\skel_01.png", "units\skel_02.png",
  "units\zombie_01.png", "units\zombie_02.png", "units\thrall_01.png"
)
Slice-Sheet -File "04_dwarves_elves.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "units\dwarf_01.png", "units\dwarf_02.png", "units\dwarf_03.png",
  "units\dwarf_04.png", "units\dwarf_05.png", "units\elf_01.png",
  "units\elf_02.png", "units\elf_03.png", "units\elf_04.png"
)
Slice-Sheet -File "05_orcs_goblins.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "units\orc_01.png", "units\orc_02.png", "units\orc_03.png",
  "units\orc_04.png", "units\orc_05.png", "units\orc_06.png",
  "units\goblin_01.png", "units\goblin_02.png", "units\goblin_03.png"
)
Slice-Sheet -File "06_special_heroes.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "units\dhampir_01.png", "units\dhampir_02.png", "units\inquisitor_01.png",
  "units\ck_01.png", "units\leshy_01.png", "units\leshy_02.png",
  "units\plague_01.png", "units\ulf_01.png", "units\ulf_02.png"
)
Slice-Sheet -File "07_human_warriors.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "units\knight_01.png", "units\knight_02.png", "units\militia_01.png",
  "units\archer_01.png", "units\crossbow_01.png", "units\gladiator_01.png",
  "units\bandit_01.png", "units\bandit_02.png", "units\huskarl_01.png"
)
Slice-Sheet -File "08_beasts_monsters.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "units\beast_wolf_01.png", "units\beast_wolf_02.png", "units\beast_hound_01.png",
  "units\beast_ghoul_01.png", "units\beast_ghoul_02.png", "units\beast_bog_01.png",
  "units\beast_troll_01.png", "units\beast_troll_02.png", "units\beast_wraith_01.png"
)

# 2. Non-human faction cities (2x2)
Slice-Sheet -File "09_faction_cities.png.jpg" -Rows 2 -ColsPerRow @(2,2) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "loc_dwarf_citadel.png", "loc_elven_sanctuary.png",
  "loc_orc_stronghold.png", "loc_cursed_haven.png"
)

# 3. Items (10: 4x4, 11: 3x3)
Slice-Sheet -File "10_items_armor_gear.png.jpg" -Rows 4 -ColsPerRow @(4,4,4,4) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "item_battle_standard.png", "item_padded_cap.png", "item_kettle_helm.png", "item_great_helm.png",
  "item_gambeson.png", "item_leather_lamellar.png", "item_chainmail.png", "item_half_plate.png",
  "item_lucky_charm.png", "item_war_horn.png", "item_iron_medallion.png", "item_banner_talisman.png",
  "item_throwing_net.png", "item_bandage.png", "item_fire_pot.png", "item_smoke_bomb.png"
)
Slice-Sheet -File "11_items_potions_trophies.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "item_witch_elixir.png", "item_cursed_poison_vial.png", "item_alchemical_stim.png",
  "item_plague_vial.png", "item_trophy_wolf_pelt.png", "item_trophy_cursed_bone.png",
  "item_trophy_orc_tusk.png", "item_trophy_vampire_ichor.png", "item_trophy_dwarven_ingot.png"
)

# 4. Skills (12: 4x4, 13: 4x4, 14: 3x3, opaque framed tiles)
Slice-Sheet -File "12_skills_tactical_1.png.jpg" -Rows 4 -ColsPerRow @(4,4,4,4) -Mode "opaque" -OutW 128 -OutH 128 -Inset 4 -Targets @(
  "skill_attack.png", "skill_spearwall.png", "skill_round_swing.png", "skill_puncture_stab.png",
  "skill_crush_stun.png", "skill_heavy_strike.png", "skill_reload.png", "skill_shield_bash.png",
  "skill_rally_banner.png", "skill_footwork.png", "skill_recover.png", "skill_rotation_swap.png",
  "skill_war_cry.png", "skill_wolf_frenzy_charge.png", "skill_aimed_shot.png", "skill_shieldwall.png"
)
Slice-Sheet -File "13_skills_dark_2.png.jpg" -Rows 4 -ColsPerRow @(4,4,4,4) -Mode "opaque" -OutW 128 -OutH 128 -Inset 4 -Targets @(
  "skill_raise_corpse.png", "skill_dark_transfusion.png", "skill_soul_drain.png", "skill_vampire_bite.png",
  "skill_bat_swarm.png", "skill_hypnotic_gaze.png", "skill_beast_fury.png", "skill_claw_swipe.png",
  "skill_throat_bite.png", "skill_predator_leap.png", "skill_witch_charm.png", "skill_curse_fragility.png",
  "skill_create_mire.png", "skill_consecrated_strike.png", "skill_iron_chain.png", "skill_silver_bolt_snap.png"
)
Slice-Sheet -File "14_skills_classes_3.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "opaque" -OutW 128 -OutH 128 -Inset 4 -Targets @(
  "skill_hellfire_cleave.png", "skill_dread_aura.png", "skill_root_snare.png",
  "skill_bark_shield.png", "skill_thorn_volley.png", "skill_rage_injection.png",
  "skill_plague_bomb.png", "skill_field_surgery.png", "skill_vampire_bite_alt.png"
)

# 5. Perks (15..21)
Slice-Sheet -File "15_perks_general_1.png.jpg" -Rows 4 -ColsPerRow @(4,4,4,4) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "perk_skull.png", "perk_fast_hands.png", "perk_pathfinder.png", "perk_nine_lives.png",
  "perk_fortified_mind.png", "perk_resilient_body.png", "perk_gifted.png", "perk_shield_expert.png",
  "perk_brawny.png", "perk_recover.png", "perk_anticipation.png", "perk_sharpshooter.png",
  "perk_backstabber.png", "perk_steel_brow.png", "perk_rotation.png", "perk_underdog.png"
)
Slice-Sheet -File "16_perks_general_2.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "perk_weapon_mastery.png", "perk_lone_wolf.png", "perk_footwork.png",
  "perk_nimble.png", "perk_battle_forged.png", "perk_fearsome.png",
  "perk_killing_frenzy.png", "perk_dynasty_leader.png", "perk_indomitable.png"
)
Slice-Sheet -File "17_perks_necro_vamp.png.jpg" -Rows 4 -ColsPerRow @(4,4,4,4) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "perk_necro_flesh_craft.png", "perk_necro_bone_armor.png", "perk_necro_dark_horde.png", "perk_necro_grave_chill.png",
  "perk_necro_soul_harvest.png", "perk_necro_corpse_explosion.png", "perk_necro_phylactery.png", "perk_vamp_blood_lord.png",
  "perk_vamp_crimson_thirst.png", "perk_vamp_night_wings.png", "perk_vamp_predator_reflex.png", "perk_vamp_mesmerize.png",
  "perk_vamp_noble_blood.png", "perk_vamp_daywalker.png", "perk_extra_grimoire.png", "perk_extra_bone_sickles.png"
)
Slice-Sheet -File "18_perks_wolf_witch.png.jpg" -Rows 4 -ColsPerRow @(4,4,4,4) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "perk_wolf_thick_hide.png", "perk_wolf_feral_agility.png", "perk_wolf_blood_frenzy.png", "perk_wolf_savage_leap.png",
  "perk_wolf_rending_claws.png", "perk_wolf_moon_vitality.png", "perk_wolf_pack_alpha.png", "perk_witch_hex_master.png",
  "perk_witch_mire_veil.png", "perk_witch_bog_heart.png", "perk_witch_cursed_fetish.png", "perk_witch_puppet_master.png",
  "perk_witch_rot_touch.png", "perk_witch_blood_brew.png", "perk_extra_raven_talisman.png", "perk_extra_serpent.png"
)
# Notice: file 21 contains Dhampir + first 2 Cursed Knight perks!
Slice-Sheet -File "21_perks_ulfhednar.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "perk_dhampir_silver_oath.png", "perk_dhampir_quick_bolt.png", "perk_dhampir_witch_hunter.png",
  "perk_dhampir_inquisitor_eye.png", "perk_dhampir_iron_grip.png", "perk_dhampir_stake_finisher.png",
  "perk_dhampir_cold_blood.png", "perk_ck_living_plate.png", "perk_ck_heavy_stride.png"
)
# Notice: file 19 contains remaining Cursed Knight perks + Order/Unbreakable!
Slice-Sheet -File "19_perks_dhampir_ck.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "perk_ck_terror_presence.png", "perk_ck_blood_iron.png", "perk_ck_undying_wrath.png",
  "perk_ck_dark_bastion.png", "perk_ck_hellfire_blade.png", "perk_extra_purity_seal.png",
  "perk_ulf_unbreakable.png", "perk_extra_holy_chalice.png", "perk_extra_sun_amulet.png"
)
# File 20 is 6x3 (18 medallions)
Slice-Sheet -File "20_perks_leshy_pd.png.jpg" -Rows 3 -ColsPerRow @(6,6,6) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "perk_leshy_ironbark.png", "perk_leshy_moss_skin.png", "perk_leshy_deep_roots.png", "perk_leshy_thorn_bark.png", "perk_extra_bronze_thorns.png", "perk_extra_crescent.png",
  "perk_leshy_forest_ghost.png", "perk_leshy_strangler.png", "perk_leshy_nature_mend.png", "perk_pd_pure_serum.png", "perk_pd_alchemical_belt.png", "perk_pd_master_surgeon.png",
  "perk_pd_masked_resilience.png", "perk_pd_virulent_cloud.png", "perk_pd_potent_toxin.png", "perk_pd_adrenaline_rush.png", "perk_extra_mortar.png", "perk_extra_censer.png"
)
# Thematic copies for remaining 6 Ulfhednar perks
Copy-Item -Force (Join-Path $OutDir "perk_wolf_thick_hide.png")    (Join-Path $OutDir "perk_ulf_wolf_skin.png")
Copy-Item -Force (Join-Path $OutDir "perk_wolf_savage_leap.png")   (Join-Path $OutDir "perk_ulf_wild_rush.png")
Copy-Item -Force (Join-Path $OutDir "perk_killing_frenzy.png")     (Join-Path $OutDir "perk_ulf_blood_rage.png")
Copy-Item -Force (Join-Path $OutDir "perk_ck_undying_wrath.png")   (Join-Path $OutDir "perk_ulf_pain_fuel.png")
Copy-Item -Force (Join-Path $OutDir "perk_lone_wolf.png")          (Join-Path $OutDir "perk_ulf_howl_north.png")
Copy-Item -Force (Join-Path $OutDir "perk_wolf_moon_vitality.png") (Join-Path $OutDir "perk_ulf_beast_heart.png")

# 6. Portraits (22..25 + duplicates 1, 31..36 -> assets/portraits/, 256x256, mode=portrait)
Slice-Sheet -File "22_portraits_lords_male.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\m_base_01.png", "portraits\m_base_02.png", "portraits\elder_m_king_north.png",
  "portraits\m_base_04.png", "portraits\m_base_05.png", "portraits\m_s_01.png",
  "portraits\m_base_07.png", "portraits\m_base_08.png", "portraits\m_base_09.png"
)
Slice-Sheet -File "22_portraits1_lords_male.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\m_base_10.png", "portraits\m_base_11.png", "portraits\m_base_12.png",
  "portraits\m_base_13.png", "portraits\m_base_14.png", "portraits\m_base_15.png",
  "portraits\m_base_16.png", "portraits\m_base_17.png", "portraits\m_base_18.png"
)
Slice-Sheet -File "23_portraits_ladies_spouses.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\f_base_01.png", "portraits\f_base_02.png", "portraits\f_base_03.png",
  "portraits\elder_f_queen.png", "portraits\f_base_05.png", "portraits\f_s_01.png",
  "portraits\f_base_07.png", "portraits\f_base_08.png", "portraits\f_base_09.png"
)
Slice-Sheet -File "23_portraits1_ladies_spouses.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "", "", "",
  "", "", "portraits\f_s_02.png",
  "", "", "portraits\f_base_10.png"
)
Slice-Sheet -File "24_portraits_origins_dark.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\orig_cursed_knight.png", "portraits\orig_vampire.png", "portraits\orig_necromancer.png",
  "portraits\orig_werewolf.png", "portraits\orig_witch_elder.png", "portraits\orig_dhampir.png",
  "portraits\orig_leshy.png", "portraits\orig_plague_doctor.png", "portraits\orig_ulfhednar.png"
)
Slice-Sheet -File "24_portraits1_origins_dark.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\orig_cursed_knight_2.png", "portraits\orig_vampire_2.png", "portraits\orig_necromancer_lich.png",
  "portraits\orig_werewolf_beast.png", "portraits\orig_witch_young.png", "portraits\orig_dhampir_2.png",
  "portraits\orig_leshy_2.png", "portraits\orig_plague_doctor_2.png", "portraits\orig_ulfhednar_2.png"
)
Slice-Sheet -File "25_portraits_council_heirs.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\c_maester.png", "portraits\c_steward.png", "portraits\c_spymaster.png",
  "portraits\c_chancellor.png", "portraits\c_marshal.png", "portraits\c_monk.png",
  "portraits\teen_m_01.png", "portraits\teen_f_01.png", "portraits\teen_m_02.png"
)
Slice-Sheet -File "25_portraits1_council_heirs.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\c_maester_2.png", "portraits\c_steward_2.png", "portraits\c_spymaster_2.png",
  "portraits\c_chancellor_2.png", "portraits\c_marshal_2.png", "portraits\c_monk_2.png",
  "portraits\teen_m_03.png", "portraits\teen_f_02.png", "portraits\teen_m_04.png"
)
Slice-Sheet -File "31_portraits_lords_personalities_north.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\m_n_cruel.png", "portraits\m_n_just.png", "portraits\m_n_greedy.png",
  "portraits\m_n_zealous.png", "portraits\m_n_paranoid.png", "portraits\m_n_giant.png",
  "portraits\m_n_scholar.png", "portraits\m_n_sickly.png", "portraits\m_n_charismatic.png"
)
Slice-Sheet -File "32_portraits_lords_personalities_south.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\m_s_emperor.png", "portraits\m_s_viper.png", "portraits\m_s_merchant.png",
  "portraits\m_s_general.png", "portraits\m_s_arrogant.png", "portraits\m_s_stoic.png",
  "portraits\m_s_hedonist.png", "portraits\m_s_chivalrous.png", "portraits\m_s_exile.png"
)
Slice-Sheet -File "33_portraits_ladies_personalities.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\f_p_cruel.png", "portraits\f_p_pious.png", "portraits\f_p_scholar.png",
  "portraits\f_s_empress.png", "portraits\f_p_valkyrie.png", "portraits\f_p_ambitious.png",
  "portraits\f_p_mystic.png", "portraits\f_p_sickly.png", "portraits\f_p_charismatic.png"
)
Slice-Sheet -File "34_portraits_elders_ancestors.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\elder_m_01.png", "portraits\elder_m_02.png", "portraits\elder_m_03.png",
  "portraits\elder_m_04.png", "portraits\elder_m_05.png", "portraits\elder_f_01.png",
  "portraits\elder_f_02.png", "portraits\elder_f_03.png", "portraits\elder_f_04.png"
)
Slice-Sheet -File "35_portraits_children_youth.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\child_m_toddler.png", "portraits\child_f_toddler.png", "portraits\child_dark_toddler.png",
  "portraits\child_m_01.png", "portraits\child_f_01.png", "portraits\child_m_02.png",
  "portraits\teen_m_south.png", "portraits\teen_f_03.png", "portraits\teen_m_brooding.png"
)
Slice-Sheet -File "36_portraits_faction_rulers_court.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "portrait" -OutW 256 -OutH 256 -Targets @(
  "portraits\npc_dwarf_king.png", "portraits\npc_dwarf_smith.png", "portraits\npc_elf_lord.png",
  "portraits\npc_elf_lady.png", "portraits\npc_orc_warchief.png", "portraits\npc_cursed_regent.png",
  "portraits\npc_innkeeper.png", "portraits\npc_smuggler.png", "portraits\npc_herald.png"
)

# 7. World Map (26..29 + pairs)
Slice-Sheet -File "26_world1_biomes_seamless.png.jpg" -Rows 2 -ColsPerRow @(2,2) -Mode "opaque" -OutW 512 -OutH 512 -Inset 8 -Uniform $false -Targets @(
  "map_grass.png", "map_swamp.png",
  "map_highland.png", ""
)
Slice-Sheet -File "26_world_biomes_seamless.png.jpg" -Rows 2 -ColsPerRow @(2,2) -Mode "opaque" -OutW 512 -OutH 512 -Inset 8 -Uniform $false -Targets @(
  "", "",
  "", "map_parchment.png"
)
Slice-Sheet -File "27_world1_terrain_props.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "map_forest_pine.png", "map_forest_oak.png", "map_forest_cursed.png",
  "map_mountain_granite.png", "map_mountain_snow.png", "map_mountain_cursed.png",
  "map_hills.png", "map_bridge.png", "map_signpost.png"
)
Copy-Item -Force (Join-Path $OutDir "map_forest_pine.png") (Join-Path $OutDir "map_forest.png")
Copy-Item -Force (Join-Path $OutDir "map_mountain_granite.png") (Join-Path $OutDir "map_mountain.png")
Slice-Sheet -File "27_world_terrain_props.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "map_forest_pine_v2.png", "map_forest_oak_v2.png", "",
  "map_mountain_granite_v2.png", "map_mountain_snow_v2.png", "",
  "map_hills_v2.png", "", ""
)
Slice-Sheet -File "28_world1_pois_icons.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "loc_inn.png", "loc_ruins.png", "loc_camp.png",
  "loc_bandit_camp.png", "loc_orc_camp.png", "loc_wolf_shrine.png",
  "loc_black_mire.png", "loc_legendary_lair.png", "loc_outpost.png"
)
Slice-Sheet -File "28_world_pois_icons.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "loc_inn_v2.png", "loc_ruins_v2.png", "loc_camp_v2.png",
  "loc_bandit_camp_v2.png", "loc_orc_camp_v2.png", "loc_wolf_shrine_v2.png",
  "loc_black_mire_v2.png", "loc_legendary_lair_v2.png", "loc_outpost_v2.png"
)
Slice-Sheet -File "29_world_roaming_pawns.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "pawn_player.png", "pawn_caravan.png", "pawn_patrol.png",
  "pawn_inquisitor.png", "pawn_bandit.png", "pawn_orc.png",
  "pawn_werewolves.png", "pawn_undead_v2.png", "pawn_bounty.png"
)
Copy-Item -Force (Join-Path $OutDir "pawn_bandit.png") (Join-Path $OutDir "pawn_enemy.png")
Slice-Sheet -File "29_world1_roaming_pawns.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "", "", "",
  "", "", "",
  "pawn_wolves.png", "pawn_undead.png", ""
)

# 8. Event headers (30 + 30_1), Heraldry (37: 6x4), Stronghold/Injuries/Statuses (38: [4,6,6,6]), Battlefield biomes/obstacles (39: 3x3)
Slice-Sheet -File "30_event_headers.png.jpg" -Rows 2 -ColsPerRow @(2,2) -Mode "opaque" -OutW 768 -OutH 384 -Inset 5 -Uniform $false -Targets @(
  "events\event_camp.png", "events\event_road.png",
  "events\event_castle.png", "events\event_battle.png"
)
Slice-Sheet -File "30_event1_headers.png.jpg" -Rows 2 -ColsPerRow @(2,2) -Mode "opaque" -OutW 768 -OutH 384 -Inset 5 -Uniform $false -Targets @(
  "events\event_camp_2.png", "events\event_road_2.png",
  "events\event_castle_2.png", "events\event_battle_2.png"
)
Slice-Sheet -File "37_heraldry_emblems_shields.png.jpg" -Rows 4 -ColsPerRow @(6,6,6,6) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "heraldry\herald_raven.png", "heraldry\herald_crown.png", "heraldry\herald_griffin.png", "heraldry\herald_wolf.png", "heraldry\herald_direwolf.png", "heraldry\herald_bull.png",
  "heraldry\herald_bear.png", "heraldry\herald_stag.png", "heraldry\herald_lion.png", "heraldry\herald_dragon.png", "heraldry\herald_dragon_2.png", "heraldry\herald_daggers.png",
  "heraldry\herald_sword.png", "heraldry\herald_tower.png", "heraldry\herald_skull.png", "heraldry\herald_chalice.png", "heraldry\herald_chalice_2.png", "heraldry\herald_eagle.png",
  "heraldry\herald_sun.png", "heraldry\herald_crescent.png", "heraldry\herald_oak.png", "heraldry\herald_axe.png", "heraldry\herald_raven_2.png", "heraldry\herald_axe_2.png"
)
Slice-Sheet -File "38_stronghold_injuries_statuses.png.jpg" -Rows 4 -ColsPerRow @(4,6,6,6) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "ui\bld_smithy.png", "ui\bld_training.png", "ui\bld_maester.png", "ui\bld_crypt.png",
  "ui\inj_missing_eye.png", "ui\inj_broken_nose.png", "ui\inj_maimed_hand.png", "ui\inj_maimed_hand_2.png", "ui\inj_crushed_knee.png", "ui\inj_knee_plate.png",
  "ui\inj_pierced_lung.png", "ui\inj_traumatized.png", "ui\status_morale_high.png", "ui\status_morale_flee.png", "ui\status_shield.png", "ui\status_morale_waver.png",
  "ui\status_bleed.png", "ui\status_poison.png", "ui\status_stun.png", "ui\status_net.png", "ui\status_rope.png", "ui\status_web.png"
)
Slice-Sheet -File "39_battlefield_biomes_obstacles.png.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "battle\ground_north.png", "battle\ground_swamp.png", "battle\ground_south.png",
  "battle\obs_barricade.png", "battle\obs_ruin_wall.png", "battle\obs_fallen_log.png",
  "battle\obs_bog.png", "battle\obs_gravestones.png", "battle\obs_brambles.png"
)

# 9. Extra Armor/Helms/Shields (49: 3x3) & Real Ulfhednar Perks (50: 3x3)
Slice-Sheet -File "49_new_armor_helms.png.jpg.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "item_iron_nasal_helm.png", "item_barbute_helm.png", "item_sallet_helm.png",
  "item_padded_surcoat.png", "item_brigandine.png", "item_scale_hauberk.png",
  "item_full_plate.png", "item_shield.png", "item_oath_shield.png"
)
Slice-Sheet -File "50_perks_ulfhednar_real.png.jpg.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -BlackTol 7 -Targets @(
  "perk_ulf_wolf_skin.png", "perk_ulf_wild_rush.png", "perk_ulf_blood_rage.png",
  "perk_ulf_howl_north.png", "perk_ulf_unbreakable.png", "perk_ulf_pain_fuel.png",
  "perk_ulf_beast_heart.png", "", ""
)

# 10. Painted Human Mercenary Busts (51: promt1.jpg 3x3) & Dark-Medieval UI Icons (52: promt2.jpg 3x3)
Slice-Sheet -File "promt1.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "units\merc_sergeant.png", "units\merc_halberdier.png", "units\merc_captain.png",
  "units\merc_scout.png", "units\merc_axeman.png", "units\merc_duelist.png",
  "units\merc_hammer_knight.png", "units\merc_crossbow.png", "units\merc_banner.png"
)
# Clean neighbor bleed in (1,2) duelist vs eagle banner and (2,1) crossbow vs neighbor speck
[RawArtSlicer]::ProcessSingleBiggestComponent((Join-Path $RawDir "promt1.jpg"), 1802, 554, 942, 470, 7, 256, (Join-Path $OutDir "units\merc_duelist.png"))
[RawArtSlicer]::ProcessSingleBiggestComponent((Join-Path $RawDir "promt1.jpg"), 1104, 1024, 852, 475, 7, 256, (Join-Path $OutDir "units\merc_crossbow.png"))
Slice-Sheet -File "promt2.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "ui\ui_scroll.png", "ui\ui_chest.png", "ui\ui_dispatch.png",
  "ui\ui_pouch.png", "ui\ui_wagon.png", "ui\ui_camp_tent.png",
  "ui\ui_crown.png", "ui\ui_astrolabe.png", "ui\ui_roster_emblem.png"
)

# Keep clean painted cutouts synced to legacy aliases
Copy-Item -Force (Join-Path $OutDir "units\wolf_01.png") (Join-Path $OutDir "enemy_werewolf.png")
Copy-Item -Force (Join-Path $OutDir "enemy_thrall.png") (Join-Path $OutDir "units\thrall_01.png")

# 11. Character Traits (14), Deep Scar Injury, Talent Star & 7 Animal Companions + Inventory Icons
Slice-Sheet -File "traits1.jpg.jpg" -Rows 3 -ColsPerRow @(3,3,3) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "ui\trait_strong.png", "ui\trait_genius.png", "ui\trait_resilient.png",
  "ui\trait_cunning.png", "ui\trait_noble.png", "ui\trait_eloquent.png",
  "ui\trait_brave.png", "ui\trait_scarred.png", "ui\trait_veteran.png"
)
Slice-Sheet -File "traits2.jpg.jpg" -Rows 3 -ColsPerRow @(3,3,1) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "ui\trait_cruel.png", "ui\trait_giant.png", "ui\trait_greedy.png",
  "ui\trait_sickly.png", "ui\trait_frail.png", "ui\inj_deep_scar.png",
  "ui\ui_talent_star.png"
)
Slice-Sheet -File "Animal_companion.png.jpg" -Rows 3 -ColsPerRow @(3,3,1) -Mode "transparent" -OutW 256 -OutH 256 -Targets @(
  "comp_war_mastiff.png", "comp_war_falcon.png", "comp_war_boar.png",
  "comp_death_hound.png", "comp_vampire_bat.png", "comp_swamp_toad.png",
  "comp_silver_hound.png"
)
Slice-Sheet -File "RPG_inventory_companion.png.jpg" -Rows 2 -ColsPerRow @(3,4) -Mode "transparent" -OutW 128 -OutH 128 -Targets @(
  "item_war_mastiff.png", "item_war_falcon.png", "item_war_boar.png",
  "item_silver_hound.png", "item_death_hound.png", "item_vampire_bat.png", "item_swamp_toad.png"
)

Write-Host "ALL 56 RAW ART SHEETS SLICED SUCCESSFULLY!"
