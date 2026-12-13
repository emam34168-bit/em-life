export interface AdhkarItem {
  id: string
  ar: string
  en: string
  count: number
  source: string
}

export interface AdhkarSet {
  id: string
  titleEn: string
  titleAr: string
  subtitleEn: string
  subtitleAr: string
  emoji: string
  items: AdhkarItem[]
}

/**
 * Well-known adhkar with their collections. Texts are the widely reported
 * wordings; no wording or reference here is invented. Where a hadith is
 * graded differently by scholars the collection is named and no grade claimed.
 */
export const ADHKAR_SETS: AdhkarSet[] = [
  {
    id: 'morning', titleEn: 'Morning adhkar', titleAr: 'أذكار الصباح',
    subtitleEn: 'After Fajr until sunrise', subtitleAr: 'بعد الفجر حتى الشروق', emoji: '🌅',
    items: [
      {
        id: 'm1', count: 1, source: 'Sahih al-Bukhari',
        ar: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ.',
        en: 'We have entered the morning and the dominion belongs to Allah. Praise be to Allah. There is no god but Allah alone, without partner; His is the dominion and His is the praise, and He is able to do all things. My Lord, I ask You for the good of this day and the good after it, and I seek refuge in You from the evil of this day and the evil after it.',
      },
      {
        id: 'm2', count: 1, source: 'Jamiʿ at-Tirmidhi',
        ar: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ.',
        en: 'O Allah, by You we enter the morning, by You we enter the evening, by You we live and by You we die, and to You is the resurrection.',
      },
      {
        id: 'm3', count: 1, source: 'Sahih al-Bukhari',
        ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
        en: 'O Allah, You are my Lord, there is no god but You. You created me and I am Your servant. I keep Your covenant and promise as much as I can. I seek refuge in You from the evil I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for none forgives sins but You.',
      },
      {
        id: 'm4', count: 3, source: 'Sunan Abi Dawud · Jamiʿ at-Tirmidhi',
        ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.',
        en: 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.',
      },
      {
        id: 'm5', count: 1, source: 'Sunan Abi Dawud · Jamiʿ at-Tirmidhi',
        ar: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا.',
        en: 'I am content with Allah as my Lord, with Islam as my religion, and with Muhammad ﷺ as my prophet.',
      },
      {
        id: 'm6', count: 100, source: 'Sahih Muslim',
        ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.',
        en: 'Glory be to Allah and praise be to Him.',
      },
      {
        id: 'm7', count: 10, source: 'Sahih al-Bukhari · Sahih Muslim',
        ar: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
        en: 'There is no god but Allah alone, without partner. His is the dominion, His is the praise, and He is able to do all things.',
      },
      {
        id: 'm8', count: 100, source: 'Sahih Muslim',
        ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ.',
        en: 'I seek Allah’s forgiveness and turn to Him in repentance.',
      },
    ],
  },
  {
    id: 'evening', titleEn: 'Evening adhkar', titleAr: 'أذكار المساء',
    subtitleEn: 'After Asr until Maghrib', subtitleAr: 'بعد العصر حتى المغرب', emoji: '🌇',
    items: [
      {
        id: 'e1', count: 1, source: 'Sahih Muslim',
        ar: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا.',
        en: 'We have entered the evening and the dominion belongs to Allah. Praise be to Allah. There is no god but Allah alone, without partner; His is the dominion and His is the praise, and He is able to do all things. My Lord, I ask You for the good of this night and the good after it, and I seek refuge in You from the evil of this night and the evil after it.',
      },
      {
        id: 'e2', count: 1, source: 'Jamiʿ at-Tirmidhi',
        ar: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ.',
        en: 'O Allah, by You we enter the evening, by You we enter the morning, by You we live and by You we die, and to You is the return.',
      },
      {
        id: 'e3', count: 3, source: 'Sunan Abi Dawud · Jamiʿ at-Tirmidhi',
        ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.',
        en: 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.',
      },
      {
        id: 'e4', count: 100, source: 'Sahih Muslim',
        ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.',
        en: 'Glory be to Allah and praise be to Him.',
      },
      {
        id: 'e5', count: 1, source: 'Sahih al-Bukhari',
        ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
        en: 'O Allah, You are my Lord, there is no god but You. You created me and I am Your servant. I keep Your covenant and promise as much as I can. I seek refuge in You from the evil I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for none forgives sins but You.',
      },
    ],
  },
  {
    id: 'sleep', titleEn: 'Before sleep', titleAr: 'أذكار النوم',
    subtitleEn: 'Before you lie down', subtitleAr: 'قبل النوم', emoji: '🌙',
    items: [
      {
        id: 's1', count: 1, source: 'Sahih al-Bukhari',
        ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.',
        en: 'In Your name, O Allah, I die and I live.',
      },
      {
        id: 's2', count: 3, source: 'Sunan Abi Dawud',
        ar: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَجْمَعُ عِبَادَكَ.',
        en: 'O Allah, protect me from Your punishment on the day You gather Your servants.',
      },
      {
        id: 's3', count: 33, source: 'Sahih al-Bukhari · Sahih Muslim',
        ar: 'سُبْحَانَ اللَّهِ.',
        en: 'Glory be to Allah.',
      },
      {
        id: 's4', count: 33, source: 'Sahih al-Bukhari · Sahih Muslim',
        ar: 'الْحَمْدُ لِلَّهِ.',
        en: 'All praise is due to Allah.',
      },
      {
        id: 's5', count: 34, source: 'Sahih al-Bukhari · Sahih Muslim',
        ar: 'اللَّهُ أَكْبَرُ.',
        en: 'Allah is the Greatest.',
      },
    ],
  },
  {
    id: 'wake', titleEn: 'After waking', titleAr: 'أذكار الاستيقاظ',
    subtitleEn: 'When you wake up', subtitleAr: 'عند الاستيقاظ', emoji: '☀️',
    items: [
      {
        id: 'w1', count: 1, source: 'Sahih al-Bukhari',
        ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ.',
        en: 'Praise be to Allah who gave us life after He caused us to die, and to Him is the resurrection.',
      },
    ],
  },
  {
    id: 'prayer', titleEn: 'After prayer', titleAr: 'أذكار بعد الصلاة',
    subtitleEn: 'After every obligatory prayer', subtitleAr: 'بعد كل صلاة مفروضة', emoji: '🕌',
    items: [
      {
        id: 'p1', count: 3, source: 'Sahih Muslim',
        ar: 'أَسْتَغْفِرُ اللَّهَ.',
        en: 'I seek Allah’s forgiveness.',
      },
      {
        id: 'p2', count: 1, source: 'Sahih Muslim',
        ar: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.',
        en: 'O Allah, You are Peace and from You comes peace. Blessed are You, O Possessor of majesty and honour.',
      },
      {
        id: 'p3', count: 33, source: 'Sahih Muslim',
        ar: 'سُبْحَانَ اللَّهِ.',
        en: 'Glory be to Allah.',
      },
      {
        id: 'p4', count: 33, source: 'Sahih Muslim',
        ar: 'الْحَمْدُ لِلَّهِ.',
        en: 'All praise is due to Allah.',
      },
      {
        id: 'p5', count: 33, source: 'Sahih Muslim',
        ar: 'اللَّهُ أَكْبَرُ.',
        en: 'Allah is the Greatest.',
      },
      {
        id: 'p6', count: 1, source: 'Sahih al-Bukhari · Sahih Muslim',
        ar: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ.',
        en: 'There is no god but Allah alone, without partner. His is the dominion, His is the praise, and He is able to do all things. O Allah, none can withhold what You give, none can give what You withhold, and wealth cannot avail its owner against You.',
      },
    ],
  },
  {
    id: 'home', titleEn: 'Home', titleAr: 'المنزل',
    subtitleEn: 'Entering and leaving home', subtitleAr: 'دخول وخروج المنزل', emoji: '🏠',
    items: [
      {
        id: 'h1', count: 1, source: 'Sunan Abi Dawud',
        ar: 'بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى رَبِّنَا تَوَكَّلْنَا.',
        en: 'In the name of Allah we enter, in the name of Allah we leave, and upon our Lord we rely.',
      },
      {
        id: 'h2', count: 1, source: 'Jamiʿ at-Tirmidhi',
        ar: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.',
        en: 'In the name of Allah, I place my trust in Allah; there is no might and no power except with Allah.',
      },
    ],
  },
  {
    id: 'istighfar', titleEn: 'Istighfar', titleAr: 'الاستغفار',
    subtitleEn: 'Seek forgiveness', subtitleAr: 'طلب المغفرة', emoji: '🤲',
    items: [
      { id: 'i1', count: 100, source: 'Sahih Muslim', ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ.', en: 'I seek Allah’s forgiveness and turn to Him in repentance.' },
      { id: 'i2', count: 1, source: 'Sahih al-Bukhari', ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.', en: 'O Allah, You are my Lord, there is no god but You… (Sayyid al-Istighfar).' },
    ],
  },
  {
    id: 'tasbeeh', titleEn: 'Tasbeeh', titleAr: 'التسبيح',
    subtitleEn: 'SubhanAllah', subtitleAr: 'سبحان الله', emoji: '📿',
    items: [
      { id: 't1', count: 33, source: 'Sahih Muslim', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ.', en: 'Glory be to Allah and praise be to Him; glory be to Allah, the Magnificent.' },
    ],
  },
  {
    id: 'tahleel', titleEn: 'Tahleel', titleAr: 'التهليل',
    subtitleEn: 'There is no god but Allah', subtitleAr: 'لا إله إلا الله', emoji: '✨',
    items: [
      { id: 'th1', count: 10, source: 'Sahih al-Bukhari · Sahih Muslim', ar: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.', en: 'There is no god but Allah alone, without partner. His is the dominion, His is the praise, and He is able to do all things.' },
    ],
  },
  {
    id: 'takbeer', titleEn: 'Takbeer', titleAr: 'التكبير',
    subtitleEn: 'Allah is the Greatest', subtitleAr: 'الله أكبر', emoji: '🕋',
    items: [
      { id: 'tk1', count: 34, source: 'Sahih al-Bukhari · Sahih Muslim', ar: 'اللَّهُ أَكْبَرُ.', en: 'Allah is the Greatest.' },
    ],
  },
]

export const ADHKAR_ITEM = (id: string) => {
  for (const set of ADHKAR_SETS) {
    const item = set.items.find(i => i.id === id)
    if (item) return item
  }
  return null
}
