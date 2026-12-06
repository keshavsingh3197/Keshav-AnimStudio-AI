using AnimStudio.Domain.MachineLearning;

namespace AnimStudio.Application.MachineLearning;

public sealed record EmotionProbability(string Emotion, double Probability);

public sealed record EmotionPrediction(
    string Text,
    string Emotion,
    double Confidence,
    double Energy,
    string RecommendedExpression,
    string RecommendedCameraMotion,
    string RecommendedSfxMood,
    string RecommendedTtsStyle,
    IReadOnlyList<EmotionProbability> Distribution);

/// <summary>
/// Multilingual (English + Devanagari Hindi + Hinglish) Multinomial Naive Bayes text classifier
/// using word unigrams, bigrams, character 3-grams, and bilingual studio concepts. Combines a
/// curated creator corpus with live user <see cref="MlFeedbackSample"/> corrections for instant
/// active learning, and reports 5-fold cross-validation Accuracy &amp; Macro-F1.
/// </summary>
public sealed class EmotionClassifierMlEngine
{
    public const string ModelKey = "emotion-classifier-nb";
    public const string AlgorithmName = "Multinomial Naive Bayes (Word + Char N-gram + Bilingual Concepts)";

    public static readonly IReadOnlyList<string> Labels =
        ["excited", "funny", "shocked", "angry", "sad", "devotional", "calm"];

    private sealed record EmotionDirective(
        string Expression,
        string CameraMotion,
        string SfxMood,
        string TtsStyle,
        double BaseEnergy);

    private static readonly Dictionary<string, EmotionDirective> Directives = new(StringComparer.OrdinalIgnoreCase)
    {
        ["excited"] = new("Big Grin / Cheering", "Zoom In Fast", "Cheer / Whoosh / Victory Hit", "upbeat, energetic and enthusiastic", 0.88),
        ["funny"] = new("Smirk / Laughing", "Quick Punch Zoom", "Comedy Boing / Laugh Track / Meme Sting", "playful, witty comic timing with a smile", 0.78),
        ["shocked"] = new("Wide Eyes / Jaw Drop", "Snap Zoom + Shake", "Vine Boom / Dramatic Record Scratch", "gasping, stunned and high-drama", 0.92),
        ["angry"] = new("Furrowed Brow / Shouting", "Handheld Shake", "Bass Impact / Tension Hit", "fierce, intense and stern", 0.90),
        ["sad"] = new("Downturned Eyes / Soft", "Slow Push In", "Soft Piano / Rain Ambience", "soft, heartfelt and emotional", 0.30),
        ["devotional"] = new("Serene / Reverent Glow", "Slow Cinematic Pan", "Temple Bell / Flute / Shankh", "warm, calm, reverent and soulful", 0.55),
        ["calm"] = new("Neutral / Friendly Smile", "Gentle Drift", "Subtle Lo-Fi / Soft Pad", "clear, steady and conversational", 0.40)
    };

