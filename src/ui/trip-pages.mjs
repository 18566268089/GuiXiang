import {travelNote} from '../data/travel.mjs'
import {propLabel} from '../data/trip-objects.mjs'
import {icon} from '../shared/icons.mjs'

const aria=key=>propLabel(key).replaceAll('&','&amp;').replaceAll('"','&quot;')
export const saleLine=s=>Object.entries(s.trip.sale.goods).filter(([,n])=>n)
  .map(([item,count])=>propLabel('goods',{item,count})).join(propLabel('separator'))
export function ledgerHTML(s){
  const {sale:{day},saleAmount:amount}=s.trip
  const goods=saleLine(s)
  return `<article class="trip-ledger" aria-label="${aria('ledgerPage')}">
    <header>${travelNote('ledgerTitle')}</header>
    <div class="trip-book"><div><h2>${propLabel('ledgerBook')}</h2><small>${propLabel('morning',{day})}</small>
    <p>${travelNote('ledgerHome')}</p><p>${goods}</p><p>${propLabel('sum',{amount})}</p><em>${propLabel('paid')}</em></div>
    <div><h2>${propLabel('receipt')}</h2><small>${propLabel('day',{day})}</small><p>${travelNote('ledgerHome')}</p><p>${goods}</p><strong>${propLabel('amount',{amount})}</strong></div></div>
    <footer><button class="secondary" data-do="close">${propLabel('closeBook')}</button><button class="primary" data-do="match">${travelNote('ledgerAction')}</button></footer>
  </article>`
}
import {ct} from '../data/career.mjs'
export function lightHTML(s){
  const {light,foot}=s.trip
  return `<article class="trip-light ${light?'on':''}" aria-label="${aria('lamp')}">
    <button class="round" data-do="close" aria-label="${aria('putDown')}">${icon('close')}</button>
    <button data-do="light" data-key="switch" class="drawlamp" aria-label="${aria('toggle')}">
      <canvas width="800" height="480" aria-hidden="true"></canvas>
      <span>${propLabel(light?'lightOff':'lightOn')}</span></button>
    ${s.career&&!s.career.recipes.includes('homeDish')?'<button class="recipeSlip" data-do="readSlip">'+ct('noteRead')+'</button>':''}
    ${s.walks.rubber?'<button data-do="light" class="primary" data-key="rubber">'+travelNote('rubberPad')+'</button>':
      foot==='rubber'?'<p>'+travelNote('rubberFoot')+'</p>':foot==='paper'?'<p>'+travelNote('paperFoot')+'</p>':`<button data-do="light" class="secondary" data-key="${foot?'take':'pad'}">${foot?travelNote('ticketTake'):travelNote('ticketPad')}</button>`}
  </article>`
}
