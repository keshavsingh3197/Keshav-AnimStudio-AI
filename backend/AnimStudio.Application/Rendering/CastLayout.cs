namespace AnimStudio.Application.Rendering;

/// <summary>One supporting character's place behind the main pair: x as a fraction of the frame width, and its row.</summary>
/// <param name="Row">0 is the near back row; 1 stands further back, smaller and higher in the frame.</param>
public readonly record struct CastSlot(float X, int Row);

/// <summary>
/// Where the supporting cast stands. Up to <see cref="RowSize"/> characters share the near back row and the rest form
/// a second row further back, set between the gaps of the first so faces don't hide each other. Small casts keep the
/// places they always had, so existing videos look the same. Index 0 is always nearest the centre. Pure.
/// </summary>
public static class CastLayout
{
    /// <summary>Most characters one back row holds before a second row starts.</summary>
    public const int RowSize = 5;

    public static IReadOnlyList<CastSlot> Slots(int count, bool landscape)
    {
        if (count <= 0) return [];
        count = Math.Min(count, DialogueScriptParser.MaxSupportingCast);
        switch (count)
        {
            case 1: return [new(0.5f, 0)];
            case 2: return landscape ? [new(0.42f, 0), new(0.58f, 0)] : [new(0.5f, 0), new(0.12f, 0)];
            case 3: return landscape ? [new(0.5f, 0), new(0.38f, 0), new(0.62f, 0)] : [new(0.5f, 0), new(0.11f, 0), new(0.89f, 0)];
        }

        var near = Math.Min(RowSize, count);
        var far = count - near;
        // Landscape has room between the main pair; a tall frame uses its whole width.
        var (lo, hi) = landscape ? (0.30f, 0.70f) : (0.15f, 0.85f);
        var nearXs = Spread(near, lo, hi);
        var slots = new List<CastSlot>(count);
        slots.AddRange(CentreOut(nearXs).Select(x => new CastSlot(x, 0)));
        if (far > 0)
        {
            // The far row stands in the gaps between near-row characters, then just past each end of the row.
            var step = (hi - lo) / (near - 1);
            var spots = nearXs.Zip(nearXs.Skip(1), (a, b) => (a + b) / 2).ToList();
            var gaps = CentreOut(spots).ToList();
            gaps.AddRange([lo - step / 2, hi + step / 2]);
            slots.AddRange(gaps.Take(far).Select(x => new CastSlot(x, 1)));
        }
        return slots;
    }

    private static List<float> Spread(int n, float lo, float hi)
    {
        if (n == 1) return [(lo + hi) / 2];
        return [.. Enumerable.Range(0, n).Select(i => lo + (hi - lo) * i / (n - 1))];
    }

    /// <summary>Orders positions centre first, then alternating outwards, so the first-listed character stands in the middle.</summary>
    private static IEnumerable<float> CentreOut(List<float> xs) =>
        xs.OrderBy(x => Math.Abs(x - 0.5f)).ThenBy(x => x);
}
