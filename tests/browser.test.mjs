import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const port=8188,url=`http://127.0.0.1:${port}`;
async function waitForServer(){for(let i=0;i<60;i++){try{if((await fetch(url)).ok)return;}catch{}await new Promise(r=>setTimeout(r,200));}throw Error('Local server did not start');}
test('real browser: manual white and black moves, stable Stockfish result, legal board', {timeout:100000}, async t=>{
 const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});t.after(()=>server.kill());await waitForServer();
 const browser=await chromium.launch({headless:true});t.after(()=>browser.close());const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(url);await page.locator('#new-black').click();
 assert.match(await page.locator('#turn').textContent(),/White to move/);assert.equal(await page.locator('#board .sq').count(),64);
 // White makes its first move. The app is set to Black, and does not move for either side.
 await page.locator('[data-square="e2"]').click();await page.locator('[data-square="e4"]').click();
 assert.match(await page.locator('#turn').textContent(),/Black to move/);assert.equal(await page.locator('#history-count').textContent(),'1 plies');
 await page.waitForFunction(()=>document.querySelector('#search-status').textContent==='Final result',{},{timeout:65000});
 const move=await page.locator('#rec-move').textContent();assert.notEqual(move,'—');
 await page.waitForTimeout(500);assert.equal(await page.locator('#rec-move').textContent(),move);assert.equal(await page.locator('#history-count').textContent(),'1 plies');
 await page.locator('[data-square="e7"]').click();await page.locator('[data-square="e5"]').click();assert.match(await page.locator('#turn').textContent(),/White to move/);assert.equal(await page.locator('#history-count').textContent(),'2 plies');
 await page.locator('#undo').click();assert.match(await page.locator('#turn').textContent(),/Black to move/);await page.locator('#redo').click();assert.match(await page.locator('#turn').textContent(),/White to move/);
 assert.deepEqual(errors,[]);
});