    /// <summary>Curated bilingual (English + Hindi + Hinglish) creator dialogue &amp; narration seed corpus.</summary>
    private static readonly (string Label, string Text)[] SeedCorpus =
    [
        // excited
        ("excited", "Yes! We finally won the championship, let's celebrate!"),
        ("excited", "Boom! 100k subscribers unlocked today, thank you everyone!"),
        ("excited", "This is going to be the most epic adventure ever!"),
        ("excited", "Let's gooo! Watch this insane clutch play right now!"),
        ("excited", "Incredible victory! Everyone jump up and cheer!"),
        ("excited", "Amazing news guys, the brand new studio update is live!"),
        ("excited", "Wah bhai wah! Kya zabardast jeet hui hai, dhamal macha diya!"),
        ("excited", "Shabash beta! Aaj toh party banti hai, full josh!"),
        ("excited", "अरे वाह! हमने मैच जीत लिया, क्या कमाल का धमाका किया है!"),
        ("excited", "बहुत बढ़िया! आज पूरा जोश है, चलो जश्न मनाते हैं!"),
        ("excited", "Super excited to reveal our biggest animation project yet!"),
        ("excited", "Woohoo! First try success, unbelievable energy!"),
        ("excited", "Ready set go! Time to crush this challenge!"),
        ("excited", "Kamaal kar diya yaar, bilkul fire performance hai!"),
        ("excited", "Congratulations team, we actually pulled off the impossible!"),
        ("excited", "जीत हमारी हुई! तालियां बजनी चाहिए दोस्तों!"),
        ("excited", "Woohoo! Victory celebration time, we smashed every record today!"),
        ("excited", "Epic win! Pure excitement, applause, and fire energy on stage!"),
        ("excited", "वाह कमाल कर दिया! शानदार जीत का जश्न मनाओ!"),
        ("excited", "Josh high hai bhai! Zabardast victory celebration!"),

        // funny
        ("funny", "Bro studied all night and forgot his own roll number in the exam hall haha!"),
        ("funny", "Wait till you see what desi jugaad he invented for the broken chair lol!"),
        ("funny", "Sir asked for homework and my dog literally ate the Wi-Fi router!"),
        ("funny", "Comedy level infinity — he brought a tiffin box to the gym!"),
        ("funny", "Hahaha stop laughing, my stomach hurts from this prank!"),
        ("funny", "Roast mode on: his code works only when nobody is looking at the screen!"),
        ("funny", "Bhai exam me pen chalna band ho gaya, ab sirf bhagwan bharose!"),
        ("funny", "Mummy ne chappal uthayi aur bhai Olympic sprinter ban gaya haha!"),
        ("funny", "अरे भाई क्या मज़ाक चल रहा है, हंसते हंसते पेट में दर्द हो गया!"),
        ("funny", "इस जुगाड़ को देखकर तो साइंटिस्ट भी बेहोश हो जाएंगे, लोटपोट कॉमेडी!"),
        ("funny", "When your boss says quick 5 minute meeting at 5:55 PM on Friday!"),
        ("funny", "He tried to act cool and tripped over a flat floor, hilarious!"),
        ("funny", "Mast joke mara re! Hasna mana hai is video me!"),
        ("funny", "Desi dad logic: turn off the AC, open the fan, free cooling!"),
        ("funny", "क्लास में सोते हुए पकड़ा गया और बोला सर मैं आंख बंद करके सोच रहा था!"),
        ("funny", "Ultimate meme moment — zero preparation, 100 percent confidence!"),
        ("funny", "Hilarious comedy roast prank that made everyone laugh non-stop haha!"),
        ("funny", "Desi hostel meme joke: borrowing notes five minutes before the exam lol!"),
        ("funny", "मजेदार चुटकुला और हंसी का तड़का, पूरा घर लोटपोट हो गया!"),
        ("funny", "Haha funny prank comedy scene, sab has has ke pagal ho gaye!"),

        // shocked
        ("shocked", "Wait what?! Did that really just happen on live camera?!"),
        ("shocked", "OMG! Nobody expected that crazy plot twist at the end!"),
        ("shocked", "Hold everything! The secret door opened all by itself!"),
        ("shocked", "Unbelievable! He caught the hidden thief red-handed!"),
        ("shocked", "No way! Are you telling me the whole story was fake?!"),
        ("shocked", "What on earth is behind that wall?! Look closely!"),
        ("shocked", "Arre baap re! Yeh kya dekh liya maine, sab hairan reh gaye!"),
        ("shocked", "Kya sach me?! Aisa twist kisi ne sapne me bhi nahi socha tha!"),
        ("shocked", "अरे बाप रे! यह क्या हो गया, सब लोग चौंक गए!"),
        ("shocked", "विश्वास नहीं होता! इतना बड़ा राज़ आज सबके सामने खुल गया!"),
        ("shocked", "Jaw dropped! The result shocked the entire classroom!"),
        ("shocked", "Wait a second... look at the reflection in the mirror!"),
        ("shocked", "Shocking truth exposed after ten years of silence!"),
        ("shocked", "Pakda gaya! Live stream par asli sach samne aa gaya!"),
        ("shocked", "हैं?! यह कैसे मुमकिन है, अचानक सब कुछ बदल गया!"),
        ("shocked", "Stop scrolling! You will not believe the ending of this clip!"),
        ("shocked", "OMG shocking twist! The hidden secret was exposed live?!"),
        ("shocked", "Unbelievable shock! Everyone gasped when the truth came out?!"),
        ("shocked", "अरे चौंक गए ना! ऐसा हैरान करने वाला राज़ किसी ने नहीं सोचा था!"),
        ("shocked", "Hairan reh gaye sab! Shocking twist pakda gaya live!"),

        // angry
        ("angry", "Enough is enough! Stop lying to my face right now!"),
        ("angry", "How dare you break my trust and walk away like nothing happened!"),
        ("angry", "Get out of this room immediately, I am furious!"),
        ("angry", "Stop wasting my time with these useless excuses!"),
        ("angry", "Don't shout at me! You caused this entire disaster!"),
        ("angry", "I warned you ten times and you still ruined everything!"),
        ("angry", "Bas bahut ho gaya! Ab mera gussa maat dilao, chup raho!"),
        ("angry", "Tumhari himmat kaise hui bina puche mera phone chhune ki?!"),
        ("angry", "बहुत हो गया! अब एक शब्द और बोला तो गुस्सा फूट पड़ेगा!"),
        ("angry", "चुप रहो! सारा काम खराब कर दिया, अब बहस मत करो!"),
        ("angry", "This is completely unacceptable and outrageous!"),
        ("angry", "Papa ko gussa aaya aur sabki class lag gayi aaj!"),
        ("angry", "Fight back! Never let bullies push you around!"),
        ("angry", "Boss chillane laga meeting me jab deadline miss ho gayi!"),
        ("angry", "तमीज़ से बात करो वरना अंजाम बुरा होगा!"),
        ("angry", "I am sick and tired of this nonsense, fix it now!"),
        ("angry", "Pure rage and anger! Stop shouting and leave immediately!"),
        ("angry", "Furious argument! Don't dare lie to me again, enough!"),
        ("angry", "गुस्से में डांट पड़ी और लड़ाई शुरू हो गई, चुप रहो!"),
        ("angry", "Gussa aa raha hai mujhe, yeh ladai aur behas band karo!"),

        // sad
        ("sad", "I miss the old days when everyone sat together and smiled."),
        ("sad", "Tears rolled down his face as the train slowly left the station."),
        ("sad", "Sometimes even after trying your hardest, you feel completely alone."),
        ("sad", "I am so sorry I could not make it in time to say goodbye."),
        ("sad", "Heartbreaking moment when the little puppy waited in the rain."),
        ("sad", "He looked at the empty chair and whispered, I still miss you."),
        ("sad", "Aaj dil bahut udaas hai, aankhon me aansu aa gaye."),
        ("sad", "Koi samajhta nahi hai ki andar kitna dard chhupa hai."),
        ("sad", "बहुत दुख हुआ यह सुनकर, आँखें भर आईं और मन उदास हो गया।"),
        ("sad", "अकेलापन और यादें आज फिर रुला गईं, काश वह वक्त लौट आता।"),
        ("sad", "She quietly packed her bags with a heavy heart."),
        ("sad", "Emotional farewell that made the whole village cry."),
        ("sad", "Maa ki yaad aa rahi hai, ghar se door rehna aasan nahi hota."),
        ("sad", "Lost everything he worked for, sitting quietly in silence."),
        ("sad", "दिल टूट गया जब अपनों ने ही साथ छोड़ दिया।"),
        ("sad", "Please don't leave me here all by myself."),
        ("sad", "Sad emotional tears and heartbreak after saying goodbye alone."),
        ("sad", "Crying softly in the rain, missing family and painful memories."),
        ("sad", "दुखी मन और आँखों में आंसू, दर्द भरी विदाई रुला गई।"),
        ("sad", "Bahut dukh aur dard hai dil me, udaas hokar ro raha hun."),

        // devotional
        ("devotional", "Om Namah Shivaya — may Lord Shiva bless your home with peace and strength."),
        ("devotional", "Listen to this sacred Hanuman Chalisa bhajan for morning positivity."),
        ("devotional", "Jai Shri Ram! In the golden temple courtyard, the evening aarti begins."),
        ("devotional", "Lord Krishna played his divine flute under the moonlight of Vrindavan."),
        ("devotional", "Today's daily rashifal brings auspicious blessings and divine grace."),
        ("devotional", "Chant this powerful Gayatri mantra with devotion and faith."),
        ("devotional", "Har Har Mahadev! Subah ki pavitra aarti aur bhakti sangeet."),
        ("devotional", "Jai Bajrangbali! Sankat mochan hanuman sabke dukh door karte hain."),
        ("devotional", "ॐ नमः शिवाय। भगवान शिव की कृपा और भक्ति से जीवन में शांति आती है।"),
        ("devotional", "जय श्री कृष्ण! वृंदावन के मंदिर में मधुर भजन और संध्या आरती।"),
        ("devotional", "गणपति बप्पा मोरया! शुभ मंगल और आध्यात्मिक ऊर्जा का आशीर्वाद।"),
        ("devotional", "May Maa Durga protect your family with courage, light, and dharma."),
        ("devotional", "Sacred temple bells ring softly at dawn as devotees offer flowers."),
        ("devotional", "Ramayana ki pavitra katha jo har bhakt ke hriday ko chhoo leti hai."),
        ("devotional", "आज का शुभ राशिफल और भगवान विष्णु की भक्ति का महत्व।"),
        ("devotional", "Divine grace shines upon every faithful heart in prayer."),
        ("devotional", "Sacred bhajan and temple aarti dedicated to Lord Shiva and Hanuman."),
        ("devotional", "Morning mantra devotion bringing divine blessings to the temple."),
        ("devotional", "भगवान राम और हनुमान जी की पावन आरती और भक्ति भजन।"),
        ("devotional", "Shiva bhakti aur mandir ki pavitra aarti mantra."),

        // calm
        ("calm", "Welcome back to the channel. Today we will walk through the steps calmly."),
        ("calm", "Take a deep breath, relax your shoulders, and enjoy the quiet morning breeze."),
        ("calm", "Here is a clean breakdown of how the animation timeline works."),
        ("calm", "Soft lo-fi beats for focused studying, coding, and peaceful evenings."),
        ("calm", "Let us review the settings one by one so everything stays organized."),
        ("calm", "The sun rises gently over the quiet river valley with birds singing."),
        ("calm", "Aaram se samajhte hain ki video editing me transitions kaise lagate hain."),
        ("calm", "Subah ki thandi hawa aur sukoon bhara mausam, bilkul shant vatavaran."),
        ("calm", "आराम से बैठिए और इस शांत संगीत के साथ अपने काम पर ध्यान लगाइए।"),
        ("calm", "आज के इस वीडियो में हम सरल भाषा में पूरी प्रक्रिया को समझेंगे।"),
        ("calm", "Step one: import your audio track and align it with the scene markers."),
        ("calm", "Everything is steady, balanced, and ready for export."),
        ("calm", "Shanti aur sukoon ke sath apna din shuru kijiye."),
        ("calm", "In this tutorial we explain each option clearly without rushing."),
        ("calm", "हल्की बारिश और धीमी धुन मन को पूरा सुकून देती है।"),
        ("calm", "Thank you for watching, and see you in the next episode."),
        ("calm", "Peaceful ambient lo-fi study guide with calm steady narration."),
        ("calm", "Relax and follow this gentle step-by-step tutorial calmly."),
        ("calm", "शांत और सरल गाइड के साथ आराम से सुकून भरी सुबह।"),
        ("calm", "Calm peaceful tutorial walkthrough with soft ambient background.")
    ];

