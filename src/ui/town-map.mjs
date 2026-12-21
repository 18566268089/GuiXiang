import {icon} from '../shared/icons.mjs'
import {bus,showTime} from '../systems/travel/trip.mjs'
import {districts,locations,mapText} from '../data/maps.mjs'

// 小图章也用在镇图上，沿着屋顶和路边认出各处。
const drawings={
  ownShop:`<path fill="#ffe2a7" d="M9 17h46v28H9z"/><path fill="#ae6853" d="M4 22 11 5h42l7 17q-4 8-11 0-5 8-11 0-6 8-12 0-6 8-11 0-7 8-11 0z"/><path d="M20 6l-3 14M32 6v15M44 6l3 14" stroke-width="5" stroke="#ffebbe"/><path fill="#84a39a" d="M23 45V29h18v16z"/>`,
  seedShop:`<g transform="rotate(12 43 25)"><rect x="27" y="6" width="28" height="39" rx="2" fill="#e4ad6e"/><path d="M27 12h28" stroke="#bf6846" stroke-width="4"/></g><g transform="rotate(-9 23 25)"><rect x="8" y="4" width="31" height="42" rx="2" fill="#f4d29b"/><path d="M9 11h29" stroke="#799769" stroke-width="4"/><circle cx="24" cy="28" r="11" fill="#fff2ce" stroke="none"/><path fill="#94b867" d="M24 35q-3-13 8-14 1 9-8 10-2-9-10-8 1 8 10 8z"/></g><ellipse cx="47" cy="41" rx="6" ry="3" fill="#f7dea6" transform="rotate(-30 47 41)"/><ellipse cx="56" cy="45" rx="5" ry="3" fill="#f7dea6"/>`,
  parcel:`<path fill="#cb9056" d="M5 16 29 8l30 8v24l-25 8-29-7z"/><path fill="#efbe7e" d="M5 16l29 8v24L5 41z"/><path fill="#ffdc9b" d="M5 16 29 8l30 8-25 8z"/><path d="M48 43V20L19 12m0 32V20L44 12" stroke="#fff7cb" stroke-width="3"/><path d="M31 15Q15-1 16 9q2 6 15 6 20-4 12-10-6-3-12 10l11 3m-11-3-7 4"/><path fill="#fff1bc" d="m37 26 9-3v7l-9 3z"/>`,
  noodles:`<path stroke-width="3" d="M34 22 59 4M38 24 63 11"/><path fill="#fbf1cd" d="M5 24q4 17 18 19v4h18v-4Q55 40 59 24z"/><path d="M10 34q21 9 44 0" stroke="#5e9992" stroke-width="5"/><ellipse cx="32" cy="24" rx="27" ry="7" fill="#d2934f"/><path d="M12 26q13-10 20 0t20-3m-35 4q11-9 20 0" stroke="#ffe693" stroke-width="3"/><path fill="#8fa958" d="M24 23Q4 18 15 13q3-1 5 5-3-11 5-6l-1 11"/><path stroke="#a88560" d="M32 13q3-3 0-6t0-6m8 12q3-3 0-6"/>`,
  market:`<path stroke-width="4" d="M9 29Q13-8 32 18T53 29"/><path fill="#9cb665" d="M16 31Q-7 17 5 13q5-1 10 6-3-10 3-14 9 2 7 14 14-10 14-2l-7 15z"/><path d="M40 30Q34 7 45 8q8 1 3 11 14-10 13 2l-10 9z" fill="#6f9b64"/><circle cx="34" cy="24" r="10" fill="#ffcd75"/><circle cx="46" cy="26" r="8" fill="#d47c4d"/><path fill="#e0aa63" d="M5 25q26 4 54 0l-7 17q-20 8-41 0z"/><path d="M9 31q23 5 46 0M11 38q21 5 42 0m-35-9 4 15m10-14v15m13-16-3 15" opacity=".6"/>`,
  'go-station':`<path d="M3 37V15Q3 7 10 7h41q10 0 10 25v5z" fill="#ffedb5"/><path d="M3 27h58v11H3z" fill="#db9155"/><path fill="#8fbab5" d="M9 14h12v9H9zm16 0h12v9H25zm16 0h12l4 9H41z"/><path d="M3 33h57" stroke="#ffe2aa"/><g fill="#67574b"><circle cx="14" cy="38" r="6"/><circle cx="49" cy="38" r="6"/></g><path d="M14 38h.1M49 38h.1" stroke="#ead8ac" stroke-width="4"/>`,
  hardware:`<path fill="#c9925f" d="M8 41 37 13l7 6-30 29q-9 1-6-7z"/><path fill="#9fa4a0" d="M20 8q11-6 20-2l18 18-10 10-7-7 1-3-12-12z"/><path stroke="#f1e5c9" d="m37 9 17 16M14 40l14-13"/>`,
  tailor:`<path fill="#ecbb75" d="M12 8Q30 1 46 8v5h-4v25h4v6q-16 6-34 0v-6h4V13h-4z"/><path fill="#c77b70" d="M16 13h26v25H16z"/><path d="m17 19 25-3-25 11 25-4-25 11 25-4m0 6q9-1 13 7t7-2" stroke="#9d5850"/><path d="M34 39 54 6q6-3 3 3z" fill="#a1bab4"/>`,
  tea:`<path d="M45 24Q64 17 58 30q-2 7-15 6" stroke-width="4"/><path fill="#ffe9b1" d="M5 39q22 15 50 0z"/><path fill="#93b5a3" d="M8 19q2 20 16 22h11q15-3 15-22z"/><ellipse cx="29" cy="19" rx="21" ry="5" fill="#c78535"/><path stroke="#f9e9b6" d="M12 28q17 6 34 0"/><path d="M23 12q-4-3 0-6t0-5m12 10q-4-3 0-6" stroke="#ab8962"/>`,
  ferry:`<path d="M6 42h14m8 4h23m-5-4h13" stroke="#549790"/><path fill="#cb8b50" d="M3 27q29 6 58 0l-9 11H14z"/><path fill="#e7b87a" d="M16 30q4-17 16-17 16-3 18 17z"/><path fill="#77604a" d="M16 30q3-27 16 0z"/><path d="m32 14 7 16m0-15 6 15M9 10l14 29"/>`,
  pier:`<path stroke="#629e9a" d="M5 45h16m21 0h18M1 35h56"/><path fill="#dba367" d="M4 41 21 10h22l17 31z"/><path d="M8 34h48m-44-7h40m-37-6h34m-31-6h28"/><path stroke-width="5" d="M10 42V25m44 0v17M19 17V6m26 0v11"/><path stroke-width="3" stroke="#ebca94" d="M8 25h4m40 0h4M17 6h4m22 0h4"/>`,
  cargoShed:`<path fill="#dfad71" d="M2 24h29v22H2zm31 0h29v22H33zM18 2h28v22H18z"/><path d="M7 28h19v14H7zm31 0h19v14H38zM23 6h18v14H23zM7 28l19 14m12-14 19 14M23 6l18 14"/>`,
  bell:`<circle cx="32" cy="42" r="6" fill="#aa8045"/><circle cx="32" cy="8" r="5" fill="#ecc678"/><path fill="#efb953" d="M10 40q7-7 8-18C18 4 46 4 46 22q1 11 8 18-22 5-44 0z"/><path d="M16 34q16 3 32 0M9 20l-5-5m51 5 5-5M9 26H3m52 0h6"/><path stroke="#fff1bc" stroke-width="4" d="M23 27q1-9 5-11"/>`,
  books:`<path fill="#b56d53" d="M57 28H8q-8 9 0 16h49z"/><path fill="#fff0c0" d="M55 32H13v8h42z"/><g transform="rotate(-10 35 24)"><path fill="#7eac9e" d="M58 7H15q-11 11 0 17h43z"/><path fill="#fff1ce" d="M57 12H20v8h37z"/><path fill="#db8759" d="M33 15h6v13l-3-3-3 3z"/></g>`,
  mail:`<path fill="#6b9480" d="M14 47v-4l4-2V11q14-17 28 0v30l4 2v4z"/><path fill="#a2bca0" d="M14 9h36v5H14zm2 30h32v4H16z"/><path d="M24 19h16" stroke-width="4"/><path fill="#fff0cb" d="M24 25h16v9H24z"/><path d="m24 25 8 6 8-6"/>`
}

