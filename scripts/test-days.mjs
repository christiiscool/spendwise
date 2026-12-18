import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=readFileSync('index.html','utf8')
for(const code of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(code[1])
const snippet=html.slice(html.indexOf('const dateLabel='),html.indexOf('function syncFoldButton'))
const {dailyList,foldedDays}=new Function('money','rowView',snippet+';return {dailyList,foldedDays}')(
 n=>(n/100).toFixed(2),()=>'<row>')
const expense=(date,value,status='Posted',type='Expense')=>({date,value,type,r:{7:status}})
const date='2026-11-13'
const data=[expense(date,-57,'Pending'),expense(date,-290,'Pending'),expense(date,-500),expense(date,100),expense(date,3000,'Posted','Income'),expense('2026-11-12',-100)]
let result=dailyList(data)
assert.equal(result.match(/class="day"/g).length,2)
assert.match(result,/5 transactions/)
assert.match(result,/Pending -3.47/)
assert.match(result,/Spent 4.00/)
assert.match(result,/Income 30.00/)
assert.match(result,/1 transaction</)
foldedDays.add(date)
assert.match(dailyList(data),/aria-expanded="false"/)
assert.match(dailyList(data.slice(0,2)),/2 transactions/)
assert.equal(dailyList([]),'')
console.log('Daily grouping passed')