    public sealed record TrainedModel(
        Dictionary<string, double> ClassLogPriors,
        Dictionary<string, Dictionary<string, double>> FeatureLogProbs,
        Dictionary<string, double> UnseenLogProbs,
        int SeedSampleCount,
        int UserFeedbackCount,
        double CrossValAccuracy,
        double CrossValMacroF1,
        DateTime TrainedAtUtc);

    public TrainedModel Train(IReadOnlyList<MlFeedbackSample> userFeedback, DateTime trainedAtUtc)
    {
        var samples = new List<(string Label, string Text, double Weight)>(SeedCorpus.Length + userFeedback.Count);
        foreach (var (label, text) in SeedCorpus)
            samples.Add((label, text, 1.0));

        var validFeedback = 0;
        foreach (var fb in userFeedback)
        {
            var normalizedLabel = NormalizeLabel(fb.CorrectedLabel);
            if (normalizedLabel is null || string.IsNullOrWhiteSpace(fb.Text)) continue;
            // User corrections receive 3x sample weight so active learning adapts immediately.
            samples.Add((normalizedLabel, fb.Text.Trim(), 3.0));
            validFeedback++;
        }

        var (accuracy, macroF1) = EvaluateKFold(samples, folds: 5);
        var model = FitNaiveBayes(samples);

        return new TrainedModel(
            model.ClassLogPriors,
            model.FeatureLogProbs,
            model.UnseenLogProbs,
            SeedCorpus.Length,
            validFeedback,
            Math.Round(accuracy, 3),
            Math.Round(macroF1, 3),
            trainedAtUtc);
    }

