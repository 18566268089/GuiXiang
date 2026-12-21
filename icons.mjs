const strokes={
arrow:"M5 12h14m-6-6 6 6-6 6",back:"M20 12H4m7-7-7 7 7 7",close:"m6 6 12 12M6 18 18 6",
leaf:"M6 17C2 11 6 5 14 5q5 0 7-2-1 18-12 16M3 21Q9 13 16 9M10 14l.5-4m1 3 4 .5",
home:"M2 10Q8 8 12 3q4 5 10 7l-2 1H4ZM5 11v10h14V11m-9 10v-6h4v6",
shop:"M4 11v10h16V11M2 9l2-6h16l2 6q-2 4-5 1-3 4-5 0-2 4-5 0-3 3-5-1ZM9 21v-6h6v6",
work:"M3 7h18v13H3ZM8 7V4h8v3M3 11q9 5 18 0m-9 1v3",
coin:"M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9h6v6H9Z",
heart:"M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6Z",
book:"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v13M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1",
paper:"M6 4q5-1 15 0v14q0 3-3 3H5m1-17v14a2 2 0 1 1-4 0V9h4m4-1h7m-7 4h7m-7 4h4",
bag:"M8 5 7 2h10l-1 3m-9 2h10c0 3 5 5 5 10 0 4-4 5-10 5S2 21 2 17c0-5 5-7 5-10ZM9 12l3 3 3-3m-3 3v4m-3-3h6",
tea:"M2 9h15v4q0 6-7 6H9q-7 0-7-6ZM17 10h2a3 3 0 0 1 0 6h-2M6 21h12M7 6Q5 4 7 2m5 4q-2-2 0-4",
fish:"M6 12q9-13 16 0-7 13-16 0ZM6 12 2 7v10Zm9-5q-4 5 0 10m2-6v1",
food:"M2 11h20q-1 9-10 9T2 11Zm6 10h8m-10-10q0-6 6-6t6 6m-3-5 6-4",
sun:"M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
moon:"M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12ZM17 3v6m-3-3h6",
flower:"M12 7c-6-8-12 2-5 5-8 4 0 12 5 5 3 8 12 1 5-5 8-3 0-12-5-5ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
tree:"M7 17C1 17 1 9 6 8 5 1 17 0 18 8c5 0 6 9-1 9m-5-7v12m-4-10 4 4 4-4",
camera:"M2 7h5l2-3h6l2 3h5v13H2Zm14 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
star:"m12 2 3 6.5 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z",
chat:"M3 17V5q0-2 2-2h14q2 0 2 2v11q0 2-2 2h-9l-7 4ZM7 9h10M7 13h6",
gift:"M3 9h18v4H3Zm2 4v8h14v-8M12 9v12m0-12Q3 8 6 4t6 5q4-9 6-5t-6 5",
person:"M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0Z",
clock:"M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 6v6l4 2",
bed:"M2 5v15m20 0v-6q0-5-4-5H9v6m-7 0h20M7 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
cloud:"M6 18a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8Z",
rain:"M5 15a4 4 0 0 1 0-8 7 7 0 0 1 13 0 4 4 0 0 1 1 8ZM8 18l-2 3m7-3-2 3m7-3-2 3",
snow:"M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3",
settings:"M14 2l1 3 3 1 3-1 2 4-3 2v2l3 2-2 4-3-1-3 1-1 3h-4l-1-3-3-1-3 1-2-4 3-2v-2L1 9l2-4 3 1 3-1 1-3Zm2 10a4 4 0 1 0-8 0 4 4 0 1 0 8 0Z",
music:"M8 17V5l12-3v12M8 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-3a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 9l12-3",
mute:"m3 9 4 0 5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6",
check:"m4 12 5 5L20 6",map:"M2 5l7-3 6 3 7-3v16l-7 3-6-3-7 3ZM9 2v6m0 6v4m6-13v6m0 5v5M5 12q2-3 5-1l4 2q3 2 5-3",
save:"M3 3h14l4 4v14H3ZM7 3v6h9V3M7 21v-8h10v8",
energy:"M13 2 4 14h7l-1 8 10-13h-8Z",
down:"M12 2v14m-6-6 6 6 6-6M3 17v4h18v-4",up:"M12 16V2m-6 6 6-6 6 6M3 17v4h18v-4",
smile:"M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM8 14q4 6 8 0M9 9v1m6-1v1",
info:"M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 11v6m0-10v.5",
pin:"M12 22S4 15 4 9a8 8 0 1 1 16 0c0 6-8 13-8 13Zm3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
lock:"M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
}
export const icon=k=>'<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="'+(strokes[k]||strokes.leaf)+'"/></svg>'
// 纸页右上角的桃枝。只在弹层页眉使用。
export const blossom=`<svg class="blossom" viewBox="0 0 146 64" aria-hidden="true">
<defs><g id="petal">
 <path d="M0 0C-7-3-7-10-3-10Q0-11 1-8Q7-11 7-6Q7-3 0 0" fill="#f2a5a2"/>
 <path d="M-3-7Q0-6 0 0Q-4-4-3-7" fill="#ffcec0"/>
</g>
<g id="bloom">
 <use href="#petal"/><use href="#petal" transform="rotate(73)"/><use href="#petal" transform="rotate(139)"/>
 <use href="#petal" transform="rotate(218)"/><use href="#petal" transform="rotate(290)"/>
 <circle r="3.4" fill="#cd7464"/><path d="M0 0L-3-4M0 0L4-3M0 0L1 4" stroke="#fce2a5" stroke-width="1.6"/>
</g></defs>
<path d="M149 10Q113 36 78 32T7 47Q42 27 76 30T148 3M89 31Q74 23 69 11Q80 27 98 29" fill="#99674b"/>
<path d="M59 31Q42 27 40 17Q58 15 59 31M97 25Q93 10 115 10Q111 22 97 25M79 32Q72 48 48 47Q62 31 79 32" fill="#87a36b"/>
<use href="#bloom" transform="translate(31 38) rotate(9) scale(.79)"/>
<use href="#bloom" transform="translate(69 14) rotate(-15) scale(.94)"/>
<use href="#bloom" transform="translate(88 34) rotate(-21) scale(1.34)"/>
<use href="#bloom" transform="translate(104 39) rotate(13) scale(.92)"/>
<path d="M45 58q3-11 11-6-1 7-11 6M9 27q8-9 12-3-3 5-12 3" fill="#f3b4a8"/>
</svg>`
export const player=`<svg viewBox="0 0 60 84" aria-hidden="true">
<ellipse cx="30" cy="78" rx="22" ry="4.6" fill="#2b2f21" opacity=".34"/>
<g stroke="#443b2b" stroke-width="2" stroke-linejoin="round">
<path class="leg-one" d="M22 54l-2 19q-5 7 8 5l3-21" fill="#435649"/>
<path class="leg-two" d="M32 54l1 22q14 2 7-4l-1-18" fill="#455b50"/>
<g class="body"><path d="M21 34q-8 11-7 24l29 2q2-17-5-27" fill="#fff2ce"/>
<path d="M39 38q7-1 9 13l-3 5q-5 3-5-6" fill="#ffcf96"/>
<rect x="15" y="34" width="23" height="26" rx="6" fill="#a46132"/>
<rect x="16" y="46" width="21" height="10" rx="3" fill="#d89652"/>
<path d="M19 40h15m-8 5v4" stroke="#ffce79"/>
<ellipse cx="33" cy="23" rx="15" ry="14" fill="#fed1a1"/>
<path d="M43 17q-1 9-13 11l-6 7Q7 33 10 20l-5 2 6-9-2-5 12 1Q19 4 26 2l1 4Q39 0 48 12l5 10z" fill="#433228"/>
<path d="M45 24v2" stroke-linecap="round"/>
<path d="M15 18q5-8 13-7" stroke="#886546" fill="none"/>
</g></g></svg>`
