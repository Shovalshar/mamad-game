// Shared POC redraws. The skyline and weapons also go through svgImage for canvas.
const ink = 'stroke-linecap="round" stroke-linejoin="round"';
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');

function flowers(x, y, s, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})" stroke="none">
    <path d="M-16-18L0 0 5-31 4-4 21-23 1 1-7-12-4 0Z" fill="#185828"/>
    <path d="M-17-18l-6-4 4-5 6 1 3 5-3 4ZM0-29q-2-9 7-8 8 2 2 10l-6 1ZM16-21q0-8 7-7 8 3 1 9Z" fill="#e23a24"/>
    <path d="M2-32l3-3 4 3-3 4ZM-11-31l-4-6 5 2ZM-7-18l4-5 3 5-3 3ZM26-34l3-4 2 4Z" fill="#a73822"/>
    <path d="M-9 1l-6-8 9 5-4-13M6 0l6-9-2 8 7-3" fill="none" stroke="#143426" stroke-width="1.6"/>
  </g>`;
}

// Coordinates follow the lower 468 pixels of the wide skyline shot.
export const SKYLINE = `<svg viewBox="0 0 720 468" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" ${ink}>
<defs>
  <linearGradient id="snow" x2=".4" y2="1"><stop stop-color="#e1f8fa"/><stop offset=".4" stop-color="#c7deef"/><stop offset="1" stop-color="#829aba"/></linearGradient>
  <linearGradient id="dome"><stop stop-color="#9f7927"/><stop offset=".44" stop-color="#f8da58"/><stop offset="1" stop-color="#9d782d"/></linearGradient>
  <linearGradient id="glass"><stop stop-color="#86acbf"/><stop offset=".48" stop-color="#d4eff3"/><stop offset="1" stop-color="#7393ab"/></linearGradient>
  <linearGradient id="meadow" x2=".12" y2="1"><stop stop-color="#258e43"/><stop offset=".33" stop-color="#7bc554"/><stop offset=".67" stop-color="#36a644"/><stop offset="1" stop-color="#208442"/></linearGradient>
  <linearGradient id="trail" x2="0" y2="1"><stop stop-color="#969055"/><stop offset="1" stop-color="#726c43"/></linearGradient>
</defs>
<path d="M-20 459H740V830H-20Z" fill="#248942"/>
<path d="M59 468q-56 71-70 193v149h406Q251 643 194 468" fill="#726c43" stroke="#141711" stroke-width="4"/>
<path d="M-20 588Q237 440 750 521V850H-20Z" fill="url(#meadow)" stroke="#0c1911" stroke-width="8"/>
${flowers(440,504,1.15)}${flowers(683,520,1.4)}${flowers(31,598,1.4)}${flowers(307,633,1.5,-1)}${flowers(709,663,1.4)}
<g stroke="#364b5b" stroke-width="3">
  <path d="M-6 185C69 144 89 102 117 110Q170 127 269 213L432 360H-6Z" fill="url(#snow)"/>
  <path fill="#ebfbfb" opacity=".56" stroke="none" d="M0 188Q52 169 64 153L47 183 94 161 54 212 106 181 98 207 137 162 113 170 109 140 165 168 153 151 196 163Q116 98 101 115Z"/>
  <path fill="#718aad" stroke="none" opacity=".45" d="M62 248l55-66-19 40 32-25-16 32 42-25-41 55-47 25ZM173 167l55 42-21-8 20 25-47-33ZM245 217l80 66-46-23 31 40-66-48Z"/>
  <path d="M0 181Q48 160 58 153L63 158 69 154M76 165q7-9 12-5t7-2M70 149l11-9-8 10 15-14M111 143l3 7m1 5 38 24-3-15M153 148l14 5 2-2 40 13M114 166l17 18m-10-1 15 41m35-44 25 20-7-13m-11-6 43 34M156 202l16 11" stroke-width="1.4" fill="none"/>
  <path d="M156 369v-53q1-10 21-15l50-17 67 13 67 51v32" fill="#879ab4"/>
  <path d="M194 326q-12-25 2-46l23-31 16 1 10 42 61 21-5 24Z" fill="#839ab8"/>
  <path d="M205 299l12-50 13-1 14 51 49 15H155Z" fill="#cbdaea"/>
  <path d="M221 236l3-16 3 16q16 3 4 12h-15q-12-9 5-12Z" fill="#a8b4c0"/>
  <path d="M211 241q10-4 24 0m-11 14 1 2m0 6 1 4m1 5 1 3m0 7 1 7M190 297q22 7 68 2m-86 14 13-8m13 10 6-10m38-2 3 12m21-9 9 9" fill="none"/>
  <path d="M147 316l153 1-12 15-141-1Z" fill="#323c4a"/><path d="M170 317v12m30-10v11m31-11v12m29-12v10" stroke="#d2dfe7" stroke-width="2"/>
