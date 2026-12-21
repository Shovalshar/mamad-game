// Duets: two characters trade lines. When the player's character is in a pair, a moment in the game (at) can
// play the exchange instead of the character's usual line: a speaks, then b answers.
// at: start (a game starts), clear (a big clear), wave (an interception stage starts), hit (the city is hit),
// over (game over), tap (tapping the character on the home screen).
export const DUETS = [
  { at: 'start', a: 'savta', b: 'pm', lines: ['אדוני ראש הממשלה, אכלת משהו?', 'אני ניזון מהערכות מצב'] },
  { at: 'start', a: 'pm', b: 'savta', lines: ['אני מכיר את הכאב שלך', 'אז תסחוב את הסיר לקומה 4'] },
  { at: 'start', a: 'anchor', b: 'kasda', lines: ['אורית, תיבהלי בבקשה למצלמה', 'אני מבוהלת מ־2014. בלי מצלמה'] },
  { at: 'start', a: 'vaad', b: 'stoner', lines: ['אורי, לממ״ד. עכשיו.', 'אחי, אם זה חשוב, הממ״ד יבוא אליי'] },
  { at: 'start', a: 'general', b: 'dovra', lines: ['יש לי תוכנית', 'אין שינוי בתוכנית. גם אין תוכנית'] },
  { at: 'start', a: 'dress', b: 'savta', lines: ['סבתא, תגידי היי לעוקבים!', 'היי עוקבים. תאכלו משהו'] },
  { at: 'start', a: 'uncle', b: 'vaad', lines: ['I want to buy this ממ״ד', 'קודם תשלם ועד בית מ־2019'] },
  { at: 'start', a: 'chain', b: 'general', lines: ['אחי, יש לי מישהו בכיפת ברזל', 'גם לי. הוא בהמתנה'] },
  { at: 'start', a: 'rat', b: 'savta', lines: ['ציוץ?', 'גם לך יש מרק, חמודי'] },
  { at: 'start', a: 'kasda', b: 'general', lines: ['מתי זה נגמר?', 'בקרוב. אני אומר את זה מ־2014'] },
  { at: 'start', a: 'dovra', b: 'anchor', lines: ['אין שינוי בהנחיות', 'מבזק מתפרץ: אין שינוי בהנחיות!'] },
  { at: 'start', a: 'stoner', b: 'kasda', lines: ['אורית, תורידי את הקסדה, תנשמי', 'אני נושמת דרך הקסדה'] },

  { at: 'clear', a: 'pm', b: 'kasda', lines: ['זה הישג שלי', 'אני ניקיתי את השורה הזאת!'] },
  { at: 'clear', a: 'pm', b: 'uncle', lines: ['הישג היסטורי. שלי', 'Mine. Bigger.'] },
  { at: 'clear', a: 'anchor', b: 'general', lines: ['האלוף, אפשר לקרוא לזה ניצחון?', 'לא נגיב על פרסומים זרים'] },
  { at: 'clear', a: 'dress', b: 'anchor', lines: ['תשתפו את השורה הזאת!', 'מבזק: משפיענית ניקתה שורה'] },
  { at: 'clear', a: 'savta', b: 'stoner', lines: ['כל הכבוד, עכשיו לאכול', 'סבתא, את... אגדה'] },
  { at: 'clear', a: 'vaad', b: 'chain', lines: ['נרשם בפרוטוקול', 'תמחק, אחי. לא הייתי פה'] },
  { at: 'clear', a: 'chain', b: 'uncle', lines: ['סגרנו', 'I closed it. He watched.'] },
  { at: 'clear', a: 'rat', b: 'vaad', lines: ['ציייוץ!', 'מי הכניס את העכברוש? זה לא בתקנון'] },
  { at: 'clear', a: 'general', b: 'pm', lines: ['יעד נוטרל', 'בהנחייתי האישית'] },
  { at: 'clear', a: 'kasda', b: 'dovra', lines: ['אפשר לצאת?', 'ההנחיות יפורסמו בהמשך'] },

  { at: 'wave', a: 'vaad', b: 'rat', lines: ['כולם למקלט, בלי ויכוחים!', 'שוב כולם אצלי?'] },
  { at: 'wave', a: 'kasda', b: 'dovra', lines: ['צריך להיכנס לממ״ד?', 'אני לא מוסמכת להגיד שכן. וגם לא שלא'] },
  { at: 'wave', a: 'pm', b: 'general', lines: ['אני בהערכת מצב', 'אנחנו בהערכת מצב שלו'] },
  { at: 'wave', a: 'anchor', b: 'dress', lines: ['עוברים לשידור חי!', 'רגע, האור לא טוב'] },

  { at: 'hit', a: 'dovra', b: 'kasda', lines: ['האירוע בבדיקה', 'האירוע בסלון שלי!'] },
  { at: 'hit', a: 'anchor', b: 'pm', lines: ['ראש הממשלה, יש נפילה!', 'לא קיבלתי עדכון'] },
  { at: 'hit', a: 'general', b: 'vaad', lines: ['זה היה מתוכנן', 'גם הנזק? מי משלם?'] },
  { at: 'hit', a: 'chain', b: 'savta', lines: ['הם נגעו באוטו??', 'העיקר שאתה בריא'] },

  { at: 'over', a: 'pm', b: 'anchor', lines: ['זה בגלל הקודמים', 'ראש הממשלה מאשים את הקודמים. נחזור אחרי הפרסומות'] },
  { at: 'over', a: 'savta', b: 'kasda', lines: ['נו, העיקר שאכלת', 'אכלתי. עם הקסדה'] },
  { at: 'over', a: 'uncle', b: 'chain', lines: ['Fake game', 'אחי, אני אסדר לך משחק אחר'] },
  { at: 'over', a: 'general', b: 'anchor', lines: ['נתחקר את זה', 'ועדת חקירה? בלעדי!'] },
  { at: 'over', a: 'stoner', b: 'vaad', lines: ['הכל טוב, הכל זמני', 'גם אתה בממ״ד הזה, אורי'] },

  { at: 'tap', a: 'pm', b: 'dovra', lines: ['מה אני אומר היום?', 'שאין שינוי. ושזה בזכותך'] },
  { at: 'tap', a: 'uncle', b: 'savta', lines: ['Tremendous soup. The best', 'זה מרק, לא נדל״ן'] },
  { at: 'tap', a: 'dress', b: 'rat', lines: ['איזה חמוד! אפשר סטורי?', 'רק עם קוד הנחה לגבינה'] },
  { at: 'tap', a: 'chain', b: 'stoner', lines: ['אחי, צריך משהו?', 'שקט. רק שקט'] },
];

// Duets for this moment that include the character, the ones not heard yet this session first.
const heard = new Set();
export function duetFor(me, at) {
  const all = DUETS.filter((d) => d.at === at && (d.a === me || d.b === me));
  const fresh = all.filter((d) => !heard.has(d));
  const pool = fresh.length ? fresh : all;
  const d = pool[Math.floor(Math.random() * pool.length)];
  if (d) heard.add(d);
  return d || null;
}
