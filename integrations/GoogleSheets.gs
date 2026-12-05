// Paste into Extensions > Apps Script in the spreadsheet with the WF04 template tabs.
function studioRequest_(path, data) {
  const props = PropertiesService.getScriptProperties();
  const headers = {'X-API-Key':props.getProperty('INTAKE_API_KEY')};
  const access = props.getProperty('SITES_SERVICE_TOKEN');
  if (access) headers['OAI-Sites-Authorization']='Bearer '+access;
  const response=UrlFetchApp.fetch(props.getProperty('STUDIO_URL').replace(/\/$/,'')+path,{
    method:'post',contentType:'application/json',headers:headers,payload:JSON.stringify(data),muteHttpExceptions:true
  });
  return {status:response.getResponseCode(),data:JSON.parse(response.getContentText())};
}
function table_(sheet) {
  if (!sheet) throw Error('Missing WF04 spreadsheet tab');
  const all=sheet.getDataRange().getValues(), headers=all.shift();
  return {headers:headers,rows:all.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]])))};
}
function syncPostcraft() {
  const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
  try {
    const doc=SpreadsheetApp.getActiveSpreadsheet();
    const config=table_(doc.getSheetByName('Brand Config'));
    for(const b of config.rows.filter(row=>row.brand_name)){
      const r=studioRequest_('/webhook/brand',{name:b.brand_name,voice:b.brand_voice,audience:b.target_audience,product:b.product_info,hashtags:b.brand_hashtags,forbidden:b.forbidden_phrases,disclaimer:b.required_disclaimers,website:b.website_url,guidelines:b.brand_guidelines});
      if(r.status!==200)throw Error('Brand sync failed: '+r.status);
    }
    const sheet=doc.getSheetByName('Content Queue'), queue=table_(sheet), statusCol=queue.headers.indexOf('status')+1;
    queue.rows.forEach((b,i)=>{
      if(b.status!=='QUEUED')return;
      const r=studioRequest_('/webhook/wf04-social-content',b);
      const cell=sheet.getRange(i+2,statusCol);
      if(r.status===202)cell.setValue('SUBMITTED').setNote(r.data.id);
      else if(r.status===409)cell.setValue('DUPLICATE').setNote(r.data.error);
      else if(r.status===400)cell.setValue('INVALID').setNote(r.data.error);
      else throw Error('Queue transfer failed: '+r.status);
    });
    const worker=studioRequest_('/webhook/run-due',{});
    if(worker.status!==200)throw Error('Worker failed: '+worker.status);
    const sheetOut=doc.getSheetByName('Content Library'), library=table_(sheetOut);
    const existing=new Map(library.rows.map((r,i)=>[r['Content ID'],i+2]));
    let offset=0;
    do {
      const page=studioRequest_('/webhook/library',{offset:offset});
      if(page.status!==200)throw Error('Library sync failed: '+page.status);
      for(const p of page.data.items){
        const c=p.content, data={'Content ID':p.id,'Created Date':new Date(p.created),'Brand':p.brand,'Topic':p.topic,'Platform':p.platform,'Hook':c.hook,'Caption':c.caption,'Hashtags':c.hashtags,'CTA':c.cta,'Image Prompt':c.visual,'Quality Score':p.score,'Approval Status':p.state.toUpperCase(),'Publishing Status':p.state,'Scheduled Date':new Date(p.due),'Published URL':p.url||'','Variation':c.variation,'Request ID':p.brief,'Error Details':p.error||'','Publish After Approval':Boolean(p.publish),'Review Reasons':[...c.flags,...c.reasons].join('; ')};
        const row=library.headers.map(h=>{const v=data[h]??'';return typeof v==='string'&&/^[=+@-]/.test(v)?"'"+v:v});
        const n=existing.get(p.id);if(n)sheetOut.getRange(n,1,1,row.length).setValues([row]);else{sheetOut.appendRow(row);existing.set(p.id,sheetOut.getLastRow())}
      }
      offset=page.data.next;
    }while(offset!==null);
  }finally{lock.releaseLock()}
}
function installPostcraftSync(){
  if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='syncPostcraft'))ScriptApp.newTrigger('syncPostcraft').timeBased().everyMinutes(5).create();
}