</g>
<g stroke="#171b27" stroke-width="3.5">
  <path d="M-7 236l25-17q3-36 30-37 25 1 29 34l42 20 2 55H-7Z" fill="#929893"/>
  <path d="M18 219Q16 187 46 183Q73 184 77 218Q46 206 18 219Z" fill="url(#dome)"/>
  <path d="M47 176v8m-1 0q-13 10-14 28m15-28-1 26m3-25q7 3 10 25m-17-23q-17 12-17 27m29-26q11 8 15 27" stroke-width="1.8" fill="none"/>
  <path d="M-5 232l24-14q28-13 57-3l41 18 3 18-45-14-57 1-23 12Z" fill="#97aecb"/>
  <path d="M-4 240l23-14 56-2 42 15M19 218l1 26m55-29 1 26" fill="none" stroke-width="2"/>
  <path d="M0 249l20-12 55-1 44 14v26H0" fill="#c4c59f" stroke="none"/>
  <path d="${repeat(9, i => `M${i * 13} 275q1 ${-46 + Math.abs(i - 4) * 5} 9 0`)}" stroke-width="2.4" fill="#697158"/>
  <path d="M-5 280Q78 275 149 274q5 0 5 12l3 97H-6" fill="#d7c98e" stroke="#15120c" stroke-width="5"/>
  <path d="M0 304l28-8 63 1 60-3M1 348l62-7 87-1M41 318l23-5 70 1M3 286h91m15-3 34-1" stroke="#f5ebc6" stroke-width="7" opacity=".63"/>
  <path d="M-2 300l83-4 60-1M0 320l72-3 70 1M-2 344l119-7 35 1M-1 361l116-3M17 280l1 18m38-19 3 18m35-20-1 18m40-20 2 12M7 299l-2 14 1 6m25-20 1 19m41-21 2 20m42-22-1 9 2 3-1 10M10 320l2 21m36-22 1 21m51-22 1 14m39-13 2 18M26 343l3 17m44-21 1 19m43-20-1 17M57 281l7 7 5-3M1 335l7-5m44 0 7 4m67 6 8 4" fill="none" stroke="#423319" stroke-width="1.8"/>
  <path d="M14 283l6 3-5 6ZM43 320q12-6 5 9Zm81 8q4-15 7-6l-3 1 1 7-3-1-1 5Z" fill="#748353" stroke-width="1.4"/>
