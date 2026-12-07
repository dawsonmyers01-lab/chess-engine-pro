import {parseInfo,parseBestmove} from './uci.js';
// One persistent Web Worker. Only one UCI search is allowed in flight at a time.
// A superseded search must finish with bestmove before the next position is sent.
export class StockfishClient {
  constructor({url,workerFactory=u=>new Worker(u),onState=()=>{},onProgress=()=>{},onResult=()=>{},onError=()=>{},bootMs=60000,stopMs=3000}) {
    Object.assign(this,{url,workerFactory,onState,onProgress,onResult,onError,bootMs,stopMs});
    this.phase='closed';this.worker=null;this.pending=null;this.active=null;this.timer=null;this.seq=0;this.engineName='Stockfish';
  }
  setPhase(phase,detail=''){this.phase=phase;this.onState({phase,detail,name:this.engineName});}
  clearTimer(){if(this.timer!==null)clearTimeout(this.timer);this.timer=null;}
  deadline(ms,message){this.clearTimer();this.timer=setTimeout(()=>this.fail(message),ms);}
  send(command){if(!this.worker)throw new Error('Engine not running');this.worker.postMessage(command);}
  start(){
    if(this.worker)return;
    try {
      const w=this.workerFactory(this.url);this.worker=w;
      w.onmessage=e=>{if(this.worker!==w)return;try{for(const line of String(e.data).split(/\r?\n/))this.line(line.trim());}catch(error){this.fail(error.message);}};
      w.onerror=e=>{if(this.worker===w)this.fail(e.message||'Stockfish worker failed to start.');};
      w.onmessageerror=()=>{if(this.worker===w)this.fail('Invalid worker message.');};
      this.setPhase('booting','Loading the selected Stockfish network');this.deadline(this.bootMs,'Stockfish did not initialize. Check network or engine files.');this.send('uci');
    }catch(error){this.fail(error.message);}
  }
  analyze(request){
    if(!request||typeof request.position!=='string'||!request.position.startsWith('position fen ')||/[\r\n]/.test(request.position))throw new Error('Invalid analysis request');
    const job={...request,ms:Math.max(100,Math.min(120000,Math.floor(Number(request.ms)||1000))),multiPV:Math.max(1,Math.min(3,Math.floor(Number(request.multiPV)||1))),id:++this.seq};
    this.pending=job;
    if(this.active){this.active.cancelled=true;this.stop();}else if(this.phase==='idle')this.pump();else if(!this.worker)this.start();
    return job.id;
  }
  cancel(){this.pending=null;if(this.active){this.active.cancelled=true;this.stop();}}
  stop(){if(!this.active||this.phase==='stopping')return;this.setPhase('stopping','Discarding outdated search');this.deadline(this.stopMs,'Stockfish did not stop. Restart the engine.');this.send('stop');}
  pump(){
    if(this.phase!=='idle'||!this.pending)return;
    const job=this.pending;this.pending=null;
    this.active={job,cancelled:false,lines:new Map(),progress:null};
    this.setPhase('searching','Searching legal continuations');
    this.send(`setoption name MultiPV value ${job.multiPV}`);
    this.send(job.position);this.send(`go movetime ${job.ms}`);
    this.deadline(job.ms+10000,'Stockfish search timed out. Try a shorter search or restart.');
  }
  line(line){
    if(!line)return;
    if(line.startsWith('id name ')){this.engineName=line.slice(8);return;}
    if(line==='uciok'&&this.phase==='booting'){
      this.send('setoption name Hash value 64');this.send('setoption name MultiPV value 1');
      this.send('setoption name UCI_LimitStrength value false');this.send('setoption name Skill Level value 20');
      this.setPhase('handshake','Waiting for engine readiness');this.send('isready');return;
    }
    if(line==='readyok'&&this.phase==='handshake'){this.clearTimer();this.setPhase('idle','Engine ready');this.pump();return;}
    const a=this.active;if(!a)return;
    if(line.startsWith('info ')){
      if(a.cancelled)return;
      const info=parseInfo(line);if(!info)return;
      if(info.depth!==null){a.progress=info;this.onProgress({job:a.job,depth:info.depth,nodes:info.nodes,nps:info.nps,time:info.time});}
      if(info.pv.length&&info.score&&!info.score.bound&&info.depth!==null){
        const prior=a.lines.get(info.rank);if(!prior||info.depth>=prior.depth)a.lines.set(info.rank,info);
        // Track the most recent exact score for each root move even if MultiPV ordering changes.
        const root='move:'+info.pv[0],old=a.lines.get(root);if(!old||info.depth>=old.depth)a.lines.set(root,info);
      }return;
    }
    const best=parseBestmove(line);if(best===undefined)return;
    this.clearTimer();this.active=null;this.setPhase('idle','Engine ready');
    if(!a.cancelled){
      const bestLine=a.lines.get('move:'+best.move)||null;
      const candidates=Array.from(a.lines.entries()).filter(([k])=>typeof k==='number').map(([,v])=>v).filter(v=>v.pv[0]!==best.move);
      this.onResult({job:a.job,move:best.move,ponder:best.ponder,info:bestLine,alternatives:candidates,progress:a.progress,name:this.engineName});
    }
    this.pump();
  }
  fail(message){const job=this.pending||this.active?.job||null;this.dispose();this.setPhase('error',message);this.onError({message,job});}
  dispose(){this.clearTimer();if(this.worker)this.worker.terminate();this.worker=null;this.pending=null;this.active=null;this.phase='closed';}
}
