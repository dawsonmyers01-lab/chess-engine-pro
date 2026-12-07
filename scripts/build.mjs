import {mkdir,cp,copyFile,readFile,writeFile,stat,rename,rm} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=path.join(root,'dist'),cache=path.join(root,'.engine-cache');
const base='https://github.com/nmrugg/stockfish.js/releases/download/v19.0.1/';
const assets=[['stockfish-19-lite-single.js',28230],['stockfish-19-lite-single.wasm',1845971],['stockfish-19-single.js',28130],['stockfish-19-single.wasm',99169054]];
await mkdir(cache,{recursive:true});await rm(dist,{recursive:true,force:true});await cp(path.join(root,'src'),dist,{recursive:true});await mkdir(path.join(dist,'vendor','stockfish'),{recursive:true});
const chess=path.join(root,'node_modules/chess.js');
await copyFile(path.join(chess,'dist/esm/chess.js'),path.join(dist,'vendor/chess.js'));
await copyFile(path.join(chess,'LICENSE'),path.join(dist,'vendor/CHESS-JS-LICENSE.txt'));
await copyFile(path.join(root,'LICENSE'),path.join(dist,'LICENSE.txt'));await copyFile(path.join(root,'THIRD_PARTY_NOTICES.txt'),path.join(dist,'THIRD_PARTY_NOTICES.txt'));
for(const [file,size] of assets){const dest=path.join(cache,file);let ready=false;try{ready=(await stat(dest)).size===size;}catch{}if(!ready){console.log('Downloading '+file+' ('+Math.round(size/1024)+' KB)');let error;for(let attempt=1;attempt<=3;attempt++){try{const response=await fetch(base+file,{redirect:'follow',signal:AbortSignal.timeout(180000)});if(!response.ok||!response.body)throw Error('HTTP '+response.status);await pipeline(Readable.fromWeb(response.body),createWriteStream(dest+'.tmp'));const actual=(await stat(dest+'.tmp')).size;if(actual!==size)throw Error(`Unexpected asset size ${actual}, expected ${size}`);await rename(dest+'.tmp',dest);error=null;break;}catch(e){error=e;await rm(dest+'.tmp',{force:true});console.error('Download attempt '+attempt+': '+e.message);}}if(error)throw error;}await copyFile(dest,path.join(dist,'vendor','stockfish',file));}
// Node-based engine smoke test uses this CLI script with CommonJS semantics.
await writeFile(path.join(dist,'vendor','stockfish','package.json'),'{"type":"commonjs"}\n');
// chess.js is consumed as an ES module in browsers regardless of package.json.
await writeFile(path.join(dist,'.nojekyll'),'');
console.log('Build complete. Run npm start or publish the dist directory.');
