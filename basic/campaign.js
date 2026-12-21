// "5 לילות בממ״ד": a short campaign over both games, after the principles of ה־GM (kamario.games).
// Each night is one run; the next morning a dilemma moves the building's trust and shapes the next night.
// Trust at zero ends it early. Pure state and content: main.js draws it and starts the runs.

// Targets from simulated players (no abilities): an average puzzle player passes night 1 about 85% of the
// time, night 3 about 70%, night 5 about 60%; the missile night is the hard one, about half.
// Interception (bots on the tuned difficulty): night 2 needs about the end of stage 2 — a beginner falls in
// stage 2, a casual player gets past it. The missile night needs stage 2 and most of stage 3 (2,500 on screen).
export const NIGHTS = [
  { game: 'puzzle', name: 'הלילה הראשון', target: 150 },
  { game: 'intercept', name: 'צבע אדום בשלוש בלילה', target: 600 },
  { game: 'puzzle', name: 'לילה של שכנים', target: 200 },
  // The missile night (Iran): starts at stage 2 and worth double.
  { game: 'intercept', name: 'ליל הטילים', target: 5000, mult: 2, wave: 2, iran: true },
  { game: 'puzzle', name: 'הלילה האחרון', target: 250 },
];
// The targets before the interception retune: saves from then are read against them.
const OLD_TARGETS = [150, 500, 200, 3000, 250];
export const START_TRUST = 50;
export const WIN = 10, MISS = -15; // trust after a night that beat or missed its target
// Coins for beating a night's target: later nights pay more.
export const reward = (night) => 20 + 10 * night;

// What a choice leaves for the next night.
// what: the effect on each game, shown before the night.
export const MODS = {
  charged: { name: 'מתחילים עם יכולת מלאה', good: true,
    what: { puzzle: 'היכולת מלאה כבר מהמהלך הראשון', intercept: 'הנשק המיוחד טעון כבר מההתחלה' } },
  crowded: { name: 'ממ״ד צפוף', good: false,
    what: { puzzle: '6 לבנים של שכנים כבר על הלוח', intercept: 'העיר מתחילה פגועה: עומדת רק ב־3 פגיעות' } },
};

