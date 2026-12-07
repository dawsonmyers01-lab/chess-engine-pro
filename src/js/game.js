import {Chess,validateFen} from '../vendor/chess.js';
import {uciPosition,UCI_MOVE} from './uci.js';
export const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const PIECE_NAMES={p:'Pawn',n:'Knight',b:'Bishop',r:'Rook',q:'Queen',k:'King'};
export const nameOf=c=>c==='w'?'White':'Black';
export const moveUci=m=>m.from+m.to+(m.promotion||'');
export function moveFromUci(game,uci){return UCI_MOVE.test(uci||'')?game.moves({verbose:true}).find(m=>moveUci(m)===uci)||null:null;}
export function status(game){
  if(game.isCheckmate())return {ended:true,title:'Checkmate',detail:nameOf(game.turn()==='w'?'b':'w')+' wins.'};
  if(game.isStalemate())return {ended:true,title:'Stalemate',detail:'Draw. No legal move and no check.'};
  if(game.isInsufficientMaterial())return {ended:true,title:'Draw',detail:'Insufficient material.'};
  // Use automatic FIDE draw thresholds; claimable draws are not reported as losses.
  const fields=game.fen().split(' '), half=Number(fields[4]);
  const current=fields.slice(0,4).join(' '),h=game.history({verbose:true});
  const count=1+h.filter(m=>m.before.split(' ').slice(0,4).join(' ')===current).length;
  if(half>=150||count>=5)return {ended:true,title:'Draw',detail:half>=150?'75-move rule.':'Fivefold repetition.'};
  const claim=half>=100?'50-move draw may be claimed.':game.isThreefoldRepetition()?'Threefold repetition: draw may be claimed.':'';
  return {ended:false,title:nameOf(game.turn())+' to move',detail:[game.inCheck()?'King is in check.':'',claim].filter(Boolean).join(' ')};
}
export function loadFen(fen){const value=fen.trim();const valid=validateFen(value);if(!valid.ok)throw new Error(valid.error||'Invalid FEN');const game=new Chess(value);
  const kings=game.board().flat().filter(p=>p?.type==='k');
  const other=game.turn()==='w'?'b':'w', lastKing=kings.find(k=>k.color===other);
  if(lastKing&&game.isAttacked(lastKing.square,game.turn()))throw new Error('Illegal position: the side that just moved is in check.');
  return game;
}
export function positionCommand(game){const h=game.history({verbose:true});return uciPosition(h[0]?.before||game.fen(),h.map(moveUci));}
export function lineToSan(game,uciMoves,limit=14){const copy=new Chess(game.fen()),out=[];for(const u of uciMoves.slice(0,limit)){const m=moveFromUci(copy,u);if(!m)break;const number=copy.moveNumber(),prefix=copy.turn()==='w'?`${number}. `:out.length===0?`${number}... `:'';out.push(prefix+copy.move({from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})}).san);}return out.join(' ');}
export {Chess};