</g>
<g stroke="#162637" stroke-width="3">
  <path d="M391 369q-18-79 2-144l17-47 1 25 38-1 1-50q37 17 33 57l4 163Z" fill="#848eb8"/>
  <path d="M417 365V211l34-1 3 155" fill="#364749"/>
  <path d="M450 197q25 4 33 19l6 162-35-8Z" fill="#c9d9c0"/>
  <path d="M410 373V171m40 29-1-62m1 39q26-2 33 25M405 200l-9 119 7 37" fill="none" stroke-width="2"/>
  <path d="${repeat(14, i => `M460 ${211 + i * 10}q14 3 23 ${10 - i * .65}M${397 - Math.sin(i / 5) * 9} ${220 + i * 9}l6-1`)}" fill="none" stroke-width="3.6" opacity=".85"/>
  <path d="M486 374l1-102 15-9v-22l25-24 1 175M490 304q6-19 16 0l4 67m-7-109 11-2 3 105" fill="#bed3e8" stroke-width="2"/>
  <path d="M510 410l-9-30-40-24-82-8-22 38Z" fill="#b8b79a"/>
  <path d="M374 357h10v5h-10zm18 1h10v5h-10zm16 0h7v10h-7zm21 4h12v8h-12zm20 2h5v12h-5zm11 3h10v5h-10z" fill="#6c7469" stroke-width="1.5"/>
  <path d="M479 397q-12-24-4-26l5 5q4-17 14-7l-1 7q8-4 10 12l7-8 8 11v17Z" fill="#7aab61" stroke-width="1.6"/>
  <path d="M558 405l-4-195 47-20 43 43-3 180Z" fill="#b2cee6"/>
  <path d="M600 191l4 204m-15-198 6 188m-15-183 5 182m22-186 6 201m-35-178 23-23m-26 47 27-31m-20 50 19-22m-17 40 18-21m-25 48 24-28m-23 59 25-29m-26 48 26-19m-22 36 22-16" fill="none" stroke-width="1.6"/>
  <path d="M520 430l9-217q31-14 60-2l-2 210Z" fill="url(#glass)" stroke-width="4"/>
  <path d="${repeat(25, row => repeat(10, col => `M${535 + col * 5.3 - row * .25} ${214 + row * 8.5 + (col - 5) ** 2 * .17}l.3 ${3.3 + (col % 2) * .8}`))}" stroke="#142133" stroke-width="2.8"/>
  <path d="M642 213l84 8v187h-84Z" fill="#507991"/>
  <path d="${repeat(9, i => `M655 ${223 + i * 11}l65 3M${659 + i * 8} 218v100`)}" stroke-width="1.5"/>
  <path d="M661 226h5v8m40-5q6-5 3 1l-4 5h6" stroke="#f8807b" fill="none" stroke-width="2"/>
  <path d="M677 306V183q8-6 19 1l6 121M662 396l-1-86 62-5v100" fill="#bdd8dc"/>
  <path d="${repeat(12, i => `M682 ${191 + i * 8}q5-3 10 0`)}M666 320l53-6m-51 79v-63l16-2 3 58m6-1-2-55 14-2 1 60" fill="none" stroke-width="2"/>
  <path d="M681 307l-4-12q-10-10 13-10t10 11l-3 10Z" fill="#7b97ac"/>
  <path d="M616 415l-3-182q28-20 42-48l5 228Z" fill="url(#glass)" stroke-width="4"/>
  <path d="${repeat(6, col => repeat(15, row => `M${618 + col * 6 + row * .25} ${239 - col * 5 + row * 11}l.3 4`))}" stroke="#091929" stroke-width="3.4"/>
  <path d="M155 339l181 31-14 23-167-31" fill="#97abc4"/>
  <path d="M234 364l167-112-107 137m-55-28 157-77m-156 77 151-55m-108 60 109-103-74 105m18 1 56-94" fill="none"/>
  <path d="M297 411l86-107 19-50-7 55-74 102Z" fill="#e1ebef"/>
</g>
<g stroke="#070b0b">
  <path d="M200 407q153-58 337 20l-70 58H204Z" fill="#9cb849" stroke-width="5"/>
  <path d="M325 429q47-40 85-33l18 4q-33 11-56 46" fill="url(#trail)" stroke-width="2"/>
  <path d="M-10 378Q146 295 445 474H-10Z" fill="url(#meadow)" stroke-width="7"/>
  <path d="M58 474Q90 399 161 364l24 3q-10 56 14 107Z" fill="url(#trail)" stroke-width="3"/>
  <path d="M83 457l17-12 15 1m14 11 17-10 24 4m-58-23 18-12 10 3m11-20 15-3m-34-2 15-12" fill="none" stroke="#b0aa7a" stroke-width="11" opacity=".5"/>
  <path d="M99 426q27-22 29 1m-10-20q23-3 18 16m-9 6q-17 7-5 13m-35 13q24-13 37 10m13 0q-5-19 38-14m-2-13q-24 3-18-21m-21-18q20-8 20 9m-9-22q19 4 13 13m3-18 11-1m-30 46q18 0 15 12" fill="none" stroke="#494428" stroke-width="1.5"/>
  <path d="M438 475Q621 352 734 372v103Z" fill="url(#meadow)" stroke-width="7"/>
  <path d="M-7 420q20-25 44-18l-20 25 29-11-4 21m163-26 19-12 48 2-32 17 16 20 31-11m195 41 58-21 24-28 25 18 47-35 27 8 43-18" fill="none" stroke="#a1d663" opacity=".25" stroke-width="16"/>
  <path d="M25 383l5 4 5-8m168 12 3 6 1-8m64 66 8-15 1 13 7-5m141-39 4-7 4 10 5-6m147 18 5 3 3-10m90-5 11-16-4 20 10-3" fill="none" stroke="#38672b" stroke-width="2"/>