// who: a character id. The last dilemma before the Iran night is always the same one.
export const IRAN_EVE = {
  id: 'iran', who: 'vaad', text: 'הודיעו שהלילה מגיעים טילים מאיראן. כל הבניין רוצה לישון בממ״ד שלך.',
  a: { label: 'כולם נכנסים', trust: 20, mod: 'crowded', note: 'כולם בפנים. גם החתול של משפחת כהן.' },
  b: { label: 'רק המשפחה', trust: -15, mod: 'charged', note: 'שקט, מרווח, וקבוצת הוואטסאפ בוערת.' },
};
export const DILEMMAS = [
  { id: 'lock', who: 'vaad', text: 'שלומי מוועד הבית רוצה לנעול את הממ״ד ולתת מפתח רק למי ששילם ועד.',
    a: { label: 'לנעול', trust: -15, coins: 40, note: 'הקופה התמלאה. הקבוצה רותחת.' },
    b: { label: 'להשאיר פתוח', trust: 10, mod: 'crowded', note: 'כולם נכנסו. גם מי שלא שילם מ־2019.' } },
  { id: 'soup', who: 'savta', text: 'סבתא רחל מבשלת מרק לכל הבניין. מישהו צריך לסחוב את הסיר לקומה 4.',
    a: { label: 'לסחוב', trust: 15, coins: -20, note: 'הגב כואב, השכנים מאושרים. העוף עלה כסף.' },
    b: { label: 'יש לי תורנות', trust: -10, mod: 'charged', note: 'נחת. סבתא רחל זוכרת.' } },
  { id: 'drill', who: 'kasda', text: 'אורית רוצה תרגיל אזעקה לכל הבניין בשלוש לפנות בוקר.',
    a: { label: 'לתרגל', trust: -10, mod: 'charged', note: 'כולם עייפים, אבל יודעים איפה הדלת.' },
    b: { label: 'לבטל', trust: 10, mod: 'crowded', note: 'אף אחד לא זוכר איפה המפתח.' } },
  { id: 'photo', who: 'pm', text: 'ראש הממשלה מבקש להצטלם בממ״ד שלכם לנאום.',
    a: { label: 'להכניס', trust: -20, coins: 50, note: 'הייתם בחדשות. גם הבלגן שלכם.' },
    b: { label: 'אין מקום', trust: 10, note: 'יצאתם גיבורים בקבוצה.' } },
  { id: 'live', who: 'anchor', text: 'מיקי מהמהדורה צריך ״אזרח מבוהל״ לכתבה. מצלמים בממ״ד שלך, משלמים 30 מטבעות.',
    a: { label: 'להיבהל למצלמה', trust: -10, coins: 30, mod: 'crowded', note: 'יצאת מצוין. גם הבכי של השכנה ברקע.' },
    b: { label: 'לסרב', trust: 5, note: 'מיקי לקח את השכן מקומה 2. הוא נבהל יותר טוב.' } },
  { id: 'rules', who: 'dovra', text: 'מיכל הדוברת: ״אין שינוי בהנחיות״. השכנים שואלים אותך מה ההנחיות.',
    a: { label: 'להמציא בביטחון', trust: 15, mod: 'crowded', note: 'כולם נשארו בממ״ד עד הבוקר. ליתר ביטחון.' },
    b: { label: 'להפנות לפיקוד העורף', trust: -5, mod: 'charged', note: 'משעמם, נכון, ועובד.' } },
  { id: 'deal', who: 'chain', text: 'מוטי מכיר מישהו שמשיג יירוטים בזול. לא שואלים מאיפה.',
    a: { label: 'לקנות', trust: -5, coins: -30, mod: 'charged', note: 'הגיע בשקית. עובד מצוין.' },
    b: { label: 'לוותר', trust: 5, note: 'מוטי נעלב. השרשרת נשארה.' } },
  { id: 'airbnb', who: 'uncle', text: 'הדוד מאמריקה רוצה לקנות את הממ״ד ולהשכיר אותו ב־Airbnb.',
    a: { label: 'למכור', trust: -25, coins: 80, note: 'ביקורת חמישה כוכבים: ״שקט, חוץ מהאזעקות״.' },
    b: { label: 'לא למכירה', trust: 10, note: 'הדוד יצא עם כובע. שוב.' } },
  { id: 'sofa', who: 'stoner', text: 'אורי מהספה לא יורד לממ״ד. ״אם זה בשבילי, זה ימצא אותי גם שם.״',
    a: { label: 'לגרור אותו', trust: 10, mod: 'crowded', note: 'הוא הביא את הספה.' },
    b: { label: 'לוותר עליו', trust: -10, note: 'סבתא רחל לא סולחת.' } },
  { id: 'party', who: 'dress', text: 'שירן רוצה לצלם בממ״ד שלך סטורי ״ככה אני מתמודדת עם המצב״. עם קוד הנחה.',
    a: { label: 'לאשר', trust: 10, mod: 'crowded', note: '40 אלף צפיות. אף אחד לא שאל מה שלומך.' },
    b: { label: 'לא עכשיו', trust: -10, mod: 'charged', note: 'שירן מצאה ממ״ד עם תאורה יותר טובה. וסטורי עליך.' } },
  { id: 'victory', who: 'pm', text: 'ראש הממשלה הכריז על ״ניצחון מוחלט״. השכנים שואלים אם אפשר לצאת מהממ״ד.',
    a: { label: 'לצאת לחגוג', trust: 10, mod: 'crowded', note: 'חגגתם שבע דקות. אחר כך כולם נדחסו לממ״ד שלך.' },
    b: { label: 'להישאר בפנים', trust: -5, mod: 'charged', note: 'קראו לך תבוסתן בקבוצה. לפחות נחת.' } },
  { id: 'cable', who: 'rat', text: 'העכברוש מהמקלט כרסם את כבל החשמל. צריך חשמלאי.',
    a: { label: 'להזמין חשמלאי', trust: 10, coins: -30, note: 'יש אור. החשבונית בקבוצה.' },
    b: { label: 'מאריך מהשכן', trust: -15, note: 'השכן גילה.' } },
  { id: 'hq', who: 'general', text: 'האלוף גיורא רוצה לנהל את הממ״ד כמו חמ״ל. עם תורנויות.',
    a: { label: 'לאשר', trust: -10, mod: 'charged', note: 'יש סדר. אין חברים.' },
    b: { label: 'לסרב בנימוס', trust: 5, mod: 'crowded', note: 'בלי תורנויות, בלי סדר.' } },
  { id: 'door', who: 'vaad', text: 'בקבוצת הבניין 312 הודעות על מי השאיר את דלת הממ״ד פתוחה.',
    a: { label: 'להודות', trust: 10, coins: -20, note: 'בורקס לכל הבניין. נסלח לך.' },
    b: { label: 'להאשים את העכברוש', trust: -10, note: 'לעכברוש יש אליבי.' } },
];

