export function nativeChannels(env){
 return Object.entries({
 instagram:env.META_PAGE_TOKEN&&env.INSTAGRAM_ACCOUNT_ID,
 facebook:env.META_PAGE_TOKEN&&env.FACEBOOK_PAGE_ID,
 linkedin:env.LINKEDIN_TOKEN&&env.LINKEDIN_AUTHOR_URN&&env.LINKEDIN_VERSION,
 x:env.X_USER_TOKEN,pinterest:env.PINTEREST_TOKEN&&env.PINTEREST_BOARD_ID
 }).filter(([,ready])=>ready).map(([p])=>p);
}
async function send(url,token,data,extra={}){
 const r=await fetch(url,{method:data?'POST':'GET',headers:{authorization:'Bearer '+token,'content-type':'application/json',...extra},body:data?JSON.stringify(data):undefined,redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Channel API returned HTTP '+r.status);
 return r;
}
function receiptId(v){if(typeof v!=='string'||!v.trim())throw Error('Channel did not return a post identifier');return encodeURIComponent(v)}
export async function deliverNative(env,post,brief,content,text){
 const p=post.platform,graph='https://graph.facebook.com/'+(env.META_GRAPH_VERSION||'v27.0')+'/';
 if(p==='x'){
  const r=await (await send('https://api.x.com/2/tweets',env.X_USER_TOKEN,{text})).json();
  return 'https://x.com/i/web/status/'+receiptId(r.data?.id);
 }
 if(p==='linkedin'){
  const r=await send('https://api.linkedin.com/rest/posts',env.LINKEDIN_TOKEN,{author:env.LINKEDIN_AUTHOR_URN,commentary:text,visibility:'PUBLIC',distribution:{feedDistribution:'MAIN_FEED',targetEntities:[],thirdPartyDistributionChannels:[]},lifecycleState:'PUBLISHED',isReshareDisabledByAuthor:false},{'LinkedIn-Version':env.LINKEDIN_VERSION,'X-Restli-Protocol-Version':'2.0.0'});
  const urn=r.headers.get('x-restli-id');receiptId(urn);return 'https://www.linkedin.com/feed/update/'+encodeURI(urn)+'/';
 }
 if(p==='pinterest'){
  const r=await (await send('https://api.pinterest.com/v5/pins',env.PINTEREST_TOKEN,{board_id:env.PINTEREST_BOARD_ID,title:(content.hook||brief.topic).slice(0,100),description:text.slice(0,800),media_source:{source_type:'image_url',url:brief.image_url}})).json();
  return 'https://www.pinterest.com/pin/'+receiptId(r.id)+'/';
 }
 if(p==='facebook'){
  const r=await (await send(graph+encodeURIComponent(env.FACEBOOK_PAGE_ID)+'/feed',env.META_PAGE_TOKEN,{message:text})).json();
  return 'https://www.facebook.com/'+receiptId(r.id);
 }
 if(p==='instagram'){
  const account=graph+encodeURIComponent(env.INSTAGRAM_ACCOUNT_ID);
  const draft=await (await send(account+'/media',env.META_PAGE_TOKEN,{image_url:brief.image_url,caption:text})).json();receiptId(draft.id);
  for(let i=0;i<6;i++){
   const status=await (await send(graph+encodeURIComponent(draft.id)+'?fields=status_code',env.META_PAGE_TOKEN)).json();
   if(status.status_code==='FINISHED')break;
   if(status.status_code!=='IN_PROGRESS'||i===5)throw Error('Image container did not become ready for publication');
   await new Promise(done=>setTimeout(done,2000));
  }
  const receipt=await (await send(account+'/media_publish',env.META_PAGE_TOKEN,{creation_id:draft.id})).json();
  const media=await (await send(graph+receiptId(receipt.id)+'?fields=permalink',env.META_PAGE_TOKEN)).json();
  if(!media.permalink?.startsWith('https://'))throw Error('Instagram permalink was unavailable after publication');
  return media.permalink;
 }
 throw Error('Unsupported delivery channel');
}
