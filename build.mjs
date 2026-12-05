import {mkdir,readFile,writeFile,cp} from 'node:fs/promises';
const publicFiles={'/':'index.html','/app.js':'app.js','/style.css':'style.css','/art.webp':'art.webp'};
const assets={};
for(const [route,name] of Object.entries(publicFiles)){
 const bytes=await readFile('public/'+name);
 assets[route]=name.endsWith('.webp')?bytes.toString('base64'):bytes.toString('utf8');
}
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
const publisher=await readFile('publishers.mjs','utf8');
const core=publisher+'\n'+(await readFile('core.mjs','utf8')).replace("import {nativeChannels,deliverNative} from './publishers.mjs';",'');
const worker=await readFile('worker-entry.mjs','utf8');
await writeFile('dist/server/index.js',core+'\nconst assets='+JSON.stringify(assets)+';\n'+worker);
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await cp('drizzle','dist/.openai/drizzle',{recursive:true});