// One surprise a night: someone barges into the run with a line, and something small happens, said on screen.
// The satire the creators describe: politicians and the media using the people in the shelter.
// fx (main.js applies it): shuffle, live, clearCenter (puzzle abilities), drain or fill (the ability meter or the
// weapon), slow, shield, heal (interception), fine (−10 coins), none.
export const SURPRISES = {
  puzzle: [
    { who: 'anchor', line: 'מבזק מתפרץ! החלפנו לכם את החלקים. אין לנו מושג למה', fx: 'shuffle', what: 'החלקים במגש הוחלפו' },
    { who: 'dress', line: 'רגע, אני מעלה אתכם לסטורי! תחייכו!', fx: 'live', what: 'ניקוד כפול ל־5 מהלכים' },
    { who: 'dovra', line: 'הודעה רשמית: אין שינוי בהנחיות', fx: 'none', what: 'לא קרה כלום. כרגיל' },
    { who: 'pm', line: 'אני רוצה להודות לאזרחים הגיבורים. בעיקר לעצמי', fx: 'drain', what: 'לקח את הקרדיט: מד היכולת התאפס' },
    { who: 'rat', line: 'שמעתי שיש פה פירורים', fx: 'clearCenter', what: 'כרסם את מרכז הלוח' },
    { who: 'vaad', line: 'מי השאיר ארגזים בממ״ד? יש קנס', fx: 'fine', what: 'קנס של 10 מטבעות' },
    { who: 'general', line: 'הבאתי תוכנית. סודית. גם ממני', fx: 'fill', what: 'מד היכולת התמלא' },
  ],
  intercept: [
    { who: 'pm', line: 'אני מצטלם ליד הכיפה. תזיזו את הטילים מהפריים', fx: 'drain', what: 'לקח את הקרדיט: הנשק התרוקן' },
    { who: 'chain', line: 'הבאתי יירוטים בשקית. לא שואלים מאיפה', fx: 'fill', what: 'הנשק המיוחד טעון' },
    { who: 'anchor', line: 'אנחנו בשידור חי! טילים, לאט בבקשה, בשביל המצלמה', fx: 'slow', what: 'הטילים מאטים לכמה שניות' },
    { who: 'dovra', line: 'הודעה רשמית: אין שינוי בהנחיות', fx: 'none', what: 'לא קרה כלום. כרגיל' },
    { who: 'general', line: 'פרשנו כיפה מעל הבית. זמנית. כמו הכל', fx: 'shield', what: 'העיר מוגנת ל־8 שניות' },
    { who: 'savta', line: 'מרק לכל מי שמיירט!', fx: 'heal', what: 'העיר מתחזקת: עומדת בעוד פגיעה' },
    { who: 'vaad', line: 'מי ירה מהגג בלי אישור ועד?', fx: 'fine', what: 'קנס של 10 מטבעות' },
  ],
  // The missile night always gets this one.
  iran: { who: 'pm', line: 'הכרזתי על ניצחון מוחלט. אפשר לצאת מהממ״ד', fx: 'none', what: 'הטילים לא קיבלו את ההודעה' },
};

export const clampTrust = (t) => Math.max(0, Math.min(100, t));
export const fresh = () => ({ v: 1, night: 0, trust: START_TRUST, total: 0, scores: [], hits: [], mod: null, used: [],
  stage: 'ready', last: null, dilemma: null, end: null });

