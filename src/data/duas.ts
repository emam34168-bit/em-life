export interface Dua {
  id: string
  titleEn: string
  titleAr: string
  ar: string
  en: string
  source: string
  emoji: string
}

/** Supplications with their sources. Nothing here is attributed that is not reported. */
export const DUAS: Dua[] = [
  {
    id: 'dua-rizq', emoji: '🌾', titleEn: 'For provision', titleAr: 'دعاء الرزق',
    ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا.',
    en: 'O Allah, I ask You for beneficial knowledge, good provision and accepted deeds.',
    source: 'Sunan Ibn Majah',
  },
  {
    id: 'dua-tawfiq', emoji: '🎯', titleEn: 'For success', titleAr: 'دعاء التوفيق',
    ar: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا.',
    en: 'O Allah, nothing is easy except what You make easy, and You make hardship easy when You will.',
    source: 'Sunan Ibn Hibban',
  },
  {
    id: 'dua-taysir', emoji: '🔑', titleEn: 'For ease in your affairs', titleAr: 'دعاء تيسير الأمور',
    ar: 'رَبِّ اشْرَحْ لِي صَدْرِي، وَيَسِّرْ لِي أَمْرِي، وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي، يَفْقَهُوا قَوْلِي.',
    en: 'My Lord, expand my chest, make my task easy for me, and untie the knot from my tongue so they may understand my speech.',
    source: 'Quran 20:25–28',
  },
  {
    id: 'dua-dayn', emoji: '💰', titleEn: 'For relief from debt', titleAr: 'دعاء قضاء الدين',
    ar: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ.',
    en: 'O Allah, suffice me with what You have made lawful against what You have forbidden, and make me independent of everyone but You by Your grace.',
    source: 'Jamiʿ at-Tirmidhi',
  },
  {
    id: 'dua-safar', emoji: '✈️', titleEn: 'For travel', titleAr: 'دعاء السفر',
    ar: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ. اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى.',
    en: 'Glory to Him who has subjected this to us, and we could never have done it ourselves. Indeed to our Lord we return. O Allah, we ask You on this journey for righteousness, piety and deeds that please You.',
    source: 'Sahih Muslim',
  },
  {
    id: 'dua-karb', emoji: '🌊', titleEn: 'In distress', titleAr: 'دعاء الكرب',
    ar: 'لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ.',
    en: 'There is no god but Allah, the Mighty, the Forbearing. There is no god but Allah, Lord of the mighty throne. There is no god but Allah, Lord of the heavens and the earth and Lord of the noble throne.',
    source: 'Sahih al-Bukhari · Sahih Muslim',
  },
  {
    id: 'dua-maghfirah', emoji: '🤍', titleEn: 'For forgiveness', titleAr: 'دعاء المغفرة',
    ar: 'رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ، إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ.',
    en: 'My Lord, forgive me and accept my repentance; You are the Ever-Relenting, the Most Merciful.',
    source: 'Jamiʿ at-Tirmidhi',
  },
  {
    id: 'dua-walidayn', emoji: '👐', titleEn: 'For your parents', titleAr: 'دعاء للوالدين',
    ar: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا.',
    en: 'My Lord, have mercy on them as they raised me when I was small.',
    source: 'Quran 17:24',
  },
]

/** Short, well-known verses used for the daily verse card. */
export const DAILY_VERSES: { ar: string; en: string; ref: string }[] = [
  { ar: 'وَمَنْ يَتَّقِ اللَّهَ يَجْعَلْ لَهُ مَخْرَجًا', en: 'And whoever fears Allah, He will make a way out for him.', ref: 'Quran 65:2' },
  { ar: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', en: 'Indeed, with hardship comes ease.', ref: 'Quran 94:6' },
  { ar: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ', en: 'And when My servants ask you about Me, indeed I am near.', ref: 'Quran 2:186' },
  { ar: 'رَبِّ اشْرَحْ لِي صَدْرِي', en: 'My Lord, expand my chest for me.', ref: 'Quran 20:25' },
  { ar: 'وَعَسَى أَنْ تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَكُمْ', en: 'Perhaps you dislike a thing and it is good for you.', ref: 'Quran 2:216' },
  { ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ', en: 'So remember Me and I will remember you, and be grateful to Me and do not deny Me.', ref: 'Quran 2:152' },
  { ar: 'وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', en: 'And whoever relies upon Allah, He is sufficient for him.', ref: 'Quran 65:3' },
  { ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', en: 'Allah does not burden a soul beyond what it can bear.', ref: 'Quran 2:286' },
]

export function verseOfDay(iso: string) {
  const seed = iso.split('-').reduce((a, b) => a + Number(b), 0)
  return DAILY_VERSES[seed % DAILY_VERSES.length]
}

export function duaOfDay(iso: string) {
  const seed = iso.split('-').reduce((a, b) => a + Number(b), 0)
  return DUAS[seed % DUAS.length]
}