const at=(id,x,y,scale=1)=>`<use href="#lx-${id}" transform="translate(${x} ${y}) scale(${scale})"/>`
const trees=(x,y,kind='leaf',scale=1)=>at(kind,x,y,scale)
const windows=(x,y,n,gap=23)=>Array.from({length:n},(_,i)=>at('pane',x+i*gap,y)).join('')
const roof=(x,y,w,color)=>`<path stroke="#725c47" stroke-width="2" fill="${color}" d="M${x} ${y}l15-23h${w-30}l15 23q-${w/2} 6-${w} 0z"/>
  <path d="M${x+15} ${y-22}h${w-30}" stroke="#fff3cb" stroke-width="3"/>`
const shop=(x,y,color)=>`<g transform="translate(${x} ${y})">
  <path fill="#f6d79e" d="M7-58h64V0H7z"/>${windows(13,-53,3,18)}
  ${roof(0,-56,78,'#82776c')}
  <path fill="#926647" d="M15-18h46V0H15z"/><path fill="${color}" d="M7-30h64l5 11H2z"/>
  <path stroke="#ffebba" stroke-width="7" d="m16-29-3 9m19-9-1 9m16-9 1 9m16-9 3 9"/>
  <path d="M29 0v-17M46 0v-17" stroke="#eac08b" stroke-width="3"/>
  <g fill="#ce6241"><ellipse cx="7" cy="-10" rx="5" ry="7"/><ellipse cx="71" cy="-10" rx="5" ry="7"/></g>
</g>`
const shore='M-10 280Q130 296 232 379T479 418T810 403'
const route='M203 180Q355 103 470 164T601 180Q707 212 599 379C458 329 409 384 202 379Q276 328 203 180'

