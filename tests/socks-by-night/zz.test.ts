import { it } from 'vitest';
import { appendFileSync, writeFileSync } from 'node:fs';
import { Flock, dice } from '../../socks-by-night/src/flock';
import { PAGES, blank } from '../../socks-by-night/src/pages';
import { work } from './collie';
const log=(...a:unknown[])=>appendFileSync('/tmp/o',a.join(' ')+'\n');
it('x', () => {
  writeFileSync('/tmp/o','');
  const left=(f:Flock)=>f.sheep.filter(q=>q.fold===null).map(q=>q.kind+Math.round(q.x)+','+Math.round(q.y)).join(' ');
  PAGES.forEach((p, i) => { const t=[1,2,3,4,5].map((s)=>{const f=new Flock(p,s);const r=work(f,dice(s));return r===Infinity?`FAIL ${f.counted}/${f.wanted} ${left(f)}`:r.toFixed(0)}); log(i+1,p.warm,t.join(' '),'| fumbling',[1,2,3,4,5,6,7].map((s)=>{const f=new Flock(p,s);const r=work(f,dice(s),true);return r===Infinity?'FAIL '+left(f):r.toFixed(0)}).join(' ')); });
  const ts:number[]=[];
  for(let s=1;s<=40;s++){const p=blank(s,dice(s));const f=new Flock(p,s);const r=work(f,dice(s));ts.push(r/p.warm); if(r===Infinity)log(`${s}:${f.counted}/${f.wanted} ${p.hurdles!.length?'h':''}${p.ice!.length?'i':''}${p.water!.length?'r':''} ${left(f)}`)}
  log(ts.map(t=>t.toFixed(2)).join(' '));
},120000);