</g>
${flowers(30,466,1.22)}${flowers(45,449,.67,-1)}${flowers(83,409,.76)}${flowers(232,438,.99,-1)}${flowers(220,456,.48)}${flowers(309,449,.65)}${flowers(339,467,.56,-1)}
${flowers(566,462,1.03)}${flowers(629,419,.67,-1)}${flowers(660,448,1.1)}${flowers(682,466,.73,-1)}${flowers(631,466,.68)}
</svg>`;

export const HOUSE = `<svg viewBox="0 0 720 162" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax slice" aria-hidden="true" ${ink}>
<rect width="720" height="132" fill="#0cd9ed"/>
<path d="M290 35l408-21-156 28 64 10-243 22Z" fill="#74edfa"/>
<path d="M591 0q-7 36 37 64l-17-6 18 30m-22-45 23 9 4 15M722 79q-27-27-32-67l-17 9-21-5-11 8m64 21-6 18-14 21" fill="none" stroke="#f3ffff" stroke-width="4"/>
<g stroke="#302e25" stroke-width="2.6" transform="translate(0 24)">
  <path d="M-4 39l23-3 65 72H-6" fill="#ebe2ca"/><path d="M-6 57q16-9 17 10v43H-6" fill="#183d43"/>
  <path d="M20 72h18v13H20Z" fill="#e88919" stroke="none"/><path d="M25 78l5-2 4 6m-4-6-3 6" fill="none" stroke="#fff"/>
  <path d="M412 24l69 13 26 16 1 51h-97" fill="#bdb79b"/><path d="M409 18l74 11 32 25-2 9-33-21-71-9Z" fill="#b96937"/>
  <path d="M422 50l64 4v33l-64-10Zm65 5 12 8v22l-11-6Z" fill="#a4ae9e"/>
  <path d="M448 115V74q13-13 22 0 13-6 21 9 15-8 20 6 18-7 30 11l32 15" fill="#31542c"/>
  <path d="M52-6h324l74 27v98H52Z" fill="#d6ccae"/>
  <path d="M376-4v122l74-3V18Z" fill="#b7ae90"/>
  <path d="M54 32h318M58 85h149m44 0h119m-281 12H69V74h12m210 21h-6V83h16m17 12h-7V83h14m16 12h-7V83h13m50-26h-10v10h13m29 11h14" stroke="#aa9e7d" fill="none"/>
  <path d="M85-6h103v63H85Zm196 5h72v74h-72Zm106 6 20 8v44l-20-9Zm44 20 13 6v31l-13-7Z" fill="#6d6d60"/>
  <path d="M94 2h88v50H94Zm195-5h57v73h-57Zm102 9 10 6v40l-10-5Z" fill="#9f9a84"/>
  <path d="M95 0h86v50H95Z" fill="#657476" stroke="none"/><path d="M98 4v41l39-42h13l-29 36 58-21V2Z" fill="#8f9b99" stroke="none"/>
  <path d="M111 0v52m51-52v52m134 0v17m22-18v19" fill="none"/>
  <path d="M292 0h58v48h-58" fill="#b9b8ac"/><path d="M297 13h51m-51 8h51m-51 9h51m-51 8h51" stroke="#96937f" stroke-width="2"/>
  <path d="M208 0h47v125h-47Z" fill="#b3a789" stroke="#928565"/><path d="M213 1h32v66l-32 6Z" fill="#c7bda1" stroke="none"/>
  <path d="M410 101V55l13 8v40" fill="#998663"/>
  <path d="M495 91V14h15l-4 4h-7m36 96V44h12q0 6-8 3m40 52V65h6m16 24V72h5" fill="none" stroke="#182228" stroke-width="3"/>
