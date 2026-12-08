namespace AnimStudio.Application.VideoCartoon;

/// <summary>
/// What an AI video reader understood about a clip, cleaned: who is in it, where each stands, who speaks when, what
/// each does and whom they look at, and where it takes place. Video -> Cartoon uses it beside the browser's face and
/// body trackers, which stay the source of frame-accurate positions; this is the source of meaning.
/// </summary>
/// <remarks>
/// Every value here has passed <see cref="VideoBreakdownRules.Parse"/>: times are inside the video, ids refer to a
/// listed person, words are short plain text and every enumerated field is one of its allowed values.
/// </remarks>
public sealed record VideoBreakdown(
    double DurationSec,
    IReadOnlyList<VideoPerson> People,
    IReadOnlyList<VideoScenePart> Scenes,
    IReadOnlyList<VideoPersonMoment> Moments,
    IReadOnlyList<VideoSpeechTurn> Speech,
    IReadOnlyList<VideoOnScreenText> OnScreenText);

/// <summary>
/// One person, with the same <paramref name="Id"/> (1, 2, 3...) for the whole video, across cuts. Described by what
/// can be seen, never named or identified.
/// </summary>
/// <param name="Label">A two- or three-word handle, such as "teacher" or "boy in red".</param>
/// <param name="Description">Clothes, hair and anything else that tells them apart.</param>
/// <param name="AgeGroup">One of <see cref="VideoBreakdownRules.AgeGroups"/>.</param>
/// <param name="Role">Their part in the scene: "teacher", "customer", "older brother".</param>
public sealed record VideoPerson(int Id, string Label, string Description, string AgeGroup, string Role);

/// <param name="Setting">One of the vault's background setting keys, or null when none fits.</param>
/// <param name="Place">The place in a few words: "a classroom with a blackboard".</param>
/// <param name="IsCutaway">True for a shot with none of the people in it (a meme, an object, a title card).</param>
public sealed record VideoScenePart(double Start, double End, string? Setting, string Place, bool IsCutaway);

/// <summary>A stretch of time in which one person stays the same: where they stand, what they do, whom they look at.</summary>
/// <param name="Position">left, centre or right, as the viewer sees the frame.</param>
/// <param name="Depth">near or far.</param>
/// <param name="Posture">One of <see cref="VideoBreakdownRules.Postures"/>.</param>
/// <param name="Movement">none, enters, exits or walks.</param>
/// <param name="Action">What they are doing, a few words: "points at the board".</param>
/// <param name="Gaze">person, camera, away, down or unknown; with person, <paramref name="LooksAtPersonId"/> says whom.</param>
/// <param name="Emotion">One of <see cref="VideoBreakdownRules.Emotions"/>.</param>
public sealed record VideoPersonMoment(
    double Start, double End, int PersonId, string Position, string Depth, string Posture, string Movement,
    string Action, string Gaze, int? LooksAtPersonId, string Emotion);

/// <summary>One person speaking, from <paramref name="Start"/> to <paramref name="End"/>: a line of the script.</summary>
/// <param name="Text">The words, as spoken, in the language spoken (Hindi in Devanagari); empty when not heard.</param>
/// <param name="Emotion">How it is said, one of <see cref="VideoBreakdownRules.Emotions"/>.</param>
/// <param name="Gesture">What their hands do while saying it, one of <see cref="VideoBreakdownRules.Gestures"/>.</param>
/// <param name="ToPersonId">Whom it is said to, when it is said to someone in the video.</param>
public sealed record VideoSpeechTurn(
    double Start, double End, int PersonId, string Text = "", string Emotion = "unknown", string Gesture = "none",
    int? ToPersonId = null);

/// <summary>Words drawn on the video (a caption, a sign), as shown.</summary>
public sealed record VideoOnScreenText(double Start, double End, string Text);

/// <summary>
/// The answer to "read this video": the breakdown when there is one, or why there is not.
/// </summary>
/// <param name="Available">False when no video reader is set up, or it failed; <paramref name="Problem"/> says which.</param>
/// <param name="Problem">A short code: not-configured, failed, unreadable, busy.</param>
/// <param name="VideoHash">SHA-256 of the file's bytes, or of the YouTube video id; the cache key.</param>
public sealed record VideoUnderstanding(
    bool Available,
    string? Problem,
    string VideoHash,
    bool FromCache,
    string? Model,
    DateTime? ReadAtUtc,
    VideoBreakdown? Breakdown);
