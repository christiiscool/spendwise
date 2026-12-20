// Paste into a new Apps Script file in the Spendwise master workbook.
function setupSpendwiseSync() {
  const book = SpreadsheetApp.getActive();
  if (!book || book.getId() !== '1s6NublA4TjEc_A_2qk8PKtvWdk3VVuHE7dQZ5buCVRw') throw Error('Open this script from the Spendwise master workbook.');
  const ui = SpreadsheetApp.getUi();
  const response = ui.prompt('Connect Spendwise', 'Paste your private connection key from Spendwise.', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() !== ui.Button.OK) return;
  PropertiesService.getUserProperties().setProperties({spendwiseBook:book.getId(),spendwiseKey:response.getResponseText().trim()});
  syncSpendwiseTransactions();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'syncSpendwiseTransactions')) {
    ScriptApp.newTrigger('syncSpendwiseTransactions').timeBased().everyMinutes(5).create();
  }
  ui.alert('Connected. Your transactions will sync about every five minutes.');
}

function syncSpendwiseTransactions() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const props = PropertiesService.getUserProperties();
    const book = SpreadsheetApp.openById(props.getProperty('spendwiseBook'));
    const sheet = book.getSheetByName('Transactions');
    const height = sheet.getLastRow()-3;
    if (height<1) throw Error('Empty transaction sheet. Sync paused.');
    const data = sheet.getRange(4,1,height,18);
    const rows = data.getDisplayValues();
    const ids = new Map();
    rows.forEach((r,index) => {
      if (!r[0]) return;
      if (!r[15]) {
        const idCell=sheet.getRange(index+4,16);
        r[15]=idCell.getDisplayValue() || Utilities.getUuid();
        if (!idCell.getDisplayValue()) idCell.setValue(r[15]);
      }
      if(ids.has(r[15])) throw Error('Duplicate statement ID at row '+(index+4));
      ids.set(r[15],index+4);
    });
    const active=rows.filter(r=>r[0]);
    const response=UrlFetchApp.fetch('https://spendwise-ledger.moufufu777.chatgpt.site/sheet-sync',{
      method:'post',contentType:'application/json',headers:{Authorization:'Bearer '+props.getProperty('spendwiseKey')},
      payload:JSON.stringify({rows:active}),muteHttpExceptions:true
    });
    if(response.getResponseCode()!==200) throw Error('Spendwise sync returned '+response.getResponseCode()+'. No ledger updates applied to the sheet.');
    const result=JSON.parse(response.getContentText());
    for(const patch of result.patches){
      const n=ids.get(patch.id);
      if(!n || sheet.getRange(n,16).getDisplayValue()!==patch.id) continue;
      const cell=sheet.getRange(n,patch.col);
      if(cell.getDisplayValue()===patch.before && !cell.getFormula()) cell.setValue(patch.value.startsWith('=')?"'"+patch.value:patch.value);
    }
    for(const r of result.append){
      if(ids.has(r[15])) continue;
      const n=sheet.getLastRow()+1;
      if(n>sheet.getMaxRows())sheet.insertRowAfter(n-1);
      const target=sheet.getRange(n,1,1,18);
      const values=Array.from({length:18},(_,i)=>String(r[i]||''));
      values[0]=Utilities.parseDate(r[0],book.getSpreadsheetTimeZone(),'yyyy-MM-dd');
      values[3]=Number(r[3]);
      target.setNumberFormats(sheet.getRange(4,1,1,18).getNumberFormats());
      target.setValues([values.map(v=>typeof v==='string' && v.startsWith('=')?"'"+v:v)]);
      ids.set(r[15],n);
    }
  } finally {lock.releaseLock();}
}
