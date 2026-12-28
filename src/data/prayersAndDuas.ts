export interface PrayerOrDuaItem {
  id: string;
  category: 'dua' | 'sure';
  title: string;
  arabic: string;
  reading: string;
  meaning: string;
}

export const PRAYERS_AND_DUAS: PrayerOrDuaItem[] = [
  // ---------- Namaz Duaları ----------
  {
    id: 'subhaneke',
    category: 'dua',
    title: 'Sübhaneke Duası',
    arabic: 'سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالٰى جَدُّكَ (وَجَلَّ ثَنَاؤُكَ) وَلَا إِلٰهَ غَيْرُكَ',
    reading: 'Sübhânekellâhümme ve bi hamdik ve tebârekesmük ve teâlâ ceddük (ve celle senâük) ve lâ ilâhe ğayrük.',
    meaning: 'Allah’ım! Seni her türlü eksiklikten tenzih eder, sana hamd ederim. Senin adın mübarektir, şanın yücedir. Senden başka ilâh yoktur.',
  },
  {
    id: 'ettehiyyatu',
    category: 'dua',
    title: 'Ettehiyyatü Duası',
    arabic: 'اَلتَّحِيَّاتُ لِلّٰهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ اَلسَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ اَلسَّلَامُ عَلَيْنَا وَعَلٰى عِبَادِ اللّٰهِ الصَّالِحِينَ أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    reading: 'Ettehiyyâtü lillâhi vessalevâtü vettayyibât. Esselâmü aleyke eyyühen-nebiyyü ve rahmetullâhi ve berekâtüh. Esselâmü aleynâ ve alâ ibâdillâhis-sâlihîn. Eşhedü en lâ ilâhe illallâh ve eşhedü enne Muhammeden abdühû ve resûlüh.',
    meaning: 'Bütün dualar, övgüler ve güzel işler Allah içindir. Ey Peygamber! Allah’ın selamı, rahmeti ve bereketi senin üzerine olsun. Selam bize ve Allah’ın salih kullarının üzerine olsun. Şahitlik ederim ki Allah’tan başka ilâh yoktur ve Muhammed O’nun kulu ve elçisidir.',
  },
  {
    id: 'salli',
    category: 'dua',
    title: 'Allâhümme Salli',
    arabic: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَعَلٰى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلٰى إِبْرَاهِيمَ وَعَلٰى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    reading: 'Allâhümme salli alâ Muhammedin ve alâ âli Muhammed. Kemâ salleyte alâ İbrâhîme ve alâ âli İbrâhîm. İnneke hamîdün mecîd.',
    meaning: 'Allah’ım! İbrahim’e ve ailesine rahmet ettiğin gibi Muhammed’e ve ailesine de rahmet et. Şüphesiz sen övülmeye layık ve yücesin.',
  },
  {
    id: 'barik',
    category: 'dua',
    title: 'Allâhümme Bârik',
    arabic: 'اَللّٰهُمَّ بَارِكْ عَلٰى مُحَمَّدٍ وَعَلٰى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلٰى إِبْرَاهِيمَ وَعَلٰى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    reading: 'Allâhümme bârik alâ Muhammedin ve alâ âli Muhammed. Kemâ bârekte alâ İbrâhîme ve alâ âli İbrâhîm. İnneke hamîdün mecîd.',
    meaning: 'Allah’ım! İbrahim’i ve ailesini mübarek kıldığın gibi Muhammed’i ve ailesini de mübarek kıl. Şüphesiz sen övülmeye layık ve yücesin.',
  },
  {
    id: 'rabbena-atina',
    category: 'dua',
    title: 'Rabbenâ Âtinâ',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    reading: 'Rabbenâ âtinâ fid-dünyâ haseneten ve fil-âhireti haseneten ve kınâ azâben-nâr.',
    meaning: 'Rabbimiz! Bize dünyada da iyilik ver, ahirette de iyilik ver ve bizi ateş azabından koru.',
  },
  {
    id: 'rabbena-gfirli',
    category: 'dua',
    title: 'Rabbenâğfirlî',
    arabic: 'رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
    reading: 'Rabbenâğfirlî ve li-vâlideyye ve lil-mü’minîne yevme yekûmül-hisâb.',
    meaning: 'Rabbimiz! Hesap gününde beni, anne babamı ve bütün müminleri bağışla.',
  },
  {
    id: 'kunut-1',
    category: 'dua',
    title: 'Kunut Duası 1',
    arabic: 'اَللّٰهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَغْفِرُكَ وَنَسْتَهْدِيكَ وَنُؤْمِنُ بِكَ وَنَتُوبُ إِلَيْكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِي عَلَيْكَ الْخَيْرَ كُلَّهُ نَشْكُرُكَ وَلَا نَكْفُرُكَ وَنَخْلَعُ وَنَتْرُكُ مَنْ يَفْجُرُكَ',
    reading: 'Allâhümme innâ nesteînüke ve nestağfirüke ve nestehdîk. Ve nü’minü bike ve netûbü ileyk. Ve netevekkelü aleyk ve nüsnî aleykel-hayra küllehû neşkürüke ve lâ nekfürük. Ve nahleu ve netrükü men yefcürük.',
    meaning: 'Allah’ım! Senden yardım, bağışlanma ve hidayet dileriz. Sana inanır, tövbe eder ve güveniriz. Seni bütün hayırlarla över, şükreder, nankörlük etmeyiz. Sana isyan edeni terk ederiz.',
  },
  {
    id: 'kunut-2',
    category: 'dua',
    title: 'Kunut Duası 2',
    arabic: 'اَللّٰهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّي وَنَسْجُدُ وَإِلَيْكَ نَسْعٰى وَنَحْفِدُ نَرْجُو رَحْمَتَكَ وَنَخْشٰى عَذَابَكَ إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ',
    reading: 'Allâhümme iyyâke na’büdü ve leke nüsallî ve nescüdü ve ileyke nes’â ve nahfidü nercû rahmeteke ve nahşâ azâbeke inne azâbeke bil-küffâri mülhik.',
    meaning: 'Allah’ım! Yalnız sana kulluk eder, yalnız senin için namaz kılar ve secde ederiz. Rahmetini umar, azabından korkarız. Şüphesiz azabın kâfirlere ulaşacaktır.',
  },
  {
    id: 'ayetel-kursi',
    category: 'dua',
    title: 'Âyetel Kürsî',
    arabic: 'اَللّٰهُ لَا إِلٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ وَلَا يَؤُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    reading: 'Allâhü lâ ilâhe illâ hüvel hayyül kayyûm. Lâ te’huzühû sinetün ve lâ nevm. Lehû mâ fis-semâvâti ve mâ fil-ard. Men zellezî yeşfeu indehû illâ bi-iznih. Ya’lemü mâ beyne eydîhim ve mâ halfehüm ve lâ yühîtûne bi-şey’in min ilmihî illâ bimâ şâe. Vesia kürsiyyühüs-semâvâti vel-ard. Ve lâ yeûdühû hıfzuhümâ ve hüvel aliyyül azîm.',
    meaning: 'Allah’tan başka hiçbir ilâh yoktur. O daima diridir, bütün varlıkları ayakta tutandır. O’nu ne uyuklama tutar ne de uyku. Göklerde ve yerde ne varsa O’nundur. O’nun izni olmadan katında kim şefaat edebilir? O, kullarının yaptıklarını ve yapacaklarını bilir. Kürsüsü gökleri ve yeri kaplamıştır. Onları korumak O’na ağır gelmez. O, çok yücedir, çok büyüktür.',
  },

  // ---------- Kısa Namaz Sureleri ----------
  {
    id: 'fatiha',
    category: 'sure',
    title: 'Fâtiha Suresi',
    arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ ۝ اَلْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    reading: 'Elhamdü lillâhi rabbil-âlemîn. Errahmânir-rahîm. Mâliki yevmid-dîn. İyyâke na’büdü ve iyyâke nesteîn. İhdinas-sırâtal-müstakîm. Sırâtallezîne en’amte aleyhim ğayril-mağdûbi aleyhim ve led-dâllîn.',
    meaning: 'Hamd, âlemlerin Rabbi olan Allah’a mahsustur. O, Rahmân ve Rahîm’dir; hesap gününün sahibidir. Yalnız sana kulluk eder ve yalnız senden yardım dileriz. Bizi doğru yola, nimet verdiklerinin yoluna ilet.',
  },
  {
    id: 'fil',
    category: 'sure',
    title: 'Fîl Suresi',
    arabic: 'أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ ۝ أَلَمْ يَجْعَلْ كَيْدَهُمْ فِي تَضْلِيلٍ ۝ وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ ۝ تَرْمِيهِمْ بِحِجَارَةٍ مِنْ سِجِّيلٍ ۝ فَجَعَلَهُمْ كَعَصْفٍ مَأْكُولٍ',
    reading: 'Elem tera keyfe feale rabbüke bi-ashâbil-fîl. Elem yec’al keydehüm fî tadlîl. Ve ersele aleyhim tayran ebâbîl. Termîhim bi-hicâratin min siccîl. Fecealehüm ke-asfin me’kûl.',
    meaning: 'Rabbinin fil sahiplerine ne yaptığını görmedin mi? Onların tuzaklarını boşa çıkarmadı mı? Üzerlerine sürü sürü kuşlar gönderdi ve onları yenmiş ekin yaprağı gibi yaptı.',
  },
  {
    id: 'kureys',
    category: 'sure',
    title: 'Kureyş Suresi',
    arabic: 'لِإِيلَافِ قُرَيْشٍ ۝ إِيلَافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ ۝ فَلْيَعْبُدُوا رَبَّ هٰذَا الْبَيْتِ ۝ الَّذِي أَطْعَمَهُمْ مِنْ جُوعٍ وَآمَنَهُمْ مِنْ خَوْفٍ',
    reading: 'Li-îlâfi kureyş. Îlâfihim rıhleteş-şitâi ves-sayf. Felya’büdû rabbe hâzel-beyt. Ellezî et’amehüm min cûın ve âmenehüm min havf.',
    meaning: 'Kureyş’i kış ve yaz yolculuklarına alıştırdığı için; kendilerini açlıktan doyuran ve korkudan emin kılan bu Ev’in (Kâbe’nin) Rabbine kulluk etsinler.',
  },
  {
    id: 'maun',
    category: 'sure',
    title: 'Mâûn Suresi',
    arabic: 'أَرَأَيْتَ الَّذِي يُكَذِّبُ بِالدِّينِ ۝ فَذٰلِكَ الَّذِي يَدُعُّ الْيَتِيمَ ۝ وَلَا يَحُضُّ عَلٰى طَعَامِ الْمِسْكِينِ ۝ فَوَيْلٌ لِلْمُصَلِّينَ ۝ الَّذِينَ هُمْ عَنْ صَلَاتِهِمْ سَاهُونَ ۝ الَّذِينَ هُمْ يُرَاؤُونَ ۝ وَيَمْنَعُونَ الْمَاعُونَ',
    reading: 'Eraeytellezî yükezzibü bid-dîn. Fezâlikellezî yedu’ul-yetîm. Ve lâ yehuddu alâ taâmil-miskîn. Feveylül lil-musallîn. Ellezîne hüm an salâtihim sâhûn. Ellezîne hüm yürâûn. Ve yemneûnel-mâûn.',
    meaning: 'Hesap gününü yalanlayanı gördün mü? İşte o, yetimi itip kakar, yoksulu doyurmaya önayak olmaz. Namazlarından gafil olan ve gösteriş yapanlara yazıklar olsun!',
  },
  {
    id: 'kevser',
    category: 'sure',
    title: 'Kevser Suresi',
    arabic: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ ۝ فَصَلِّ لِرَبِّكَ وَانْحَرْ ۝ إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ',
    reading: 'İnnâ a’taynâkel-kevser. Fesalli lirabbike venhar. İnne şânieke hüvel-ebter.',
    meaning: 'Şüphesiz biz sana Kevser’i verdik. Öyleyse Rabbin için namaz kıl ve kurban kes. Asıl soyu kesik olan, sana buğzedendir.',
  },
  {
    id: 'kafirun',
    category: 'sure',
    title: 'Kâfirûn Suresi',
    arabic: 'قُلْ يَا أَيُّهَا الْكَافِرُونَ ۝ لَا أَعْبُدُ مَا تَعْبُدُونَ ۝ وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ ۝ وَلَا أَنَا عَابِدٌ مَا عَبَدْتُمْ ۝ وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ ۝ لَكُمْ دِينُكُمْ وَلِيَ دِينِ',
    reading: 'Kul yâ eyyühel-kâfirûn. Lâ a’büdü mâ ta’büdûn. Ve lâ entüm âbidûne mâ a’büd. Ve lâ ene âbidün mâ abedtüm. Ve lâ entüm âbidûne mâ a’büd. Leküm dînüküm veliye dîn.',
    meaning: 'De ki: Ey inkârcılar! Ben sizin taptıklarınıza tapmam; siz de benim taptığıma tapmazsınız. Sizin dininiz size, benim dinim banadır.',
  },
  {
    id: 'nasr',
    category: 'sure',
    title: 'Nasr Suresi',
    arabic: 'إِذَا جَاءَ نَصْرُ اللّٰهِ وَالْفَتْحُ ۝ وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللّٰهِ أَفْوَاجًا ۝ فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ إِنَّهُ كَانَ تَوَّابًا',
    reading: 'İzâ câe nasrullâhi vel-feth. Veraeyten-nâse yedhulûne fî dînillâhi efvâcâ. Fesebbih bi-hamdi rabbike vestağfirh. İnnehû kâne tevvâbâ.',
    meaning: 'Allah’ın yardımı ve fetih geldiğinde ve insanların bölük bölük Allah’ın dinine girdiğini gördüğünde, Rabbine hamd ederek O’nu tesbih et ve bağışlanma dile. Şüphesiz O, tövbeleri çokça kabul edendir.',
  },
  {
    id: 'tebbet',
    category: 'sure',
    title: 'Tebbet Suresi',
    arabic: 'تَبَّتْ يَدَا أَبِي لَهَبٍ وَتَبَّ ۝ مَا أَغْنٰى عَنْهُ مَالُهُ وَمَا كَسَبَ ۝ سَيَصْلٰى نَارًا ذَاتَ لَهَبٍ ۝ وَامْرَأَتُهُ حَمَّالَةَ الْحَطَبِ ۝ فِي جِيدِهَا حَبْلٌ مِنْ مَسَدٍ',
    reading: 'Tebbet yedâ ebî lehebin ve tebb. Mâ ağnâ anhü mâlühû ve mâ keseb. Seyaslâ nâran zâte leheb. Vemraetühû hammâletel-hatab. Fî cîdihâ hablün min mesed.',
    meaning: 'Ebû Leheb’in iki eli kurusun, kurudu da! Malı ve kazandıkları ona fayda vermedi. O, alevli bir ateşe girecektir.',
  },
  {
    id: 'ihlas',
    category: 'sure',
    title: 'İhlâs Suresi',
    arabic: 'قُلْ هُوَ اللّٰهُ أَحَدٌ ۝ اللّٰهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ',
    reading: 'Kul hüvallâhü ehad. Allâhüs-samed. Lem yelid ve lem yûled. Ve lem yekün lehû küfüven ehad.',
    meaning: 'De ki: O, Allah’tır, bir tektir. Allah Samed’dir (her şey O’na muhtaçtır). Doğurmamış ve doğurulmamıştır. O’nun hiçbir dengi yoktur.',
  },
  {
    id: 'felak',
    category: 'sure',
    title: 'Felak Suresi',
    arabic: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    reading: 'Kul eûzü birabbil-felak. Min şerri mâ halak. Ve min şerri ğâsikın izâ vekab. Ve min şerrin-neffâsâti fil-ukad. Ve min şerri hâsidin izâ hased.',
    meaning: 'De ki: Yarattıklarının şerrinden, karanlık bastırdığında gecenin şerrinden ve kıskandığında hasetçinin şerrinden sabahın Rabbine sığınırım.',
  },
  {
    id: 'nas',
    category: 'sure',
    title: 'Nâs Suresi',
    arabic: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    reading: 'Kul eûzü birabbin-nâs. Melikin-nâs. İlâhin-nâs. Min şerril-vesvâsil-hannâs. Ellezî yüvesvisü fî sudûrin-nâs. Minel-cinneti ven-nâs.',
    meaning: 'De ki: İnsanların göğüslerine vesvese veren o sinsi vesvesecinin şerrinden, insanların Rabbine, Melikine ve İlâhına sığınırım.',
  },
];
