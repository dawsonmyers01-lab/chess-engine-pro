// Pure UCI parsing and score formatting. Engine scores are relative to the root side.
export const UCI_MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
export function parseInfo(line) {
  if (!line.startsWith('info ') || line.startsWith('info string')) return null;
  const integer = name => { const m = line.match(new RegExp('(?:^| )'+name+' (\\d+)(?: |$)')); return m ? Number(m[1]) : null; };
  const score = line.match(/(?:^| )score (cp|mate) (-?\d+)(?: (lowerbound|upperbound))?(?: |$)/);
  const pv = line.match(/(?:^| )pv (.+)$/);
  return { depth:integer('depth'), seldepth:integer('seldepth'), nodes:integer('nodes'), nps:integer('nps'), time:integer('time'), rank:integer('multipv')||1,
    score:score?{kind:score[1],value:Number(score[2]),bound:score[3]||null}:null,
    pv:pv?pv[1].trim().split(/\s+/).filter(m=>UCI_MOVE.test(m)):[] };
}
export function parseBestmove(line) {
  const m = /^bestmove\s+(\S+)(?:\s+ponder\s+(\S+))?/.exec(line);
  if(!m)return undefined;
  return {move:UCI_MOVE.test(m[1])?m[1]:null,ponder:UCI_MOVE.test(m[2]||'')?m[2]:null};
}
export const whiteScore=(score,turn)=>score?{...score,value:score.value*(turn==='w'?1:-1)}:null;
export function scoreText(score) {
  if(!score)return 'Not reported';
  const sign=score.value>0?'+':score.value<0?'−':'';
  return score.kind==='mate'?`${sign}M${Math.abs(score.value)}`:`${sign}${(Math.abs(score.value)/100).toFixed(2)}`;
}
export function uciPosition(rootFen,moves=[]) {
  if(typeof rootFen!=='string'||/[\r\n]/.test(rootFen)||moves.some(m=>!UCI_MOVE.test(m)))throw new Error('Invalid position command');
  return 'position fen '+rootFen+(moves.length?' moves '+moves.join(' '):'');
}