// 东西向的路连接南北两条街。比例与四块地名签共用 800 × 460 的图面。
const landscape=`<svg class="lx-land" viewBox="0 0 800 460" preserveAspectRatio="none" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
  <defs>
    <linearGradient id="lx-grass" x2="0" y2="1"><stop stop-color="#f4dcaa"/><stop offset=".4" stop-color="#ecdfaa"/><stop offset="1" stop-color="#d6d9a0"/></linearGradient>
    <linearGradient id="lx-water" x2="0" y2="1"><stop stop-color="#77aaa1"/><stop offset="1" stop-color="#b2d4bc"/></linearGradient>
    <g id="lx-pane" fill="#538281" stroke="#865e3d"><path d="M0 0h14v17H0z"/><path d="M7 0v17M0 8h14" stroke="#efd398"/></g>
    <g id="lx-leaf">
      <ellipse rx="19" ry="5" fill="#808949" opacity=".32"/>
      <path fill="#789761" d="M-3-9Q-28-7-21-31Q-33-44-16-52Q-6-76 12-55Q31-53 22-32Q29-11 3-10z"/>
      <path fill="#afbc70" d="M-15-24Q-29-32-20-46Q-18-57-12-56Q-1-72 10-56Q24-56 14-41Q19-32 2-36Q-8-23-15-24z"/>
      <path d="M0 0v-34m0 15-11-13m11 7 10-13" fill="none" stroke="#86694b" stroke-width="3"/>
      <path d="m-16-45 6-6m3 9 4-3m9-4 3-2" fill="none" stroke="#d6d88a" stroke-width="3"/>
    </g>
    <g id="lx-pink">
      <path fill="#d99077" d="M1-10q-29 6-27-17-8-17 8-22 12-21 28-10 18-1 16 16 10 9 0 17Q28-4 1-10"/>
      <path fill="#f5c4ac" d="M-27-26Q-34-45-19-52Q-16-68 3-61Q21-66 23-45Q29-26 7-32Q0-18-10-25Q-20-19-27-26"/>
      <path d="M0 0q3-16-3-32m4 15-14-11m13 5 13-15" fill="none" stroke="#936744" stroke-width="3"/>
      <path d="M-15-47h.2m3 11h.2m10-16h.2m11 8h.2m10 14h.2" stroke="#ffe6c2" stroke-width="6"/>
    </g>
    <g id="lx-sprig" stroke="#899957" stroke-width="3" opacity=".7" fill="none"><path d="m0 0-5-5m10 4 2-9m6 8 4-3M-23 4h8"/></g>
    <g id="lx-cloud" fill="#fff8dd" opacity=".76"><path d="M0 0q4-13 19-11 17-28 39-4 20-3 24 11l18 3z"/></g>
  </defs>
  <path fill="url(#lx-grass)" d="M0 0h800v460H0z"/>
  <path fill="#c7c79a" d="M0 52 75 10l31 25Q165-27 237 31Q284-9 360 29Q422-29 500 24Q567-18 615 36L710 3 800 33v59H0z"/>
  <path fill="#92ab87" d="M0 78Q70 20 150 47Q230 1 312 72Q377 26 417 46Q473 15 573 54Q635 7 713 52L800 12v85Q581 65 458 86T0 93z"/>
  ${at('cloud',48,34)}${at('cloud',304,37,.7)}${at('cloud',587,37)}
  <path fill="#d4d396" d="M0 65Q92 92 258 71T524 77T800 49v113Q674 133 560 143T238 132T0 178z"/>
  <path fill="#b5c07c" opacity=".62" d="M-8 81Q89 92 125 158T0 262M801 179Q729 185 688 228T808 354M384 202Q493 225 491 264T305 325T384 202"/>
  <path d="${shore}V462H-10z" fill="url(#lx-water)" stroke="#f5dfad" stroke-width="15"/>
  <path d="${shore}" stroke="#89a696" stroke-width="5" fill="none"/>
  <path d="M6 328h65m-42 12h18m26 45h102m-77 7h30m-94 20h25m124 2h23m-3 16h48m193 19h32m22-12h42m50-14h13m7 19h80m40-21h58" stroke="#ebf0cf" stroke-width="4" opacity=".8"/>
  <g fill="none">
    <path d="${route}" stroke="#c3a470" stroke-width="32"/>
    <path d="${route}" stroke="#ffedbc" stroke-width="28"/>
    <path d="${route}" stroke="#bb8851" stroke-width="3.5" stroke-dasharray="7 12"/>
    <path d="M363 56q8-2 12 5 3-10 10-10m26-22q7-1 10 6 6-7 10-6M64 81q7-2 11 4 4-7 10-6" stroke="#806c53" stroke-width="3"/>
  </g>
  ${[[39,191],[84,148,'pink',1.25],[110,124],[288,121,'pink'],[321,129,'leaf',.75],[365,109],[438,110,'leaf',.8],[469,143],[493,120,'pink'],[705,147,'leaf',1.3],[752,185],[62,279,'leaf',1.15],[112,291,'pink',.86],[149,282],[272,284,'leaf',1.12],[397,265],[427,259,'pink'],[479,291,'leaf',1.2],[518,280],[715,336,'pink',1.44],[761,357],[792,377,'leaf',1.25],[332,346,'leaf',.76],[303,354],[456,340]].map(a=>trees(...a)).join('')}
  ${[[61,226],[163,246],[292,211],[366,296],[376,198],[458,193],[558,245],[730,218],[743,266],[671,389],[428,394],[301,387],[358,121],[74,296]].map(a=>at('sprig',...a)).join('')}
  <g stroke="#775132" stroke-width="2">
    <g transform="translate(115 149)">
      <path fill="#f9dfae" d="M0-44h172V0H0z"/>${roof(-8,-36,188,'#789591')}
      ${windows(8,-31,3,19)}${windows(111,-31,3,19)}
      <path fill="#f9e6bd" d="M57 0v-70l29-19 29 19V0z"/><path d="m49-65 37-27 37 27" stroke="#6a7569" stroke-width="8" fill="none"/>
      <circle cx="86" cy="-53" r="15" fill="#fff1bf"/><path d="M86-65v12l8 5" stroke-width="3" fill="none"/>
      <path fill="#80604d" d="M70 0v-28h32V0z"/><path d="M86-26V0" stroke="#f8d490"/>
      <path d="M61-28h50" stroke="#bd6744" stroke-width="9"/>
    </g>
    <g transform="translate(61 110) scale(1.35)" fill="none">${drawings['go-station']}</g>
    ${shop(491,144,'#bd6653')}${shop(565,133,'#70998c')}${shop(637,150,'#dc9453')}
    <path d="M564 99q53-15 139 17" stroke="#73563a" fill="none"/>
    <g fill="#d9684b"><ellipse cx="580" cy="103" rx="6" ry="8"/><ellipse cx="624" cy="104" rx="6" ry="8"/><ellipse cx="684" cy="118" rx="6" ry="8"/></g>
    <g transform="translate(480 340)">
      <path fill="#fcdfac" d="M10-58h200V0H10z"/>${roof(0,-52,220,'#bd7853')}
      ${windows(21,-42,3,20)}${windows(143,-42,3,20)}
      <path d="M12-14h196" stroke="#d6a170" stroke-width="8"/>
      <path fill="#ffe7b6" d="M78 0v-73l32-23 32 23V0z"/><path d="m72-70 38-29 38 29" stroke="#a65a3e" stroke-width="8" fill="none"/>
      <path fill="#956647" d="M94 0v-28q16-18 32 0V0z"/><path d="M110 0v-35" stroke="#e1b383"/>
      <path fill="#d5955e" d="M98-54q5-4 6-13 7-8 12 0 0 9 6 13z"/>
      <path d="M110-102v-33"/><path d="m110-135 34 6-34 10z" fill="#c96349"/>
    </g>
    <path fill="#bd8e5e" d="M181 312h56l-74 48H99z"/><path d="M169 320h52m-66 7h56m-72 10h55m-72 12h52M104 360v-20m62 20v-22m58-21v-22" stroke-width="4"/>
    <path fill="#f3d093" d="M157 310v-46h100v46z"/>${roof(145,265,124,'#61847c')}
    <path fill="#986644" d="M178 310v-35h59v35z"/><path stroke="#dcac78" d="M208 276v34m-29-4 27-30m3 30 26-30"/>
    <g transform="translate(6 318) scale(1.49)" fill="none">${drawings.ferry}</g>
    <g transform="translate(241 287) scale(.72)" fill="none">${drawings.cargoShed}</g>
  </g>
  <g transform="translate(748 51)" stroke="#855e3f" fill="#fff1c7">
    <circle r="32" opacity=".85"/><circle r="26" fill="none" stroke-dasharray="1 4" stroke-width="3"/>
    <path d="M-23 0l18-5L0-28l5 23 18 5-18 5-5 23-5-23z"/><path d="M-5 0 0-28 5 0z" fill="#b65340"/>
    <circle r="4" fill="#bb8658"/>
  </g>
</svg>`

