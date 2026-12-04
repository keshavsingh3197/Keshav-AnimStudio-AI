using AnimStudio.Domain.Kit;

namespace AnimStudio.Application.Kit;

/// <summary>
/// Reads a character's colours from a full-body reference picture (front view works best): hair at the top of the
/// figure, skin from the face, then the top, the lower garment and the shoes going down. The background is taken
/// from the corners (or transparency) and ignored. Only a starting point: the 3D Kit page lets the user correct it.
/// </summary>
public static class ReferenceColorReader
{
    public const int SampleWidth = 48;
    public const int SampleHeight = 96;

    public static KitColors? Read(byte[] rgba, int width, int height)
    {
        if (width <= 4 || height <= 8 || rgba.Length < width * height * 4) return null;

        (int R, int G, int B, int A) Px(int x, int y)
        {
            var i = (y * width + x) * 4;
            return (rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]);
        }

        // Background: the commonest of the four corner colours.
        var corners = new[] { Px(1, 1), Px(width - 2, 1), Px(1, height - 2), Px(width - 2, height - 2) };
        var bg = corners.OrderByDescending(c => corners.Count(o => Dist(o, c) < 40)).First();
        bool IsSubject(int x, int y)
        {
            var p = Px(x, y);
            return p.A >= 128 && (bg.A < 128 || Dist(p, bg) >= 40);
        }

        int top = -1, bottom = -1, left = width, right = -1;
        for (var y = 0; y < height; y++)
        {
            var count = 0;
            for (var x = 0; x < width; x++)
            {
                if (!IsSubject(x, y)) continue;
                count++;
                left = Math.Min(left, x);
                right = Math.Max(right, x);
            }
            if (count < 2) continue;
            if (top < 0) top = y;
            bottom = y;
        }
        if (top < 0 || bottom - top < 8) return null;

        string? Band(double from, double to, double centreWidth)
        {
            var y0 = top + (int)((bottom - top) * from);
            var y1 = Math.Max(y0 + 1, top + (int)((bottom - top) * to));
            var cx = (left + right) / 2.0;
            var half = Math.Max(1, (right - left) * centreWidth / 2);
            var rs = new List<int>(); var gs = new List<int>(); var bs = new List<int>();
            for (var y = y0; y <= Math.Min(y1, height - 1); y++)
                for (var x = (int)(cx - half); x <= (int)(cx + half); x++)
                {
                    if (x < 0 || x >= width || !IsSubject(x, y)) continue;
                    var p = Px(x, y);
                    rs.Add(p.R); gs.Add(p.G); bs.Add(p.B);
                }
            if (rs.Count < 3) return null;
            return $"#{Median(rs):X2}{Median(gs):X2}{Median(bs):X2}";
        }

        return new KitColors
        {
            Hair = Band(0.0, 0.05, 0.4),
            Skin = Band(0.08, 0.13, 0.25),
            Top = Band(0.24, 0.42, 0.5),
            Lower = Band(0.6, 0.82, 0.4),
            Shoes = Band(0.95, 1.0, 0.6)
        };
    }

    private static int Median(List<int> v)
    {
        v.Sort();
        return v[v.Count / 2];
    }

    private static double Dist((int R, int G, int B, int A) a, (int R, int G, int B, int A) b) =>
        Math.Sqrt((a.R - b.R) * (a.R - b.R) + (a.G - b.G) * (a.G - b.G) + (a.B - b.B) * (a.B - b.B));
}