</g>
<path d="M0 111L88 94 210 121 268 112 346 123 415 92 540 112 720 92V162H0Z" fill="#342a22"/>
<path d="M-4 106Q20 112 55 98L96 93 155 112Q219 130 250 115C284 100 283 130 330 122L364 118Q390 86 461 97L536 111 597 110 692 91 728 93V117L697 114 684 129 687 117 649 120 646 154 639 124Q579 144 517 128L514 149 508 129 449 122 420 127 430 145 416 130 380 134 376 160 369 133 320 143 284 139 264 130 228 138 227 149 240 157 221 152 219 137 158 131 160 159 150 129 91 111 83 115 89 135 79 115 39 124 44 137 33 126-4 136Z" fill="#185711"/>
<path d="M-4 106Q20 112 55 98L96 93 155 112Q219 130 250 115C284 100 283 130 330 122L364 118Q390 86 461 97L536 111 597 110 692 91 728 93" fill="none" stroke="#617c24" stroke-width="6"/>
</svg>`;

// Transparent strata over the depth gradient. Opposite edges join at the same height.
export const EARTH_TILE = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240" ${ink}>
<path fill="#080606" opacity=".39" d="M0 42l46-2 29-9 61 5 19 8 47-3 23 6 49-4 19-6 27 5v24l-42 4-16 6-88-3-24 4-44-9-60-4L0 66ZM0 166l40 10 66-2 25-9 33-1 9 13 17-4 31-1 21-8 56-3 22 5v27l-16-1-62 8-59-4-76 8-28-7-48-1-31-3Z"/>
<path fill="#725c49" opacity=".19" d="M0 106l41-12 51-3 28 6 40-2 25 14 49-5 38-10 48 12v30l-31-7-26 5-26-4-45 4-13-7-43-3-25-8-28 5-43 1-40 14ZM20 23l45-13 64 12-51-5ZM191 223l44-13 56 1-25 8-35-1Z"/>
<g fill="none" stroke="#060504" stroke-width="3" opacity=".39">
<path d="M0 118l35-8 29 1 14-8 23 3 10-9 8 2m-43 6-3 9-16 7 1 14-18 13M0 202l29 3 17 9 16-1 12 8 34-6 28 4m48-99 32 4 19-13 28-2 17 9 17-5 23 5m-112 88 24-15 17 2 22 10 49-1M128 181l21-13 15-22 18-3 22-18m-37 21-13-4-21 6-9-13m-1-92 43-12 26 8 28-1 15-12 21-5m-40 19 5 13-6 16"/>
<path stroke-width="7" d="M8 56l24-2 12 4 21-6 22-2m58 7 31 4 25-5m35 6 57-7M12 184l31 4 50-1 14-6m82 5 28-4 25 2 26-10 39 4"/>
</g>
<path d="M13 90q17-13 25-5l8 9-15 4-16-1Zm90 74 6-11 12-3 10 6-4 7-21 3Zm158-82 6-10 7-2 13 5-4 9-12 3Zm-70-67 7-8 11 3-2 6-12 2Z" fill="#594b3b" stroke="#0e0a08" stroke-width="2" opacity=".34"/>
</svg>`;

const outline = `stroke="#100c10" stroke-width="3.4" ${ink}`;