export function townAtlas(s,selected=''){
  const open=s.trip.stage==='done'
  const area=open&&Object.hasOwn(districts,selected)?selected:s.zone
  const labels=Object.keys(districts).map(id=>{
    const name=locations[id]
    const here=s.zone===id
    const locked=!open&&id!=='town'
    const visited=s.walks?.visited?.includes(id)
    const mark=here?'pin':locked?'lock':visited?'check':''
    const status=here?mapText('here'):locked?mapText('locked'):visited?mapText('visited'):''
    return `<button class="lx-area lx-${id}" data-do="area" data-key="${id}" aria-label="${name} ${status}"
      aria-pressed="${area===id}" ${locked?'disabled':''} ${here?'aria-current="location"':''}>
      <span>${mark?icon(mark):''}${name}</span>
    </button>`
  }).join('')
  const name=locations[area]
  const stops=districts[area].map(([id,label])=>{
    const seen=s.walks?.seen?.includes(id)
    return `<button data-do="local" data-key="${id}" aria-label="走到${label}${seen?'，'+mapText('visited'):''}">
      <svg class="lx-stamp" viewBox="0 0 64 50" fill="none" stroke="#754f36" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${drawings[id]}</svg>
      <span>${label}${seen?icon('check'):''}</span>
    </button>`
  }).join('')
  return `<section class="town-atlas" aria-label="${mapText('title')}地图">
    <header><strong>${mapText('title')}</strong><span>${icon('pin')}你在${locations[s.zone]}</span></header>
    <div class="lx-sheet">${landscape}${labels}</div>
    <div class="lx-key" aria-live="polite"><b>${name}</b><span>${mapText(open?'openGuide':'lockedGuide')}</span></div>
    <nav class="lx-stops" aria-label="${name}的去处">${stops}</nav>
    <div class="lx-tools">
      <button class="lx-bus${s.minute>=bus.warn?' due':''}" data-do="local" data-key="go-station" aria-label="去客运站，${mapText('busLabel')} ${showTime(bus.lastBack)}">${icon('clock')}${mapText('busLabel')} <b>${showTime(bus.lastBack)}</b></button>
      <button data-do="guide">${icon('pin')}${mapText('continue')}</button>
      <button data-do="save">${icon('save')}${mapText('exportSave')}</button>
    </div>
  </section>`
}
