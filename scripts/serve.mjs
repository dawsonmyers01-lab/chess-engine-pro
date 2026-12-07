import http from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(fileURLToPath(new URL('../dist/',import.meta.url))),port=Number(process.env.PORT||8080);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8','.json':'application/json'};
try{await stat(path.join(root,'index.html'));}catch{console.error('Build first: npm install && npm run build');process.exit(1);}
http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');let relative=decodeURIComponent(url.pathname);if(relative.endsWith('/'))relative+='index.html';const filename=path.resolve(root,'.'+relative);if(!filename.startsWith(root+path.sep)){res.writeHead(403);return res.end('Forbidden');}const info=await stat(filename);if(!info.isFile())throw Error('Not a file');res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream','Content-Length':info.size,'Cache-Control':filename.endsWith('.wasm')?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')return res.end();createReadStream(filename).pipe(res);}catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>console.log(`Chess Engine Pro: http://127.0.0.1:${port}`));
