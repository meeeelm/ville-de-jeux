// Contenu religieux de la mosquée : prière et ablutions (école malikite), invocations, hadiths, sourates.
// Chaque texte indique sa source. Résumé pédagogique simplifié : pour les détails, se rapprocher d'un imam.

/* ------------------------------------------------------------------ */
/*  La prière (salât) — école malikite                                  */
/* ------------------------------------------------------------------ */
// pose : position du personnage dans l'animation (voir ui.js)
export const PRAYER_STEPS = [
  {
    pose: 'stand', title: "L'intention (niyya)",
    text: "Tourne-toi vers la qibla. Formule dans ton cœur l'intention de la prière que tu fais (par exemple : la prière du Subh, 2 rak'as). L'intention se fait dans le cœur, on ne la prononce pas.",
  },
  {
    pose: 'takbir', title: "Le takbîr d'ouverture",
    text: "Lève les mains à hauteur des épaules, paumes vers l'avant, et dis :",
    ar: 'اللَّهُ أَكْبَرُ', ph: 'Allâhu akbar', fr: 'Allah est le plus Grand',
  },
  {
    pose: 'stand', title: 'Debout : la Fâtiha',
    text: "Laisse les bras le long du corps (c'est la position de l'école malikite). Récite la Fâtiha, puis une autre sourate dans les deux premières rak'as.",
    ar: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ۝ ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ ۝ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ۝ مَٰلِكِ يَوْمِ ٱلدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ ۝ صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
    ph: "Bismi Llâhi r-Rahmâni r-Rahîm. Al-hamdu li-Llâhi rabbi l-'âlamîn. Ar-Rahmâni r-Rahîm. Mâliki yawmi d-dîn. Iyyâka na'budu wa iyyâka nasta'în. Ihdinâ s-sirâta l-mustaqîm. Sirâta lladhîna an'amta 'alayhim, ghayri l-maghdûbi 'alayhim wa lâ d-dâllîn.",
    fr: "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux. Louange à Allah, Seigneur des mondes. Le Tout Miséricordieux, le Très Miséricordieux. Maître du Jour de la rétribution. C'est Toi que nous adorons et c'est de Toi que nous implorons le secours. Guide-nous dans le droit chemin, le chemin de ceux que Tu as comblés de faveurs, non pas de ceux qui ont encouru Ta colère, ni des égarés.",
    audio: 1,
    note: "Dans l'école malikite, on ne récite pas la basmala à voix haute dans la prière obligatoire.",
  },
  {
    pose: 'ruku', title: "L'inclinaison (rukû')",
    text: "Dis « Allâhu akbar » et incline-toi : le dos bien droit, les mains posées sur les genoux. Dis (de préférence 3 fois) :",
    ar: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ', ph: "Subhâna rabbiya l-'adhîm", fr: 'Gloire à mon Seigneur, le Très Grand',
  },
  {
    pose: 'stand', title: 'Le redressement',
    text: 'Relève-toi en disant :',
    ar: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ — رَبَّنَا وَلَكَ الْحَمْدُ',
    ph: 'Sami\'a Llâhu liman hamidah — Rabbanâ wa laka l-hamd',
    fr: "Allah entend celui qui Le loue — Notre Seigneur, à Toi la louange",
    note: "Celui qui prie seul dit les deux phrases. Derrière un imam, on dit seulement « Rabbanâ wa laka l-hamd ».",
  },
  {
    pose: 'sujud', title: 'La prosternation (sujûd)',
    text: "Dis « Allâhu akbar » et descends en posant les mains avant les genoux. Le front et le nez touchent le sol, les paumes à plat à hauteur des oreilles, les coudes écartés du corps et décollés du sol. Dis (de préférence 3 fois) :",
    ar: 'سُبْحَانَ رَبِّيَ الْأَعْلَى', ph: "Subhâna rabbiya l-a'lâ", fr: 'Gloire à mon Seigneur, le Très-Haut',
  },
  {
    pose: 'sit', title: 'Assis entre les deux prosternations',
    text: "Dis « Allâhu akbar » et assieds-toi : on s'assoit sur la hanche gauche, le pied gauche sous la jambe droite, le pied droit dressé. Tu peux dire :",
    ar: 'رَبِّ اغْفِرْ لِي', ph: 'Rabbi ghfir lî', fr: 'Seigneur, pardonne-moi',
  },
  {
    pose: 'sujud', title: 'La deuxième prosternation',
    text: "Dis « Allâhu akbar » et prosterne-toi une deuxième fois, de la même manière. Puis relève-toi avec « Allâhu akbar » pour la rak'a suivante : la première rak'a est terminée.",
    ar: 'سُبْحَانَ رَبِّيَ الْأَعْلَى', ph: "Subhâna rabbiya l-a'lâ", fr: 'Gloire à mon Seigneur, le Très-Haut',
  },
  {
    pose: 'tashahhud', title: 'Le tashahhud',
    text: "Après la 2ᵉ rak'a (et à la fin de la prière), assieds-toi et récite le tashahhud. La main droite est fermée, l'index tendu, qu'on bouge doucement de droite à gauche.",
    ar: 'التَّحِيَّاتُ لِلَّهِ، الزَّاكِيَاتُ لِلَّهِ، الطَّيِّبَاتُ الصَّلَوَاتُ لِلَّهِ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    ph: "At-tahiyyâtu li-Llâh, az-zâkiyâtu li-Llâh, at-tayyibâtu s-salawâtu li-Llâh. As-salâmu 'alayka ayyuha n-nabiyyu wa rahmatu Llâhi wa barakâtuh. As-salâmu 'alaynâ wa 'alâ 'ibâdi Llâhi s-sâlihîn. Ash-hadu an lâ ilâha illa Llâhu wahdahu lâ sharîka lah, wa ash-hadu anna Muhammadan 'abduhu wa rasûluh.",
    fr: "Les salutations sont à Allah, les œuvres pures sont à Allah, les bonnes paroles et les prières sont à Allah. Que la paix soit sur toi, ô Prophète, ainsi que la miséricorde d'Allah et Ses bénédictions. Que la paix soit sur nous et sur les pieux serviteurs d'Allah. J'atteste qu'il n'y a de divinité qu'Allah, Seul, sans associé, et j'atteste que Muhammad est Son serviteur et Son messager.",
    note: "Tashahhud de 'Umar ibn al-Khattâb, rapporté par l'imam Mâlik dans le Muwatta'.",
  },
  {
    pose: 'tashahhud', title: 'La prière sur le Prophète ﷺ',
    text: 'Dans la dernière assise, après le tashahhud, on prie sur le Prophète ﷺ, puis on peut faire une invocation :',
    ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، وَبَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، فِي الْعَالَمِينَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    ph: "Allâhumma salli 'alâ Muhammadin wa 'alâ âli Muhammad, kamâ sallayta 'alâ Ibrâhîma wa 'alâ âli Ibrâhîm, wa bârik 'alâ Muhammadin wa 'alâ âli Muhammad, kamâ bârakta 'alâ Ibrâhîma wa 'alâ âli Ibrâhîm, fi l-'âlamîna innaka hamîdun majîd.",
    fr: "Ô Allah, prie sur Muhammad et sur la famille de Muhammad comme Tu as prié sur Abraham et sur la famille d'Abraham, et bénis Muhammad et la famille de Muhammad comme Tu as béni Abraham et la famille d'Abraham, dans les mondes. Tu es certes Digne de louange et de gloire.",
    note: "Rapporté par Mâlik (Muwatta') et Muslim.",
  },
  {
    pose: 'taslim', title: 'Le salut final (taslîm)',
    text: "Termine la prière par un salut, une seule fois, en tournant légèrement la tête vers la droite :",
    ar: 'السَّلَامُ عَلَيْكُمْ', ph: "As-salâmu 'alaykum", fr: 'Que la paix soit sur vous',
    note: "Derrière un imam, on fait le salut à droite, puis on répond au salut de l'imam (devant), puis à celui de gauche s'il y a quelqu'un.",
  },
];