// Saved state is checked field by field; anything that does not fit starts a new campaign.
const IDS = new Set([...DILEMMAS.map((d) => d.id), IRAN_EVE.id]);
const STAGES = ['ready', 'playing', 'morning', 'over'];
const whole = (v) => Number.isSafeInteger(v) && v >= 0;
export function parse(v) {
  if (!v || typeof v !== 'object' || v.v !== 1) return null;
  const bools = (a) => Array.isArray(a) && a.every((b) => typeof b === 'boolean');
  const ok = whole(v.night) && v.night < NIGHTS.length && whole(v.trust) && v.trust <= 100 && whole(v.total)
    && Array.isArray(v.scores) && v.scores.every(whole) && (v.hits === undefined || (bools(v.hits) && v.hits.length === v.scores.length))
    && (v.last == null || v.last.target === undefined || whole(v.last.target)) && Array.isArray(v.used) && v.used.every((id) => IDS.has(id))
    && (v.mod === null || Object.hasOwn(MODS, v.mod)) && STAGES.includes(v.stage)
    && (v.dilemma === null || IDS.has(v.dilemma)) && [null, 'fired', 'won'].includes(v.end)
    && (v.live === undefined || whole(v.live))
    && (v.picked == null || (IDS.has(v.picked.id) && ['a', 'b'].includes(v.picked.side)
      && (v.picked.delta === undefined || Number.isSafeInteger(v.picked.delta))))
    && (v.tab === undefined || typeof v.tab === 'string') && (v.at === undefined || whole(v.at))
    && (v.last === null || (whole(v.last.night) && v.last.night < NIGHTS.length && whole(v.last.score) && whole(v.last.pts)
      && typeof v.last.hit === 'boolean' && Number.isSafeInteger(v.last.delta) && (v.last.coins === undefined || whole(v.last.coins))))
    && (v.stage === 'ready' || v.stage === 'playing' || v.last !== null) && (v.stage !== 'morning' || v.dilemma !== null);
  if (!ok) return null;
  // A night is judged by the target it was played with, so a later retune never turns a ✓ into a ✗.
  if (v.hits === undefined) {
    const hits = v.scores.map((p, i) => p >= OLD_TARGETS[i]);
    if (v.last && v.last.night === hits.length - 1) hits[v.last.night] = v.last.hit;
    v = { ...v, hits };
  }
  if (v.last && v.last.target === undefined) v = { ...v, last: { ...v.last, target: OLD_TARGETS[v.last.night] } };
  return v;
}
// The option a saved pick points to.
export const pickedOption = (p) => p && dilemmaById(p.id)[p.side];
export const dilemmaById = (id) => (id === IRAN_EVE.id ? IRAN_EVE : DILEMMAS.find((d) => d.id === id));

// The night's score counts once the night ends: by game over or by leaving it.
export function endNight(c, score) {
  const n = NIGHTS[c.night], pts = score * (n.mult || 1), hit = pts >= n.target;
  const trust = clampTrust(c.trust + (hit ? WIN : MISS)), delta = trust - c.trust;
  const next = { ...c, total: c.total + pts, scores: [...c.scores, pts], hits: [...(c.hits || []), hit], trust, mod: null,
    last: { night: c.night, score, pts, hit, delta, coins: hit ? reward(c.night) : 0, target: n.target } };
  if (trust <= 0) return { ...next, stage: 'over', dilemma: null, end: 'fired' };
  if (c.night === NIGHTS.length - 1) return { ...next, stage: 'over', dilemma: null, end: 'won' };
  const pool = DILEMMAS.filter((d) => !c.used.includes(d.id));
  const d = NIGHTS[c.night + 1].iran ? IRAN_EVE : pool[Math.floor(Math.random() * pool.length)] || DILEMMAS[0];
  return { ...next, stage: 'morning', dilemma: d.id };
}
// Choosing a side: trust, coins now, and what the next night starts with.
export function choose(c, side) {
  const d = dilemmaById(c.dilemma), o = d[side];
  const trust = clampTrust(c.trust + o.trust);
  const next = { ...c, trust, mod: o.mod || null, used: [...c.used, d.id], dilemma: null,
    picked: { id: d.id, side, delta: trust - c.trust } };
  if (trust <= 0) return { ...next, stage: 'over', end: 'fired' };
  return { ...next, night: c.night + 1, stage: 'ready' };
}

// The title on the career card.
export function title(c) {
  const n = c.scores.length;
  if (c.end === 'fired') return n === 1 ? 'הודחת מוועד הבית כבר אחרי הלילה הראשון' : `הודחת מוועד הבית אחרי ${n} לילות`;
  if (c.trust >= 80) return 'שרדת 5 לילות. ראש ועד הבית לנצח';
  if (c.trust >= 40) return 'שרדת 5 לילות. הבניין עוד מדבר איתך';
  return 'שרדת 5 לילות. בקושי. השכנים כבר מחפשים מחליף';
}
