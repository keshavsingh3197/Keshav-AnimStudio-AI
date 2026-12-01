using AnimStudio.Domain.Automation;

namespace AnimStudio.Application.Automation;

/// <summary>
/// Curated, scripture-cited daily story episodes rotating across Shiv, Hanuman, Vishnu, Ram,
/// and Bhagavad Gita / Krishna — designed with YugantaraStudios-style curiosity hooks, multi-scene
/// visual cues, and both Short (9:16) and Full-Story (16:9) scripts when upstream feeds pause.
/// </summary>
public sealed record DailyGranthKathaEntry(
    string DeityKey,
    string DeityHindi,
    string DeityEnglish,
    string GranthSource,
    string TitleHindi,
    string ShortTitleHindi,
    string SpeakerA,
    string SpeakerB,
    string HookHindi,
    string StorySummaryHindi,
    string ShortBodyScriptHindi,
    string LongBodyScriptHindi,
    string MoralHindi,
    string Mantra,
    string VisualPrompt);

public static class DailyGranthKathaCatalog
{
    public static readonly IReadOnlyList<DailyGranthKathaEntry> Entries =
    [
        new(
            DeityKey: "shiv",
            DeityHindi: "भगवान शिव",
            DeityEnglish: "Lord Shiva",
            GranthSource: "श्रीमद्भागवत महापुराण (८.७) एवं शिव महापुराण",
            TitleHindi: "जब हलाहल विष से जल उठे देवता, तो महादेव ने उसे कंठ में क्यों रोका? | शिव पुराण कथा",
            ShortTitleHindi: "क्यों महादेव ने विष पीकर भी कंठ से नीचे नहीं उतरने दिया? | शिव पुराण #shorts",
            SpeakerA: "भगवान शिव",
            SpeakerB: "माता पार्वती",
            HookHindi: "क्या आप जानते हैं — समुद्र मंथन में निकले कालकूट विष को महादेव ने न निगला, न उगला, बल्कि कंठ में ही क्यों रोक लिया?",
            StorySummaryHindi: "समुद्र मंथन के समय जब भयंकर हलाहल विष की ज्वाला से तीनों लोक जलने लगे, तब सभी देवता भयभीत होकर कैलाश पहुंचे। जगत कल्याण हेतु महादेव ने वह संपूर्ण विष अपनी अंजलि में लेकर कंठ में धारण कर लिया और नीलकंठ कहलाए।",
            ShortBodyScriptHindi: """
                [SCENE]: temple | night | glowing | IMAGE: sacred snow-clad Mount Kailash shrine at night with glowing blue crescent aura, brass diyas and trident
                [CAST]: भगवान शिव | divine | sacred ash skin, crescent moon jata, snake necklace, gold trishul
                [CAST]: माता पार्वती | nobleWoman | crimson silk saree, golden ornaments
                [सूत्रधार]: (waving, wide) क्या आप जानते हैं — समुद्र मंथन का भयंकर हलाहल विष पीकर भी भगवान शिव ने उसे कंठ से नीचे क्यों नहीं उतरने दिया?
                [माता पार्वती]: (surprised, praying, closeUpSpeaker) हे नाथ! संपूर्ण ब्रह्मांड इस विष की ज्वाला से काँप रहा है — पर आपने इसे हृदय तक जाने से क्यों रोक लिया?
                [भगवान शिव]: (proud, trishul, twoShot) हे देवी! मेरे हृदय में सदा प्रभु श्रीहरि और समस्त प्राणी वास करते हैं। यदि विष नीचे जाता तो सृष्टि संकट में पड़ती, और उगलता तो देवता भस्म हो जाते!
                [सूत्रधार]: (praying, diya, wide) यही शिव तत्व है — संसार के कष्ट रूपी विष को स्वयं रोक लेना और जगत को अमृत प्रदान करना। ॐ नमः शिवाय!
                """,
            LongBodyScriptHindi: """
                [SCENE]: himalaya | dawn | glowing | IMAGE: majestic golden sunrise behind snowy Mount Kailash with warm mist and glowing trident monument
                [CAST]: भगवान शिव | divine | sacred ash skin, crescent moon jata, snake necklace, gold trishul
                [CAST]: माता पार्वती | nobleWoman | crimson silk saree, golden crown
                [CAST]: देवर्षि नारद मुनि | sage | saffron dhoti, wooden veena
                [सूत्रधार]: (waving, wide) आज शिव महापुराण और श्रीमद्भागवतम का वह गूढ़ प्रसंग सुनें जिसने महादेव को 'नीलकंठ' बनाया — जब अमृत से पहले विष प्रकट हुआ।
                [देवर्षि नारद मुनि]: (surprised, praying) हे कैलाशपति! समुद्र मंथन से लक्ष्मी और कौस्तुभ से भी पहले भयानक हलाहल विष निकला है — देवता और असुर दोनों प्राण बचाने भाग रहे हैं!
                [भगवान शिव]: (calm, pointing, twoShot) नारद, जब समाज पर संकट आए और सब पीछे हट जाएं, तब मौन तपस्वी का धर्म होता है कि वह आगे बढ़कर भार स्वयं उठाए।
                [SCENE]: river ghat | sunset | fierce | IMAGE: churning dark ocean waves under dramatic crimson-amber dusk clouds with golden light rays
                [सूत्रधार]: (walking) देवाधिदेव महादेव स्वयं मंथन तट पर पधारे, अंजलि में अग्नि समान दहकता हलाहल विष समेटा और बिना एक क्षण हिचके मुख में रख लिया।
                [माता पार्वती]: (surprised, praying, closeUpSpeaker) हे करुणानिधान! विष पीने के बाद भी आपने उसे कंठ के भीतर ही क्यों थाम लिया? आपका कंठ नीला पड़ रहा है!
                [भगवान शिव]: (blessing, trishul, closeUpSpeaker) हे पार्वती! मेरे हृदय में जगत के समस्त जीवों का निवास है। विष यदि नीचे उतरता तो मेरे हृदय में बसे प्राणियों को कष्ट होता। कर्तव्य का अर्थ है — कटुता स्वयं सह लेना, पर करुणा बाहर फैलाना।
                [देवर्षि नारद मुनि]: (praying, happy) धन्य हैं नीलकंठ महादेव! आपने विष का घूँट रोककर संसार को जीवित रखा — इसी से देवताओं को अमृत प्राप्त हुआ।
                [सूत्रधार]: (praying, wide) जीवन सूत्र: जीवन में जब अपमान या कठिन परिस्थिति रूपी विष मिले, तो उसे कंठ तक रोककर शांति में बदल देना ही सच्ची शिव भक्ति है।
                """,
            MoralHindi: "कठिनाई और कटुता को धैर्य से सहकर समाज को शांति देना ही सच्चा शिव-तत्व है।",
            Mantra: "ॐ नमः शिवाय",
            VisualPrompt: "serene cinematic Lord Shiva on snowy Mount Kailash at twilight holding glowing golden trishul, luminous blue neelkanth throat glow, warm brass lamps"),

        new(
            DeityKey: "hanuman",
            DeityHindi: "भक्त हनुमान",
            DeityEnglish: "Lord Hanuman",
            GranthSource: "वाल्मीकि रामायण (सुन्दरकाण्ड १) एवं रामचरितमानस",
            TitleHindi: "सोए हुए बल को जामवंत ने कैसे जगाया? हनुमान जी की १०० योजन छलांग का रहस्य",
            ShortTitleHindi: "जामवंत के एक वाक्य ने हनुमान जी को असंभव छलांग कैसे दिलाई? | सुन्दरकाण्ड #shorts",
            SpeakerA: "भक्त हनुमान",
            SpeakerB: "जामवंत",
            HookHindi: "पवनपुत्र हनुमान स्वयं अपने अनंत बल को भूलकर चुपचाप समुद्र तट पर क्यों बैठे थे?",
            StorySummaryHindi: "माता सीता की खोज में वानर सेना सौ योजन विशाल समुद्र देखकर निराश हो गई। तब वयोवृद्ध जामवंत ने हनुमान जी को उनके बचपन का सूर्य-ग्रस प्रसंग स्मरण कराते हुए कहा — 'कहई रीछपति सुनु हनुमाना, का चुप साधि रहेहु बलवाना!'",
            ShortBodyScriptHindi: """
                [SCENE]: river ghat | dawn | luminous | IMAGE: golden sunrise over roaring ancient southern ocean cliffs with sacred saffron flag and warm rays
                [CAST]: भक्त हनुमान | warrior | deep saffron dhoti, gold gada mace, muscular luminous glow
                [CAST]: जामवंत | sage | earthy brown robe, silver beard, wise calming gesture
                [सूत्रधार]: (waving, wide) जब पूरी वानर सेना सौ योजन विशाल समुद्र देखकर थककर बैठ गई — तब स्वयं महाबली हनुमान जी चुप क्यों थे?
                [जामवंत]: (pointing, proud, closeUpSpeaker) सुनु हनुमाना! का चुप साधि रहेहु बलवाना? पवन तनय बल पवन समाना! तुम्हारे बिना यह सागर कोई नहीं लांघ सकता!
                [भक्त हनुमान]: (proud, gada, lowDramatic) हे तात, आपने मुझे मेरा कर्तव्य याद दिला दिया! जय श्रीराम — अब लंका की ओर यह छलांग कोई नहीं रोक सकता!
                [सूत्रधार]: (celebrate, wide) जब जीवन में निराशा घेरे, तो अपने भीतर की सोई शक्ति को राम नाम से जगाइए। जय बजरंगबली!
                """,
            LongBodyScriptHindi: """
                [SCENE]: river ghat | sunset | dramatic | IMAGE: rugged southern Mahendragiri sea cliffs at fiery sunset overlooking boundless churning ocean waves
                [CAST]: भक्त हनुमान | warrior | saffron silk dhoti, golden heavy gada mace, radiant crown headband
                [CAST]: जामवंत | sage | earthy wool drape, wooden staff, wise glowing expression
                [सूत्रधार]: (waving, wide) वाल्मीकि रामायण के सुन्दरकाण्ड का सबसे प्रेरक क्षण — जब लक्ष्य सामने था, रास्ता सौ योजन गहरा था, और सबके हौसले टूट रहे थे।
                [जामवंत]: (walking, pointing) पूरी वानर सेना सौ योजन समुद्र के सामने हार मान रही है — पर हे मारुतिनंदन, तुम एक कोने में मौन क्यों बैठे हो?
                [भक्त हनुमान]: (calm, praying) ऋषिवर, बचपन के ऋषि-शाप के कारण मुझे अपने ही बल का भान नहीं रहता जब तक कोई सच्चा गुरु स्मरण न कराए।
                [SCENE]: himalaya | dawn | radiant | IMAGE: towering stone mountain peak sunlit by golden dawn above sea mist and glowing clouds
                [जामवंत]: (proud, waving, closeUpSpeaker) तो आज सुनो वीर! तुमने बाल्यकाल में सूर्य को पका फल समझकर आकाश में छलांग लगा दी थी! 'का चुप साधि रहेहु बलवाना' — उठो और पवन वेग से पर्वत शिखर पर चढ़ो!
                [भक्त हनुमान]: (proud, gada, crashPunch) जामवंत जी के वचन सुनते ही हनुमान जी का शरीर स्वर्ण पर्वत समान विशाल हो गया — हृदय में केवल एक ध्वनि गूँजी: जय श्रीराम!
                [सूत्रधार]: (celebrate, wide) महेंद्रगिरि पर्वत से पवनपुत्र ने गर्जना की, समुद्र के विघ्नों को पार किया और लंका में माता सीता को श्रीराम की मुद्रिका का संबल दिया।
                [सूत्रधार]: (praying) सीख: मनुष्य कमजोर नहीं होता, वह केवल अपने भीतर के संकल्प को भूल जाता है — सही मार्गदर्शन और राम नाम असंभव को भी पार करा देता है।
                """,
            MoralHindi: "अपनी भीतर सोई शक्ति पर विश्वास और सच्चे संकल्प से हर विशाल बाधा छोटी पड़ जाती है।",
            Mantra: "ॐ हं हनुमते नमः",
            VisualPrompt: "radiant heroic Veer Hanuman standing atop sunlit Mahendragiri cliff overlooking golden sea holding gold gada mace in divine morning rays"),

        new(
            DeityKey: "vishnu",
            DeityHindi: "भगवान विष्णु",
            DeityEnglish: "Lord Vishnu",
            GranthSource: "श्रीमद्भागवत महापुराण (८.२-४) — गजेन्द्र मोक्ष",
            TitleHindi: "जब सबने साथ छोड़ दिया, तो गजेन्द्र की एक पुकार पर नंगे पांव क्यों दौड़े भगवान विष्णु?",
            ShortTitleHindi: "गजेन्द्र के एक कमल और पुकार पर नंगे पांव क्यों भागे भगवान विष्णु? #shorts",
            SpeakerA: "भगवान विष्णु",
            SpeakerB: "गजेन्द्र",
            HookHindi: "एक हाथी जब मृत्यु के मुंह में था, तब उसके परिवार ने हाथ क्यों छोड़ा और किस पुकार पर गरुड़ छोड़ दौड़े श्रीहरि?",
            StorySummaryHindi: "त्रिकूट पर्वत के सरोवर में मकर द्वारा पकड़े जाने पर गजेन्द्र हजारों वर्ष लड़ा। जब अपने बल और परिवार का सहारा टूट गया, तब उसने सूंड में कमल उठाकर सच्चे मन से 'नारायण' पुकारा — और भगवान विष्णु नंगे पांव सुदर्शन लेकर प्रकट हो गए।",
            ShortBodyScriptHindi: """
                [SCENE]: forest ashram | sunset | intense | IMAGE: mystic lotus lake surrounded by dark jungle mist and golden lotus flower glowing in warm twilight
                [CAST]: भगवान विष्णु | divine | bright pitambara silk, azure skin, spinning gold sudarshana chakra
                [CAST]: गजेन्द्र | scholar | earthy royal grey drape, humble praying posture
                [सूत्रधार]: (waving, wide) जब सरोवर में मकर ने गजेन्द्र का पैर जकड़ लिया और अपने परिवार ने भी साथ छोड़ दिया — तब गजेन्द्र ने किसे पुकारा?
                [गजेन्द्र]: (surprised, praying, lotus, closeUpSpeaker) हे नारायण! मेरा शरीर का बल समाप्त हो चुका — अब इस अंतिम कमल के साथ मैं पूर्ण शरणागत हूँ, मेरी रक्षा करो प्रभु!
                [भगवान विष्णु]: (blessing, chakra, crashPunch) भक्त की सच्ची पुकार सुनकर वैकुंठ में भी श्रीहरि शांत नहीं बैठ सकते — सुदर्शन चक्र, तमस का संहार करो!
                [सूत्रधार]: (praying, wide) जब अहंकार झुकता है और सच्ची शरण आती है, तब ईश्वर स्वयं मार्ग बनाते हैं। ॐ नमो भगवते वासुदेवाय!
                """,
            LongBodyScriptHindi: """
                [SCENE]: river ghat | dawn | luminous | IMAGE: serene mountain lotus lake at त्रिकूट mountain with lotus blooms and golden light rays through ancient forest
                [CAST]: भगवान विष्णु | divine | bright azure skin, golden pitambara robe, glittering crown, sudarshana chakra
                [CAST]: गजेन्द्र | scholar | warm grey-brown attire, folded hands
                [सूत्रधार]: (waving, wide) श्रीमद्भागवतम के अष्टम स्कंध की गजेन्द्र मोक्ष कथा हमें सिखाती है कि अपने बल के अभिमान और ईश्वर शरणागति में क्या अंतर है।
                [गजेन्द्र]: (proud, walking) वन का सबसे बलवान गजराज अपने परिवार के साथ सरोवर में क्रीड़ा कर रहा था — किंतु जल के भीतर छिपे प्रबल मकर ने उसका पैर जकड़ लिया।
                [सूत्रधार]: (serious) वर्षों तक गजेन्द्र अपने बाहुबल से खींचता रहा। कुटुंब ने कोशिश की, पर समय के साथ सब थककर दूर हटते गए। जब सांस टूटने लगी, तब गजेन्द्र को पूर्वजन्म की भक्ति स्मरण आई।
                [गजेन्द्र]: (praying, lotus, closeUpSpeaker) न तो मेरा बल बचा है, न सांसारिक सहारे — हे आदिपुरूष अखिल ब्रह्मांड नायक श्रीहरि, मैं अहंकार त्याग कर केवल आपकी शरण लेता हूँ!
                [SCENE]: palace court | sunset | radiant | IMAGE: golden luminous Vaikuntha sky parting with crimson-gold clouds as Sudarshana Chakra flashes across twilight
                [भगवान विष्णु]: (proud, chakra, lowDramatic) जैसे ही आर्तनाद वैकुंठ पहुंचा, श्रीहरि नंगे पांव गरुड़ पर आरूढ़ होकर पलक झपकते सरोवर तट पर पधारे और सुदर्शन चक्र से संकट का नाश किया!
                [सूत्रधार]: (blessing, diya, wide) शिक्षा: जब तक हम अपने अहंकार से लड़ते हैं, परीक्षा चलती है; जिस क्षण सच्चे मन से ईश्वर को समर्पित होते हैं, संकट स्वयं मोक्ष बन जाता है।
                """,
            MoralHindi: "अहंकार त्यागकर सच्ची शरणागति अपनाने वाले भक्त की पुकार पर भगवान तुरंत सहायक बनते हैं।",
            Mantra: "ॐ नमो भगवते वासुदेवाय",
            VisualPrompt: "radiant four-armed Lord Vishnu descending from golden Vaikuntha sky with luminous lotus and spinning golden chakra over tranquil twilight lake"),

        new(
            DeityKey: "geeta",
            DeityHindi: "भगवान श्रीकृष्ण (श्रीमद्भगवद्गीता)",
            DeityEnglish: "Shri Krishna (Bhagavad Gita)",
            GranthSource: "श्रीमद्भगवद्गीता (अध्याय २, श्लोक ४७)",
            TitleHindi: "जब सबसे बड़ा योद्धा अर्जुन युद्ध से पीछे हटने लगा — गीता का वह १ श्लोक जिसने सब बदल दिया",
            ShortTitleHindi: "अर्जुन जब हथियार रखकर रोने लगा, तो श्रीकृष्ण ने गीता में क्या कहा? #shorts",
            SpeakerA: "भगवान श्रीकृष्ण",
            SpeakerB: "अर्जुन",
            HookHindi: "तीनों लोकों के सर्वश्रेष्ठ धनुर्धर अर्जुन के हाथ से कुरुक्षेत्र में गांडीव धनुष क्यों छूट गया?",
            StorySummaryHindi: "कुरुक्षेत्र में अपने ही गुरुजनों और संबंधियों को सामने देख अर्जुन मोह और भय से काँप उठे। तब सारथी श्रीकृष्ण ने उन्हें निष्काम कर्मयोग का उपदेश दिया — 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन'।",
            ShortBodyScriptHindi: """
                [SCENE]: battlefield | dawn | dramatic | IMAGE: golden misty Kurukshetra sunrise behind an ornate bronze chariot wheel, saffron flags and silent horizon
                [CAST]: भगवान श्रीकृष्ण | divine | azure skin, golden pitambara silk, peacock feather mukut crown
                [CAST]: अर्जुन | warrior | crimson-gold warrior armor, bow
                [सूत्रधार]: (waving, wide) दुनिया के सबसे अजेय धनुर्धर अर्जुन ने कुरुक्षेत्र के बीच अपना गांडीव धनुष क्यों रख दिया?
                [अर्जुन]: (sad, praying, bow, closeUpSpeaker) हे माधव! अपनों पर बाण चलाकर मिला राज्य भी किस काम का? मेरा मन और हाथ दोनों काँप रहे हैं, मैं युद्ध नहीं करूँगा!
                [भगवान श्रीकृष्ण]: (blessing, chakra, lowDramatic) हे पार्थ! कायरता त्याग — तेरा अधिकार केवल निष्काम कर्म करने पर है, फल की चिंता पर नहीं! 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन'!
                [सूत्रधार]: (proud, wide) जब डर और परिणाम की चिंता रोक ले, तो गीता याद करें — अपना सर्वश्रेष्ठ कर्म कीजिए, परिणाम ईश्वर पर छोड़ दीजिए। जय श्रीकृष्ण!
                """,
            LongBodyScriptHindi: """
                [SCENE]: battlefield | dawn | luminous | IMAGE: vast epic Kurukshetra plains bathed in crimson dawn rays with ancient royal chariot silhouette and war banners
                [CAST]: भगवान श्रीकृष्ण | divine | deep azure skin, radiant golden pitambara silk, peacock crown
                [CAST]: अर्जुन | warrior | noble warrior crimson tunic, golden shoulder armor, bow
                [सूत्रधार]: (waving, wide) आज श्रीमद्भगवद्गीता के दूसरे अध्याय की वह अमर संवाद कथा सुनें — जो हर तनाव, हार के डर और दुविधा में इंसान को संभालती है।
                [अर्जुन]: (sad, bow, closeUpSpeaker) हे केशव, सामने गुरु द्रोण और पितामह भीष्म खड़े हैं। इनके विरुद्ध जीतकर भी मेरे हाथ में क्या सुख आएगा? इस मोह ने मेरी बुद्धि हर ली है।
                [भगवान श्रीकृष्ण]: (calm, waving, twoShot) पार्थ, तुम ज्ञानी जैसी बातें तो कर रहे हो, पर शोक उस विषय का कर रहे हो जो सत्य ही नहीं। आत्मा न कभी मरती है, न कोई इसे काट सकता है।
                [SCENE]: cosmos | night | radiant | IMAGE: cosmic swirling golden stars and celestial mandala wheel illuminated inside peaceful dark sky
                [अर्जुन]: (surprised, praying) हे भगवान! तब जीवन में मैं तय कैसे करूँ कि सही मार्ग क्या है, और असफलता के डर से कैसे निकलूँ?
                [भगवान श्रीकृष्ण]: (proud, blessing, closeUpSpeaker) सुनो अर्जुन! 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन' — अपना पूरा ध्यान और परिश्रम वर्तमान कर्म में लगाओ। परिणाम की घबराहट ही व्यक्ति को कमजोर करती है। जो समभाव से कर्तव्य निभाता है, वही अजेय बनता है।
                [अर्जुन]: (proud, bow) नष्टो मोहः स्मृतिर्लब्धा! हे माधव, मेरा सारा भ्रम दूर हो गया — अब मैं पूर्ण निष्ठा से अपना धर्म निभाऊँगा।
                [सूत्रधार]: (praying, wide) गीता का संदेश: परीक्षा, करियर या संकट में फल की चिंता छोड़कर आज के कर्म को पूजा बना लें — विजय निश्चित होगी।
                """,
            MoralHindi: "फल की चिंता छोड़कर पूर्ण निष्ठा से अपना कर्तव्य निभाना ही गीता का सर्वोच्च कर्मयोग है।",
            Mantra: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन",
            VisualPrompt: "divine Lord Krishna guiding warrior Arjuna beside golden chariot at sacred Kurukshetra dawn under luminous rays, expressive classical Indian art"),

        new(
            DeityKey: "ram",
            DeityHindi: "प्रभु श्री राम",
            DeityEnglish: "Prabhu Shri Ram",
            GranthSource: "वाल्मीकि रामायण एवं श्रीरामचरितमानस (अरण्यकाण्ड ३४-३५)",
            TitleHindi: "सब ऋषि-मुनियों के आश्रम छोड़, श्रीराम सीधे शबरी की कुटिया में क्यों गए? | रामायण कथा",
            ShortTitleHindi: "बड़े-बड़े महल छोड़ प्रभु श्रीराम शबरी के जूठे बेर खाने क्यों आए? | रामायण #shorts",
            SpeakerA: "प्रभु श्री राम",
            SpeakerB: "माता शबरी",
            HookHindi: "सोने के सिंहासन और बड़े ऋषियों को छोड़कर, मर्यादा पुरुषोत्तम श्रीराम भिल्लनी शबरी के द्वार पैदल क्यों चलकर आए?",
            StorySummaryHindi: "गुरु मतंग ऋषि के वचन पर विश्वास करके माता शबरी वर्षों तक आश्रम बुहारती और मीठे बेर चुनती रहीं। जाति, कुल और धन से परे केवल निश्छल प्रेम देखकर प्रभु श्रीराम स्वयं शबरी के आश्रम पधारे और जूठे बेर प्रेम से खाए।",
            ShortBodyScriptHindi: """
                [SCENE]: forest ashram | dawn | serene | IMAGE: peaceful sunlit Dandakaranya forest hut beneath banyan trees with wildflower path and terracotta vessels
                [CAST]: प्रभु श्री राम | divine | noble saffron-gold tunic, serene calm smile, golden bow
                [CAST]: माता शबरी | nobleWoman | simple earthy ochre cotton saree, white hair bun, loving folded hands
                [सूत्रधार]: (waving, wide) लाखों ऋषि तप कर रहे थे — फिर भी प्रभु श्रीराम सीता की खोज में सबसे पहले शबरी की कुटिया में क्यों पहुंचे?
                [माता शबरी]: (praying, bowl, closeUpSpeaker) हे रघुनाथ! मैं तो दीन-हीन नारी हूँ, न वेद जानती हूँ न पूजा विधि — केवल रोज़ पगडंडी साफ करके आपके मीठे बेर रखती थी!
                [प्रभु श्री राम]: (blessing, happy, twoShot) शबरी माँ! मैं केवल एक ही संबंध मानता हूँ — वह है सच्चा प्रेम और भक्ति का नाता! ये मीठे बेर अमृत से भी श्रेष्ठ हैं!
                [सूत्रधार]: (praying, wide) ईश्वर पद या धन नहीं, केवल निश्छल हृदय और धैर्य देखते हैं। जय सिया राम!
                """,
            LongBodyScriptHindi: """
                [SCENE]: forest ashram | dawn | radiant | IMAGE: morning sunbeams filtering onto a neat leaf-strewn hermitage path in Dandakaranya woods with earthen diya
                [CAST]: प्रभु श्री राम | divine | regal serene blue-saffron attire, golden bow and quiver
                [CAST]: माता शबरी | nobleWoman | humble earthy ochre saree, folded hands, radiant devotion
                [सूत्रधार]: (waving, wide) अरण्यकाण्ड का यह प्रसंग हमें सिखाता है कि भगवान को बड़े-बड़े आडंबर नहीं, बल्कि बरसों का निश्छल इंतज़ार बांध लेता है।
                [माता शबरी]: (walking, calm) जब गुरु मतंग ऋषि ने कहा था कि एक दिन स्वयं दशरथनंदन श्रीराम तुम्हारी कुटिया में आएंगे — तब से वृद्ध शबरी हर सुबह रास्ता बुहारती और चख-चखकर केवल मीठे बेर बचाती।
                [प्रभु श्री राम]: (walking, blessing, twoShot) माता शबरी! आपके इस आश्रम की पगडंडी पर वर्षों की प्रतीक्षा और प्रेम की सुगंध बसी है। आज लक्ष्मण और मैं आपके अतिथि हैं।
                [माता शबरी]: (surprised, praying, closeUpSpeaker) हे करुणासागर! मेरी वाणी काँप रही है — मुझ जैसी साधारण वृद्धा की स्तुति करने के लिए मेरे पास शब्द नहीं हैं!
                [प्रभु श्री राम]: (happy, blessing, closeUpSpeaker) कहि रघुपति सुनु भामिनि बाता — मानहुँ एक भगति कर नाता! माँ, जाति, कुल, धन सब व्यर्थ हैं यदि हृदय में प्रेम न हो। आज मैं तुम्हें नवधा भक्ति का परम ज्ञान सुनाता हूँ।
                [सूत्रधार]: (praying, wide) शबरी के हाथों से दिए गए सरल प्रेम-भरे बेर प्रभु श्रीराम ने बड़े आनंद से ग्रहण किए।
                [सूत्रधार]: (blessing) रामायण की सीख: छोटा या बड़ा व्यक्ति स्थान से नहीं, मन के सच्चे भाव से होता है। भक्ति में केवल पवित्र हृदय चाहिए।
                """,
            MoralHindi: "ईश्वर पद, धन या बाहरी आडंबर नहीं — केवल निश्छल प्रेम, विश्वास और प्रतीक्षा स्वीकार करते हैं।",
            Mantra: "श्री राम जय राम जय जय राम",
            VisualPrompt: "serene compassionate Prabhu Shri Ram with golden bow visiting humble elderly Sabari outside sunlit forest ashram hut in golden dawn light")
    ];

