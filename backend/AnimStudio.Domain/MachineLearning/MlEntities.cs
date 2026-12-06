namespace AnimStudio.Domain.MachineLearning;

/// <summary>
/// A user-supplied supervised training correction stored for active learning (e.g. correcting an
/// emotion prediction on a dialogue line so future predictions adapt immediately).
/// </summary>
public sealed class MlFeedbackSample
{
    /// <summary>App-assigned id (<c>mlf_{guid}</c>).</summary>
    public string Id { get; set; } = string.Empty;

    public string UserId { get; set; } = string.Empty;

    /// <summary>Target model identifier, e.g. <c>emotion-classifier</c>.</summary>
    public string ModelKey { get; set; } = string.Empty;

    /// <summary>Input text (dialogue line, scene description, or title).</summary>
    public string Text { get; set; } = string.Empty;

    /// <summary>Label originally predicted by the model before correction.</summary>
    public string? PredictedLabel { get; set; }

    /// <summary>Ground-truth label confirmed or corrected by the user.</summary>
    public string CorrectedLabel { get; set; } = string.Empty;

    public double? OriginalConfidence { get; set; }

    public DateTime CreatedAtUtc { get; set; }
}

/// <summary>
/// Persisted training metadata for one local machine learning model per user.
/// The trained weights artifact (when persisted) lives in object storage under <see cref="StorageKey"/>.
/// </summary>
public sealed class MlTrainingSnapshot
{
    /// <summary>Literal key <c>{userId}:{modelKey}</c> so each user keeps one latest snapshot per model.</summary>
    public string Id { get; set; } = string.Empty;

    public string UserId { get; set; } = string.Empty;
    public string ModelKey { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string Algorithm { get; set; } = string.Empty;
    public int SampleCount { get; set; }
    public int UserFeedbackCount { get; set; }
    public string PrimaryMetricName { get; set; } = string.Empty;
    public double PrimaryMetricValue { get; set; }
    public string? SecondaryMetricName { get; set; }
    public double? SecondaryMetricValue { get; set; }
    public string? StorageKey { get; set; }
    public int Version { get; set; } = 1;
    public DateTime TrainedAtUtc { get; set; }
}