    public EmotionPrediction Predict(TrainedModel model, string text)
    {
        var clean = text?.Trim() ?? string.Empty;
        if (clean.Length == 0)
        {
            var calm = Directives["calm"];
            return new EmotionPrediction(
                string.Empty,
                "calm",
                0.5,
                calm.BaseEnergy,
                calm.Expression,
                calm.CameraMotion,
                calm.SfxMood,
                calm.TtsStyle,
                [.. Labels.Select(l => new EmotionProbability(l, l == "calm" ? 1.0 : 0.0))]);
        }

        var feats = BilingualStudioText.ExtractFeatures(clean, includeConcepts: true);
        var logits = new double[Labels.Count];

        for (var i = 0; i < Labels.Count; i++)
        {
            var label = Labels[i];
            var score = model.ClassLogPriors[label];
            var probs = model.FeatureLogProbs[label];
            var unseen = model.UnseenLogProbs[label];

            foreach (var (feat, w) in feats)
                score += w * (probs.TryGetValue(feat, out var lp) ? lp : unseen);

            // Length-dampen logits slightly so long paragraphs don't collapse probabilities to 1.000/0.000.
            var norm = Math.Max(1.0, Math.Sqrt(Math.Max(1, feats.Count) / 6.0));
            logits[i] = score / norm;
        }

        var probsArr = MlMath.Softmax(logits);
        var bestIdx = 0;
        for (var i = 1; i < probsArr.Length; i++)
            if (probsArr[i] > probsArr[bestIdx]) bestIdx = i;

        var bestLabel = Labels[bestIdx];
        var confidence = Math.Round(probsArr[bestIdx], 3);
        var directive = Directives[bestLabel];

        // Dynamic energy blends base emotion energy with punctuation/caps intensity.
        var exclBoost = Math.Min(0.12, clean.Count(c => c == '!') * 0.04);
        var energy = Math.Round(Math.Clamp(directive.BaseEnergy * (0.75 + 0.25 * confidence) + exclBoost, 0.1, 1.0), 2);

        var distribution = Labels
            .Select((l, idx) => new EmotionProbability(l, Math.Round(probsArr[idx], 3)))
            .OrderByDescending(p => p.Probability)
            .ToList();

        return new EmotionPrediction(
            clean,
            bestLabel,
            confidence,
            energy,
            directive.Expression,
            directive.CameraMotion,
            directive.SfxMood,
            directive.TtsStyle,
            distribution);
    }