export const PRAYER_TIMES = [
  { name: 'Subh (Fajr)', when: "De l'aube au lever du soleil", rakas: 2, loud: "Récitation à voix haute" },
  { name: 'Dhuhr', when: 'Après le zénith', rakas: 4, loud: 'Récitation à voix basse' },
  { name: "'Asr", when: "L'après-midi", rakas: 4, loud: 'Récitation à voix basse' },
  { name: 'Maghrib', when: 'Après le coucher du soleil', rakas: 3, loud: "À voix haute dans les 2 premières rak'as" },
  { name: "'Ishâ'", when: 'À la nuit', rakas: 4, loud: "À voix haute dans les 2 premières rak'as" },
];

/* ------------------------------------------------------------------ */
/*  Les ablutions (wudû') — école malikite                              */
/* ------------------------------------------------------------------ */
export const WUDU_STEPS = [
  { icon: 'intention', title: "L'intention et la basmala", times: '', text: "Formule dans ton cœur l'intention de faire les ablutions pour la prière, puis dis « Bismillâh ».", fard: true },
  { icon: 'hands', title: 'Les mains', times: '×3', text: "Lave-toi les mains jusqu'aux poignets, en commençant par la droite, en passant l'eau entre les doigts." },
  { icon: 'mouth', title: 'La bouche', times: '×3', text: "Prends de l'eau avec la main droite, rince-toi la bouche et recrache-la." },
  { icon: 'nose', title: 'Le nez', times: '×3', text: "Aspire un peu d'eau par le nez avec la main droite, puis rejette-la en t'aidant de la main gauche." },
  { icon: 'face', title: 'Le visage', times: '×3', text: "Lave tout le visage : du haut du front jusqu'au menton, et d'une oreille à l'autre. Frotte bien.", fard: true },
  { icon: 'arms', title: "Les bras jusqu'aux coudes", times: '×3', text: "Lave le bras droit, de la main jusqu'au coude compris, puis le bras gauche. Frotte bien (le frottement, dalk, est obligatoire chez les malikites).", fard: true },
  { icon: 'head', title: 'La tête', times: '×1', text: "Passe tes mains mouillées sur la tête : de l'avant jusqu'à la nuque, puis reviens vers l'avant.", fard: true },
  { icon: 'ears', title: 'Les oreilles', times: '×1', text: "Avec une eau nouvelle, essuie l'intérieur des oreilles avec les index et l'extérieur avec les pouces." },
  { icon: 'feet', title: "Les pieds jusqu'aux chevilles", times: '×3', text: "Lave le pied droit jusqu'à la cheville comprise, en passant entre les orteils, puis le pied gauche.", fard: true },
  {
    icon: 'dua', title: "L'invocation après les ablutions", times: '',
    text: 'Termine en disant :',
    ar: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ، اللَّهُمَّ اجْعَلْنِي مِنَ التَّوَّابِينَ وَاجْعَلْنِي مِنَ الْمُتَطَهِّرِينَ',
    ph: "Ash-hadu an lâ ilâha illa Llâhu wahdahu lâ sharîka lah, wa ash-hadu anna Muhammadan 'abduhu wa rasûluh. Allâhumma j'alnî mina t-tawwâbîna wa j'alnî mina l-mutatahhirîn.",
    fr: "J'atteste qu'il n'y a de divinité qu'Allah, Seul, sans associé, et j'atteste que Muhammad est Son serviteur et Son messager. Ô Allah, fais de moi l'un de ceux qui se repentent et l'un de ceux qui se purifient.",
    source: 'Muslim (1ʳᵉ partie) et At-Tirmidhî (2ᵉ partie)',
  },
];