    /// <summary>
    /// Selects a daily rotating story covering Shiv, Hanuman, Vishnu, Gita (Krishna), and Ram,
    /// offset cleanly between Short (9:16) and Long (16:9) rules so same-day uploads tell distinct stories.
    /// </summary>
    public static DailyGranthKathaEntry SelectForRule(string? deityFocus, string dateKey, bool isShort)
    {
        var rawFocus = (deityFocus ?? string.Empty).Trim().ToLowerInvariant();
        var normalized = rawFocus switch
        {
            "vishnu" or "narayan" or "hari" => "vishnu",
            "geeta" or "gita" or "bhagavadgita" or "bhagavad-gita" or "arjun" => "geeta",
            _ => DevotionalPrarthanaCatalog.NormalizeDeityFocus(deityFocus)
        };
        if (normalized == "krishna") normalized = "geeta";

        IReadOnlyList<DailyGranthKathaEntry> pool = normalized switch
        {
            "shiv" or "hanuman" or "vishnu" or "ram" or "geeta"
                => [.. Entries.Where(e => string.Equals(e.DeityKey, normalized, StringComparison.OrdinalIgnoreCase))],
            _ => Entries
        };
        if (pool.Count == 0) pool = Entries;

        var dayIndex = DateOnly.TryParse(dateKey, out var parsed)
            ? parsed.DayOfYear + parsed.Year * 3
            : Math.Abs((dateKey ?? string.Empty).GetHashCode(StringComparison.Ordinal));
        var offset = isShort ? 2 : 0; // guarantees distinct scripture story between same-day Short & Long video!
        return pool[Math.Abs(dayIndex + offset) % pool.Count];
    }
}