    public static string? NormalizeLabel(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var trimmed = raw.Trim().ToLowerInvariant();
        return Labels.FirstOrDefault(l => string.Equals(l, trimmed, StringComparison.OrdinalIgnoreCase));
    }

    private sealed record FittedNb(
        Dictionary<string, double> ClassLogPriors,
        Dictionary<string, Dictionary<string, double>> FeatureLogProbs,
        Dictionary<string, double> UnseenLogProbs);

    private static FittedNb FitNaiveBayes(IReadOnlyList<(string Label, string Text, double Weight)> samples)
    {
        const double alpha = 0.35; // Lidstone smoothing tuned for word + char n-gram + concept features
        var classWeights = new Dictionary<string, double>(StringComparer.Ordinal);
        var featCounts = new Dictionary<string, Dictionary<string, double>>(StringComparer.Ordinal);
        var classTotalFeatWeight = new Dictionary<string, double>(StringComparer.Ordinal);
        var vocab = new HashSet<string>(StringComparer.Ordinal);

        foreach (var label in Labels)
        {
            classWeights[label] = 0;
            featCounts[label] = new Dictionary<string, double>(StringComparer.Ordinal);
            classTotalFeatWeight[label] = 0;
        }

        double totalSampleWeight = 0;
        foreach (var (label, text, sampleWeight) in samples)
        {
            if (!featCounts.TryGetValue(label, out var map)) continue;
            classWeights[label] += sampleWeight;
            totalSampleWeight += sampleWeight;

            foreach (var (feat, fw) in BilingualStudioText.ExtractFeatures(text, includeConcepts: true))
            {
                vocab.Add(feat);
                var delta = fw * sampleWeight;
                map[feat] = map.TryGetValue(feat, out var prev) ? prev + delta : delta;
                classTotalFeatWeight[label] += delta;
            }
        }

        var vocabSize = Math.Max(1, vocab.Count);
        var classLogPriors = new Dictionary<string, double>(StringComparer.Ordinal);
        var featureLogProbs = new Dictionary<string, Dictionary<string, double>>(StringComparer.Ordinal);
        var unseenLogProbs = new Dictionary<string, double>(StringComparer.Ordinal);

        foreach (var label in Labels)
        {
            classLogPriors[label] = Math.Log((classWeights[label] + 1.0) / (totalSampleWeight + Labels.Count));
            var denom = classTotalFeatWeight[label] + alpha * vocabSize;
            unseenLogProbs[label] = Math.Log(alpha / denom);

            var logMap = new Dictionary<string, double>(featCounts[label].Count, StringComparer.Ordinal);
            foreach (var (feat, count) in featCounts[label])
                logMap[feat] = Math.Log((count + alpha) / denom);

            featureLogProbs[label] = logMap;
        }

        return new FittedNb(classLogPriors, featureLogProbs, unseenLogProbs);
    }