export const WUDU_FARD = [
  "L'intention (niyya)", 'Laver le visage', "Laver les bras jusqu'aux coudes", "Passer les mains mouillées sur la tête",
  "Laver les pieds jusqu'aux chevilles", 'Frotter (dalk)', 'Enchaîner sans longue interruption (muwâlât)',
];

/* ------------------------------------------------------------------ */
/*  Invocations (douas) pour chaque situation                           */
/* ------------------------------------------------------------------ */
export const DUAS = [
  { cat: '🌙 Sommeil', title: 'Au réveil', ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', ph: 'Al-hamdu li-Llâhi lladhî ahyânâ ba\'da mâ amâtanâ wa ilayhi n-nushûr', fr: "Louange à Allah qui nous a redonné la vie après nous avoir fait mourir, et c'est vers Lui la résurrection.", src: 'Al-Bukhârî' },
  { cat: '🌙 Sommeil', title: 'Avant de dormir', ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', ph: 'Bismika Llâhumma amûtu wa ahyâ', fr: "C'est en Ton nom, ô Allah, que je meurs et que je vis.", src: 'Al-Bukhârî' },
  { cat: '🍽️ Repas', title: 'Avant de manger', ar: 'بِسْمِ اللَّهِ', ph: 'Bismillâh', fr: "Au nom d'Allah.", src: 'Al-Bukhârî et Muslim' },
  { cat: '🍽️ Repas', title: "Si on a oublié de dire Bismillâh au début", ar: 'بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ', ph: 'Bismillâhi awwalahu wa âkhirah', fr: "Au nom d'Allah, au début et à la fin.", src: 'Abû Dâwûd et At-Tirmidhî' },
  { cat: '🍽️ Repas', title: 'Après avoir mangé', ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', ph: "Al-hamdu li-Llâhi lladhî at'amanî hâdhâ wa razaqanîhi min ghayri hawlin minnî wa lâ quwwah", fr: "Louange à Allah qui m'a nourri de ceci et me l'a accordé sans force ni puissance de ma part.", src: 'Abû Dâwûd et At-Tirmidhî' },
  { cat: '🏠 Maison & toilettes', title: 'En sortant de chez soi', ar: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', ph: "Bismillâh, tawakkaltu 'ala Llâh, wa lâ hawla wa lâ quwwata illâ bi-Llâh", fr: "Au nom d'Allah, je place ma confiance en Allah, il n'y a de force ni de puissance qu'en Allah.", src: 'Abû Dâwûd et At-Tirmidhî' },
  { cat: '🏠 Maison & toilettes', title: 'En entrant aux toilettes', ar: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ', ph: "Allâhumma innî a'ûdhu bika mina l-khubuthi wa l-khabâ'ith", fr: 'Ô Allah, je cherche refuge auprès de Toi contre les démons mâles et femelles.', src: 'Al-Bukhârî et Muslim' },
  { cat: '🏠 Maison & toilettes', title: 'En sortant des toilettes', ar: 'غُفْرَانَكَ', ph: 'Ghufrânak', fr: "(J'implore) Ton pardon.", src: 'Abû Dâwûd et At-Tirmidhî' },
  { cat: '👕 Vêtements', title: 'En mettant un vêtement', ar: 'الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', ph: "Al-hamdu li-Llâhi lladhî kasânî hâdhâ wa razaqanîhi min ghayri hawlin minnî wa lâ quwwah", fr: "Louange à Allah qui m'a vêtu de ceci et me l'a accordé sans force ni puissance de ma part.", src: 'Abû Dâwûd et At-Tirmidhî' },
  { cat: '🕌 Mosquée', title: 'En entrant à la mosquée', ar: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', ph: 'Allâhumma ftah lî abwâba rahmatik', fr: 'Ô Allah, ouvre-moi les portes de Ta miséricorde.', src: 'Muslim' },
  { cat: '🕌 Mosquée', title: 'En sortant de la mosquée', ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ', ph: "Allâhumma innî as'aluka min fadlik", fr: 'Ô Allah, je Te demande de Ta grâce.', src: 'Muslim' },
  { cat: '🕌 Mosquée', title: 'Après les ablutions', ar: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ', ph: "Ash-hadu an lâ ilâha illa Llâhu wahdahu lâ sharîka lah, wa ash-hadu anna Muhammadan 'abduhu wa rasûluh", fr: "J'atteste qu'il n'y a de divinité qu'Allah, Seul, sans associé, et j'atteste que Muhammad est Son serviteur et Son messager.", src: 'Muslim' },
  { cat: '🚗 Voyage', title: 'En montant dans un véhicule', ar: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ', ph: "Subhâna lladhî sakhkhara lanâ hâdhâ wa mâ kunnâ lahu muqrinîn, wa innâ ilâ rabbinâ la-munqalibûn", fr: "Gloire à Celui qui a mis ceci à notre service alors que nous n'étions pas capables de le dominer. Et c'est vers notre Seigneur que nous retournerons.", src: 'Coran 43:13-14 (Muslim)' },
  { cat: '🤧 Au quotidien', title: 'Quand on éternue', ar: 'الْحَمْدُ لِلَّهِ — يَرْحَمُكَ اللَّهُ — يَهْدِيكُمُ اللَّهُ وَيُصْلِحُ بَالَكُمْ', ph: 'Al-hamdu li-Llâh — Yarhamuka Llâh — Yahdîkumu Llâhu wa yuslihu bâlakum', fr: "Celui qui éternue dit « Louange à Allah ». On lui répond « Qu'Allah te fasse miséricorde ». Il répond « Qu'Allah vous guide et améliore votre état ».", src: 'Al-Bukhârî' },
  { cat: '🤧 Au quotidien', title: 'Quand il pleut', ar: 'اللَّهُمَّ صَيِّبًا نَافِعًا', ph: "Allâhumma sayyiban nâfi'â", fr: "Ô Allah, (fais que ce soit) une pluie bénéfique.", src: 'Al-Bukhârî' },
  { cat: '🤧 Au quotidien', title: 'En rendant visite à un malade', ar: 'لَا بَأْسَ، طَهُورٌ إِنْ شَاءَ اللَّهُ', ph: "Lâ ba's, tahûrun in shâ' Allâh", fr: "Ce n'est rien, c'est une purification si Allah le veut.", src: 'Al-Bukhârî' },
  { cat: '💭 Émotions', title: 'Quand on est triste ou inquiet', ar: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ', ph: "Allâhumma innî a'ûdhu bika mina l-hammi wa l-hazan, wa l-'ajzi wa l-kasal, wa l-bukhli wa l-jubn, wa dala'i d-dayn, wa ghalabati r-rijâl", fr: "Ô Allah, je cherche refuge auprès de Toi contre le souci et la tristesse, l'incapacité et la paresse, l'avarice et la lâcheté, le poids des dettes et la domination des hommes.", src: 'Al-Bukhârî' },
  { cat: '💭 Émotions', title: 'Quand on est en colère', ar: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ', ph: "A'ûdhu bi-Llâhi mina sh-shaytâni r-rajîm", fr: 'Je cherche refuge auprès d’Allah contre Satan le maudit.', src: 'Al-Bukhârî et Muslim' },
  { cat: '💭 Émotions', title: 'Face à une épreuve', ar: 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ', ph: "Innâ li-Llâhi wa innâ ilayhi râji'ûn", fr: "Nous appartenons à Allah et c'est vers Lui que nous retournerons.", src: 'Coran 2:156' },
  { cat: '💭 Émotions', title: 'Quand quelque chose est difficile', ar: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا', ph: "Allâhumma lâ sahla illâ mâ ja'altahu sahlâ, wa anta taj'alu l-hazna idhâ shi'ta sahlâ", fr: "Ô Allah, rien n'est facile sauf ce que Tu rends facile, et Tu rends facile ce qui est difficile si Tu le veux.", src: 'Ibn Hibbân' },
  { cat: '🤲 Invocations du Coran', title: 'Pour ses parents', ar: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا', ph: 'Rabbi rhamhumâ kamâ rabbayânî saghîrâ', fr: "Seigneur, fais-leur miséricorde comme ils m'ont élevé tout petit.", src: 'Coran 17:24' },
  { cat: '🤲 Invocations du Coran', title: 'Pour apprendre', ar: 'رَبِّ زِدْنِي عِلْمًا', ph: "Rabbi zidnî 'ilmâ", fr: 'Seigneur, augmente-moi en science.', src: 'Coran 20:114' },
  { cat: '🤲 Invocations du Coran', title: 'Le bien ici-bas et dans l’au-delà', ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', ph: "Rabbanâ âtinâ fi d-dunyâ hasanatan wa fi l-âkhirati hasanatan wa qinâ 'adhâba n-nâr", fr: "Seigneur, accorde-nous une belle part ici-bas et une belle part dans l'au-delà, et protège-nous du châtiment du Feu.", src: 'Coran 2:201' },
  { cat: '🤲 Invocations du Coran', title: 'Demander pardon (Sayyid al-istighfâr)', ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', ph: "Allâhumma anta rabbî lâ ilâha illâ ant, khalaqtanî wa ana 'abduk, wa ana 'alâ 'ahdika wa wa'dika ma stata't, a'ûdhu bika min sharri mâ sana't, abû'u laka bi-ni'matika 'alayy, wa abû'u laka bi-dhanbî, faghfir lî, fa-innahu lâ yaghfiru dh-dhunûba illâ ant", fr: "Ô Allah, Tu es mon Seigneur, il n'y a de divinité que Toi. Tu m'as créé et je suis Ton serviteur. Je respecte mon engagement envers Toi autant que je le peux. Je cherche refuge auprès de Toi contre le mal que j'ai commis. Je reconnais Tes bienfaits envers moi et je reconnais mon péché : pardonne-moi, car nul ne pardonne les péchés en dehors de Toi.", src: 'Al-Bukhârî' },
];

/* ------------------------------------------------------------------ */
/*  Hadiths                                                             */
/* ------------------------------------------------------------------ */
export const HADITHS = [
  { theme: "L'intention", ar: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', fr: "Les actes ne valent que par les intentions, et chacun n'aura que ce qu'il a eu l'intention de faire.", src: 'Al-Bukhârî (1) et Muslim (1907)' },
  { theme: 'La fraternité', fr: "Aucun de vous n'a la foi complète tant qu'il n'aime pas pour son frère ce qu'il aime pour lui-même.", src: 'Al-Bukhârî (13) et Muslim (45)' },
  { theme: 'La parole', fr: "Que celui qui croit en Allah et au Jour dernier dise du bien ou qu'il se taise.", src: 'Al-Bukhârî (6018) et Muslim (47)' },
  { theme: 'Le sourire', ar: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ', fr: 'Ton sourire à ton frère est une aumône.', src: 'At-Tirmidhî (1956)' },
  { theme: 'Le bon comportement', fr: 'Le musulman est celui dont les musulmans sont à l’abri de la langue et de la main.', src: 'Al-Bukhârî (10) et Muslim (40)' },
  { theme: 'Le Coran', ar: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ', fr: "Le meilleur d'entre vous est celui qui apprend le Coran et l'enseigne.", src: 'Al-Bukhârî (5027)' },
  { theme: 'La pureté', ar: 'الطُّهُورُ شَطْرُ الْإِيمَانِ', fr: 'La purification est la moitié de la foi.', src: 'Muslim (223)' },
  { theme: 'La colère', ar: 'لَا تَغْضَبْ', fr: "Un homme demanda au Prophète ﷺ un conseil. Il lui dit : « Ne te mets pas en colère », et le répéta plusieurs fois.", src: 'Al-Bukhârî (6116)' },
  { theme: 'La maîtrise de soi', fr: "Le fort n'est pas celui qui terrasse les gens, mais celui qui se maîtrise au moment de la colère.", src: 'Al-Bukhârî (6114) et Muslim (2609)' },
  { theme: 'La facilité', ar: 'يَسِّرُوا وَلَا تُعَسِّرُوا، وَبَشِّرُوا وَلَا تُنَفِّرُوا', fr: 'Facilitez et ne rendez pas les choses difficiles ; annoncez la bonne nouvelle et ne faites pas fuir les gens.', src: 'Al-Bukhârî (69) et Muslim (1734)' },
  { theme: 'Le dhikr', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', fr: "Deux paroles légères sur la langue, lourdes dans la balance, aimées du Tout Miséricordieux : « Subhâna Llâhi wa bi-hamdih, Subhâna Llâhi l-'adhîm ».", src: 'Al-Bukhârî (6682) et Muslim (2694)' },
  { theme: 'Le conseil sincère', ar: 'الدِّينُ النَّصِيحَةُ', fr: 'La religion, c’est le conseil sincère.', src: 'Muslim (55)' },
  { theme: 'La science', fr: "Celui qui emprunte un chemin pour rechercher la science, Allah lui facilite grâce à cela un chemin vers le Paradis.", src: 'Muslim (2699)' },
];

// Dhikr après la prière (compteur / tasbih)
export const TASBIH = [
  { ar: 'أَسْتَغْفِرُ اللَّهَ', ph: 'Astaghfiru Llâh', fr: "Je demande pardon à Allah", count: 3, src: 'Muslim (591)' },
  { ar: 'سُبْحَانَ اللَّهِ', ph: 'Subhâna Llâh', fr: 'Gloire à Allah', count: 33, src: 'Muslim (597)' },
  { ar: 'الْحَمْدُ لِلَّهِ', ph: 'Al-hamdu li-Llâh', fr: 'Louange à Allah', count: 33, src: 'Muslim (597)' },
  { ar: 'اللَّهُ أَكْبَرُ', ph: 'Allâhu akbar', fr: 'Allah est le plus Grand', count: 33, src: 'Muslim (597)' },
  { ar: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', ph: "Lâ ilâha illa Llâhu wahdahu lâ sharîka lah, lahu l-mulku wa lahu l-hamdu wa huwa 'alâ kulli shay'in qadîr", fr: "Il n'y a de divinité qu'Allah, Seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose.", count: 1, src: 'Muslim (597) — pour compléter la centaine' },
];

/* ------------------------------------------------------------------ */
/*  Les 114 sourates : nom, traduction, nombre de versets               */
/* ------------------------------------------------------------------ */
const RAW = `Al-Fâtiha|L'Ouverture|7;Al-Baqara|La Vache|286;Âl 'Imrân|La Famille d'Imrân|200;An-Nisâ'|Les Femmes|176;Al-Mâ'ida|La Table servie|120;Al-An'âm|Les Bestiaux|165;Al-A'râf|Les Murailles|206;Al-Anfâl|Le Butin|75;At-Tawba|Le Repentir|129;Yûnus|Jonas|109;Hûd|Houd|123;Yûsuf|Joseph|111;Ar-Ra'd|Le Tonnerre|43;Ibrâhîm|Abraham|52;Al-Hijr|Al-Hijr|99;An-Nahl|Les Abeilles|128;Al-Isrâ'|Le Voyage nocturne|111;Al-Kahf|La Caverne|110;Maryam|Marie|98;Tâ-Hâ|Tâ-Hâ|135;Al-Anbiyâ'|Les Prophètes|112;Al-Hajj|Le Pèlerinage|78;Al-Mu'minûn|Les Croyants|118;An-Nûr|La Lumière|64;Al-Furqân|Le Discernement|77;Ash-Shu'arâ'|Les Poètes|227;An-Naml|Les Fourmis|93;Al-Qasas|Le Récit|88;Al-'Ankabût|L'Araignée|69;Ar-Rûm|Les Romains|60;Luqmân|Louqmân|34;As-Sajda|La Prosternation|30;Al-Ahzâb|Les Coalisés|73;Saba'|Saba|54;Fâtir|Le Créateur|45;Yâ-Sîn|Yâ-Sîn|83;As-Sâffât|Les Rangés|182;Sâd|Sâd|88;Az-Zumar|Les Groupes|75;Ghâfir|Le Pardonneur|85;Fussilat|Les Versets détaillés|54;Ash-Shûrâ|La Consultation|53;Az-Zukhruf|L'Ornement|89;Ad-Dukhân|La Fumée|59;Al-Jâthiya|L'Agenouillée|37;Al-Ahqâf|Al-Ahqâf|35;Muhammad|Muhammad|38;Al-Fath|La Victoire éclatante|29;Al-Hujurât|Les Appartements|18;Qâf|Qâf|45;Adh-Dhâriyât|Qui éparpillent|60;At-Tûr|At-Tûr|49;An-Najm|L'Étoile|62;Al-Qamar|La Lune|55;Ar-Rahmân|Le Tout Miséricordieux|78;Al-Wâqi'a|L'Événement|96;Al-Hadîd|Le Fer|29;Al-Mujâdala|La Discussion|22;Al-Hashr|L'Exode|24;Al-Mumtahana|L'Éprouvée|13;As-Saff|Le Rang|14;Al-Jumu'a|Le Vendredi|11;Al-Munâfiqûn|Les Hypocrites|11;At-Taghâbun|La Grande Perte|18;At-Talâq|Le Divorce|12;At-Tahrîm|L'Interdiction|12;Al-Mulk|La Royauté|30;Al-Qalam|La Plume|52;Al-Hâqqa|Celle qui montre la vérité|52;Al-Ma'ârij|Les Voies d'ascension|44;Nûh|Noé|28;Al-Jinn|Les Djinns|28;Al-Muzzammil|L'Enveloppé|20;Al-Muddaththir|Le Revêtu d'un manteau|56;Al-Qiyâma|La Résurrection|40;Al-Insân|L'Homme|31;Al-Mursalât|Les Envoyés|50;An-Naba'|La Nouvelle|40;An-Nâzi'ât|Les Anges qui arrachent les âmes|46;'Abasa|Il s'est renfrogné|42;At-Takwîr|L'Obscurcissement|29;Al-Infitâr|La Rupture|19;Al-Mutaffifîn|Les Fraudeurs|36;Al-Inshiqâq|La Déchirure|25;Al-Burûj|Les Constellations|22;At-Târiq|L'Astre nocturne|17;Al-A'lâ|Le Très-Haut|19;Al-Ghâshiya|L'Enveloppante|26;Al-Fajr|L'Aube|30;Al-Balad|La Cité|20;Ash-Shams|Le Soleil|15;Al-Layl|La Nuit|21;Ad-Duhâ|Le Jour montant|11;Ash-Sharh|L'Ouverture|8;At-Tîn|Le Figuier|8;Al-'Alaq|L'Adhérence|19;Al-Qadr|La Destinée|5;Al-Bayyina|La Preuve|8;Az-Zalzala|La Secousse|8;Al-'Âdiyât|Les Coursiers|11;Al-Qâri'a|Le Fracas|11;At-Takâthur|La Course aux richesses|8;Al-'Asr|Le Temps|3;Al-Humaza|Les Calomniateurs|9;Al-Fîl|L'Éléphant|5;Quraysh|Quraych|4;Al-Mâ'ûn|L'Ustensile|7;Al-Kawthar|L'Abondance|3;Al-Kâfirûn|Les Infidèles|6;An-Nasr|Le Secours|3;Al-Masad|Les Fibres|5;Al-Ikhlâs|Le Monothéisme pur|4;Al-Falaq|L'Aube naissante|5;An-Nâs|Les Hommes|6`;

export const SURAHS = RAW.split(';').map((s, i) => {
  const [name, fr, verses] = s.split('|');
  return { n: i + 1, name, fr, verses: Number(verses) };
});

// Récitations : le-coran.com (contenus libres de reproduction selon ses mentions légales)
export const AUDIO = {
  arabic: (n) => `https://audio.coran-islam.com/arabe/${String(n).padStart(3, '0')}.mp3`,
  french: (n) => `https://audio.coran-islam.com/francais/Coran-Francais-Sourate-${n}.mp3.mp3`,
  reciter: 'Mishary Rashid Al-Afasy',
  credit: 'Récitations : le-coran.com',
};