// Weapons: the six from the reel plus three invented for characters the reel does not pair with one.
// effect: sweep = every missile on screen; victory = a sweep followed by a small barrage; wave = a ring from the dome; shield = dome over the city;
// auto = the battery fires by itself; slow = missiles crawl; freeze = missiles stop.
export const WEAPONS = {
  interceptor: { name: 'מיירט ענק', effect: 'sweep', desc: 'מפוצץ את כל מה שבשמיים', reel: true,
    svg: `<g transform="rotate(6 50 50)" stroke="#080609" stroke-width="1.65" ${ink}>
      <path d="M46 26l-2 3-1 7 4-5m7-6 3 3 1 6-4-3" fill="#fffdf2" stroke-width=".85"/>
      <path d="M46 95V16Q47 5 50 2q2 1 4 14v79q0 3-2 3h-4q-2 0-2-3Z" fill="#e1dede"/>
      <path d="M47 15h1.8v77H47Z" fill="white" stroke="none"/><path d="M52 15h1v76h-2Z" fill="#aca9aa" stroke="none"/>
      <path d="M46 13Q48 4 50 2l1 11Z" fill="#a3a0a0" stroke-width="1"/><path d="M51 13l-1-10 3 10ZM46 89q4 2 8 0v7q0 2-2 2h-4q-2 0-2-2Z" fill="#080609"/>
      <path d="M49 25h1.7v7H49Z" fill="#fff" stroke-width=".65"/></g>` },
  joint: { name: 'ג׳וינט ענק', effect: 'slow', desc: 'הטילים נהיים רגועים. מאוד', reel: true,
    svg: `<g stroke="#130b08" stroke-width="1.35" ${ink}>
      <path d="M48 81l6 1-.3 15q-2 2-4.2 0Z" fill="#ede2be"/><path d="M51 82l.2 14h2.4" fill="none" stroke-width=".65"/>
      <path d="M41 14q1-4 7-5l7 .6q4 2 3 6l-1 35-2 25-.5 7q-3 1-6.5-1l-2-18-2-28Z" fill="#856b56"/>
      <path d="M42 14q1-3 4-3l5 71-2-.8-4-46Z" fill="#a18b78" stroke="none"/>
      <path d="M50 10q8 0 7.5 5l-1 36-2.8 31-2 .2 2-56 .2-11Z" fill="#594637" stroke="none"/>
      <path d="M48 15l-.8-5Q44 7 44 2q4 2.6 7 .9T50 10l-1 5" fill="#907762"/>
      <path d="M44 18q4 3 9 .6" fill="none" stroke-width=".7"/>
      <path d="M53 21l1 2-1 1-1-1 2-.5m-9 3q2-1 2 1t-2-1m3 7 1 .4m-1 9q-1 1 1 2t-1-2m4 10q2 0 1 1t-1-1m-4 6q2 0 2 2t-2-2m2 10 1 1m0 6 .2-.2" stroke="#c6b689" stroke-width=".5" fill="none"/></g>` },
  gold: { name: 'טיל זהב מוכתר', effect: 'sweep', coins: 10, desc: 'מנקה הכל ומשלם 10 מטבעות', reel: true,
    svg: `<g stroke="#0d0908" stroke-width="2" ${ink}>
      <path d="M36 45L20 58l7 39 7-27 1 10q15 6 31 0l1-13 4 30 10-35-14-20Z" fill="#d9910b"/>
      <path d="M22 59l12-11v4l-10 8 3 31Zm46 7 2 1 1.5 21Z" fill="#ffe988" stroke="none"/>
      <path d="M34 79l-.5-56 1-4L51 2l17 16-2 62q-15 6-32-1Z" fill="#e39a0c"/>
      <path d="M36 24l4 1-1 55-4-1Zm14-19 4 16-2 60-3-.5Zm11 15-2 60-1-1 1-58Z" fill="#ffcf49" stroke="none"/>
      <path d="M38 43l1-17m-1 23v1m-1 4-.5 19" stroke="#fff9b3" stroke-width="1.4"/>
      <g stroke-width=".85" fill="none">
        <path d="M34 21q16 3 34-3M34 26q18 4 34-2M34 74q16 6 32 0M37 76l-1 4m5-3v4m5-4v5m4-5 1 5m3-5 1.5 5m3-6 2 5m2-6 1.5 5"/>
        <path d="M51 3Q40 21 49 38q-8-6-14-19Z" fill="#862812"/>
        <path d="M39 15l8-4-2 6Zm-3 3 9 2-6 3Zm5 7 4-2v5Zm2 5 3-1 1 5ZM54 8q-4 6 8 9l-2 2q3-2-1-4Z" fill="#fff6ca"/>
        <path d="M55 9q-2 4 1 4l1-1" fill="#121017"/>
        <path d="M43 63l1-15 5 10 1-12 5 11 4-11-.5 15M43 66c0-4 15-5 15-2s-15 5-15 2Z"/>
      </g></g>` },
  star: { name: 'מגן דוד', effect: 'shield', desc: 'כיפה שקופה מעל העיר ל־8 שניות', reel: true,
    svg: `<g fill="none" ${ink}>
      ${['M6 53Q39 37 73 13Q70 44 83 65Q55 57 6 53Z', 'M22 25Q70 30 94 39Q54 57 26 86Q32 61 22 25Z'].map(d =>
        `<path d="${d}" stroke="#140c08" stroke-width="9"/><path d="${d}" stroke="#845116" stroke-width="6.5"/><path d="${d}" stroke="#d4a542" stroke-width="3.6" transform="translate(-.6 -1)"/>`
      ).join('')}
      <path d="M9 52l10-5m19-19 11 1m-22 48 1-18m43-43-14 8m22 12 10 1M64 60l11 2" stroke="#fff4a4" stroke-width="1.8"/></g>` },
  brain: { name: 'מוח', effect: 'auto', desc: 'הסוללה מיירטת לבד 6 שניות', reel: true,
    svg: `<g ${outline}>
      <path d="M9 72Q1 56 7 45q3-24 23-28 5-7 14-4l13 2q5-3 10 5 15 3 21 25 14 20-2 34-17 16-38 5-9 2-16-1-18-1-23-11Z" fill="#fc8510"/>
      <path d="M9 64q11 14 20 11Q22 49 48 31 33 50 32 77l11 3q-4-11 8-16 7-1 14 4 18-15 11-27l10 6q17 19-10 32-17 9-30-1l-1 4-20-3Z" stroke="none" fill="#e95b07"/>
      <path d="M6 51q6-24 32-30l13 6q17-9 26 1M31 82Q19 49 51 27q15-1 12 22M45 84q-7-27 11-20l9 5q11-7 12-18 4-7 12-4M61 64l3-9m-8-38 3 5m14 1q12 7 10 20" stroke-width="1.65" fill="none"/>
      <path d="M12 52l-1-6 9 1 3 5 5-1M16 39l6-1 4 3 5-1m-6-10 9 4 2 4M20 60l9 5 13 3m-31-5 4 5 1 5m8-1 4 3m4-22 8 5 14-1 5-3M38 47l6 1 1-8 9 1 4-3M41 31l7-2 2 4 9-1m-2 14-6 2-4 4m-7-34 8 4 6-1m8 12 10-1 1-4m-5 11 9-2m-10 9 10-3m-12 9 6-2m-4 13 6-4m9-3 4-4m-9 18 11-8 1-4m-34 11 1 5 6 2 2 5m7-4 4-4 4 1 5-5m-37 4 5 6 4 1" fill="none" stroke="#ffe49e" stroke-width="1.3"/>
    </g>` },
  victory: { name: 'ניצחון מוחלט', effect: 'victory', desc: 'מפיל הכל ומכריז ניצחון. עד המטח הבא', reel: false,
    after: 'ניצחון כמעט מוחלט. זה בגלל הקודמים',
    svg: `<g stroke="#120d08" stroke-width="2.4" ${ink}>
      <path d="M30 22q-15-1-13 12t17 11M70 22q15-1 13 12t-17 11" fill="none" stroke-width="5"/>
      <path d="M30 22q-15-1-13 12t17 11M70 22q15-1 13 12t-17 11" fill="none" stroke="#e9a512" stroke-width="2"/>
      <path d="M27 12h46v14q0 28-23 33Q27 54 27 26Z" fill="#f3b71b"/>
      <path d="M33 16q0 24 13 36" fill="none" stroke="#fff4b8" stroke-width="3"/>
      <path d="M62 16q1 25-10 37" fill="none" stroke="#c07a0a" stroke-width="3"/>
      <path d="M50 22l3.5 7 7.5 1-5.5 5 1.5 7.5L50 39l-7 3.5 1.5-7.5-5.5-5 7.5-1Z" fill="#fff"/>
      <path d="M45 59h10l2 13H43Z" fill="#d9910b"/>
      <path d="M31 72h38l2 14H29Z" fill="#5a3a22"/><path d="M38 76h24v5H38Z" fill="#f3b71b" stroke-width="1.4"/></g>` },
  mic: { name: 'מיקרופון', effect: 'wave', desc: 'גל קול שמפיל כל מה שבדרך', reel: true,
    svg: `<g transform="rotate(-4 50 50)" stroke="#100c10" stroke-width="2.5" ${ink}>
      <path d="M30 23C29-2 69-6 69 23L66 37H33Z" fill="#0c080c"/>
      <path d="M32 21Q35 0 57 6l6 6q-12-6-20 7Z" fill="#362629" stroke="none"/>
      <path d="M24 30L51 18l24 15-1 25-24 13-26-15Z" fill="#a72816"/>
      <path d="M26 31l24-11v22L26 55Z" fill="#f94423" stroke="none"/>
      <path d="M51 22l1 21 20 12-1-20Z" fill="#db351f" stroke="none"/>
      <path d="M29 55l22-12 20 12m-20-12V21" fill="none" stroke-width="1.5"/>
      <path d="M32 48V34l12-6v14m14-12 10 6v12m-10-12v8" fill="none" stroke="#fff3e2" stroke-width="2.6"/>
      <path d="M42 57q7-5 15 0l1 37q-7 7-16 0Z" fill="#392a2c"/>
      <path d="M45 59v30" stroke="#645150" stroke-width="2"/><path d="M44 91q6-4 12 0" fill="none" stroke-width="1.2"/>
    </g>` },
  soup: { name: 'סיר מרק', effect: 'shield', desc: 'כיפת מרק עוף מעל העיר ל־8 שניות', reel: false,
    svg: `<g ${outline}>
      <path d="M20 52Q0 42 3 58q2 6 17 7m61-14q21-10 16 6-3 6-16 7" fill="none" stroke-width="5"/>
      <path d="M12 42l6 37c6 16 61 16 65-2l5-36Z" fill="#c7301e"/>
      <path d="M16 48l5 29q4 9 27 8l-2-31Z" fill="#f04e2e" stroke="none"/>
      <path d="M73 52q1 32-7 33l13-6 6-33Z" fill="#8a201b" stroke="none"/>
      <ellipse cx="50" cy="42" rx="39" ry="12" fill="#f9d877"/>
      <path d="M55 47L77 12q6-7 10-1l-1 5-26 32" fill="#b17b48" stroke-width="2.6"/>
      <path d="M22 44q7-11 25-6m-20 8 6 1m17-2 6 2m12-4h9" fill="none" stroke="#df8316"/>
      <path d="M41 43l-5-7 8 1 5 7Z" fill="#86a94b" stroke-width="1.6"/>
      <path d="M29 27C13 14 38 16 28 6M46 27c-9-10 8-11 2-22m11 21q-3-6 4-11M23 59l2 10m1 5 .3 1" fill="none" stroke="#fff4da"/>
      <path d="M34 78l3 3m1-5 4 4m20-4 5-5m-6 10 5-6" stroke="#892618" stroke-width="1.5"/>
    </g>` },
  slipper: { name: 'כפכף של אמא', effect: 'auto', desc: 'הסוללה מיירטת לבד 6 שניות', reel: false,
    svg: `<g transform="rotate(24 50 50)" ${outline}>
      <path d="M31 80Q36 65 27 37C15-9 79-9 77 31L68 80c-2 23-41 23-37 0Z" fill="#294567"/>
      <path d="M29 76Q34 58 24 32C15-2 74-9 74 25L64 77c-4 18-39 18-35-1Z" fill="#69b6c8"/>
      <path d="M31 33C18 4 77-5 63 37L55 76c-4 10-23 9-20-1Z" fill="#a9d7d5" stroke="#46889c" stroke-width="1.4"/>
      <path d="M31 58C22 43 30 34 49 23q26 12 19 30l-6 5q1-15-13-24-16 12-13 23Z" fill="#ec4726" stroke-width="2.6"/>
      <path d="M30 46q5-12 17-17m6 0 4 3" stroke="#ffc991" fill="none" stroke-width="2"/>
      <path d="M39 68l12-5m-13 9 16-6m-14 9 12-4m16-7 4-3m-4 8 3-2M39 17l6-3" stroke="#31607f" stroke-width="1.5"/>
    </g>` },
  flash: { name: 'פלאש של צלם', effect: 'freeze', desc: 'מקפיא את השמיים ל־3 שניות', reel: false,
    svg: `<g transform="rotate(-8 50 50)" ${outline}>
      <path d="M10 40h16V29h30l6 10h25l3 43-71 4-9-5Z" fill="#424251"/>
      <path d="M11 41l10 6 66-3 1 9-65 4-12-6Z" fill="#9799a6" stroke-width="2"/>
      <path d="M21 47v38m6-20h6m-6 5h5m-4 5h4" fill="none" stroke-width="2"/>
      <path d="M70 36l1-5h9v6Z" fill="#df4628"/>
      <circle cx="58" cy="66" r="21" fill="#9491a3"/><circle cx="60" cy="66" r="15" fill="#356083"/>
      <circle cx="61" cy="67" r="9" fill="#192234"/><path d="M52 62l5-4m6-1h1" stroke="#c1faff"/>
      <path d="M42 3l6 14 18-9-8 14 22 3-22 6 5 12-15-7-6 14-4-14-20 5 12-12-19-9 22 1-4-14 11 10Z" fill="#ffcf36" stroke-width="2.4"/>
      <path d="M42 16l5 7 10 2-10 3-4 9-2-9-9-4 9-1Z" fill="#fffbe4" stroke="none"/>
    </g>` },
};
export const weaponSvg = (id) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${WEAPONS[id].svg}</svg>`;

// SVG string -> decoded Image for drawImage. Cached per string.
const imgCache = new Map();
export function svgImage(svg) {
  if (imgCache.has(svg)) return imgCache.get(svg);
  const src = svg.startsWith('<svg') && !svg.includes('xmlns') ? svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"') : svg;
  const img = new Image();
  const p = new Promise((res) => { img.onload = () => res(img); img.onerror = () => res(null); });
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
  const entry = { img, ready: p };
  imgCache.set(svg, entry);
  return entry;
}

// Calls back when devicePixelRatio changes (zoom, moving to another screen) even if the CSS size does not.
export function watchDpr(cb) {
  let mq;
  const arm = () => {
    mq?.removeEventListener('change', onChange);
    mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    mq.addEventListener('change', onChange);
  };
  function onChange() { arm(); cb(); }
  arm();
}