    private static (double Accuracy, double MacroF1) EvaluateKFold(
        IReadOnlyList<(string Label, string Text, double Weight)> samples,
        int folds)
    {
        if (samples.Count < folds * 2) return (0, 0);

        var tp = Labels.ToDictionary(l => l, _ => 0, StringComparer.Ordinal);
        var fp = Labels.ToDictionary(l => l, _ => 0, StringComparer.Ordinal);
        var fn = Labels.ToDictionary(l => l, _ => 0, StringComparer.Ordinal);
        var correct = 0;
        var total = 0;

        for (var fold = 0; fold < folds; fold++)
        {
            var train = new List<(string Label, string Text, double Weight)>();
            var val = new List<(string Label, string Text, double Weight)>();

            for (var i = 0; i < samples.Count; i++)
            {
                if (i % folds == fold) val.Add(samples[i]);
                else train.Add(samples[i]);
            }

            var fitted = FitNaiveBayes(train);
            var temp = new TrainedModel(
                fitted.ClassLogPriors, fitted.FeatureLogProbs, fitted.UnseenLogProbs,
                0, 0, 0, 0, DateTime.UtcNow);

            foreach (var item in val)
            {
                var pred = PredictQuick(temp, item.Text);
                total++;
                if (string.Equals(pred, item.Label, StringComparison.Ordinal))
                {
                    correct++;
                    tp[item.Label]++;
                }
                else
                {
                    fp[pred]++;
                    fn[item.Label]++;
                }
            }
        }

        var accuracy = total > 0 ? (double)correct / total : 0;
        double f1Sum = 0;
        foreach (var label in Labels)
        {
            var denom = 2 * tp[label] + fp[label] + fn[label];
            f1Sum += denom > 0 ? (2.0 * tp[label]) / denom : 0;
        }
        return (accuracy, f1Sum / Labels.Count);
    }

    private static string PredictQuick(TrainedModel model, string text)
    {
        var feats = BilingualStudioText.ExtractFeatures(text, includeConcepts: true);
        var bestLabel = Labels[0];
        var bestScore = double.NegativeInfinity;

        foreach (var label in Labels)
        {
            var score = model.ClassLogPriors[label];
            var probs = model.FeatureLogProbs[label];
            var unseen = model.UnseenLogProbs[label];
            foreach (var (feat, w) in feats)
                score += w * (probs.TryGetValue(feat, out var lp) ? lp : unseen);

            if (score > bestScore)
            {
                bestScore = score;
                bestLabel = label;
            }
        }
        return bestLabel;
    }
}
