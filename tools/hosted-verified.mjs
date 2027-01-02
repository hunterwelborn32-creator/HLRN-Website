import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {build,columns}=require('../assets/hosted/hosted-verified-data.js');
export {build};
const SHEET='https://docs.google.com/spreadsheets/d/1YfY22x2dnI9T6Fi69pT3L91NAkmVQWdvL0IWbWhB-tM/gviz/tq';
export function parseDriverSheet(text){
  const first=text.indexOf('{'),last=text.lastIndexOf('}');
  if(first<0||last<first)throw Error('DRIVER DATA response was not JSON');
  const data=JSON.parse(text.slice(first,last+1));
  const table=data.table;
  if(data.status==='error'||!table||!Array.isArray(table.rows)||!Array.isArray(table.cols)||
    columns.some((v,i)=>String(table.cols[i]?.label||'').trim()!==v))
    throw Error('DRIVER DATA schema changed');
  const rows=table.rows.map(row=>columns.map((_,i)=>{
    const c=row.c?.[i];
    if(!c||c.v==null)return '';
    if(i===1){
      const match=String(c.v).match(/^Date\((\d+),(\d+),(\d+)/);
      if(match)return (Number(match[2])+1)+'/'+Number(match[3])+'/'+match[1];
      const d=new Date(c.f??c.v);
      if(!Number.isNaN(d.getTime()))return (d.getUTCMonth()+1)+'/'+d.getUTCDate()+'/'+d.getUTCFullYear();
    }
    if([0,4,6,7,8,9,12].includes(i)&&typeof c.v==='number')return String(c.v);
    return String(c.f??c.v).trim();
  })).filter(r=>r.some(Boolean));
  return {schemaVersion:1,source:'HLRN Hosted Session / DRIVER DATA',rows};
}
export async function fetchDriverSheet(){
  const url=new URL(SHEET);
  url.searchParams.set('sheet','DRIVER DATA');url.searchParams.set('range','A1:M');
  url.searchParams.set('headers','1');url.searchParams.set('tqx','out:json');url.searchParams.set('_',String(Date.now()));
  const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error('DRIVER DATA HTTP '+response.status);
  return parseDriverSheet(await response.text());
}
export function verifyArchive(previous,next){
  const before=build(previous),after=build(next);
  const identities=new Set(after.rows.map(r=>r[0]+'|'+r[4]));
  if(before.rows.some(r=>!identities.has(r[0]+'|'+r[4])))
    throw Error('DRIVER DATA omitted previously verified race positions; prior archive retained');
  return after;
}
export function verifiedHosted(snapshot,archive,previous=snapshot){
  const db=build(archive);
  const latest=snapshot?.latest;
  if(!latest?.results?.length)throw Error('Missing latest Hosted result table');
  if(Date.parse(latest.date)!==Date.parse(db.audit.latestRecordedDate))
    throw Error('Latest Hosted session and DRIVER DATA disagree on date');
  const sameDate=db.sessions.filter(r=>Date.parse(r.date)===Date.parse(latest.date)&&r.track.toLowerCase()===String(latest.track).trim().toLowerCase());
  const match=sameDate.find(r=>{
    const rows=db.races.get(r.raceId).rows;
    if(rows.length!==latest.results.length)return false;
    const map=new Map(rows.map(x=>[Number(x[4]),x]));
    return latest.results.every(x=>{
      const y=map.get(Number(x.position));
      return y&&[["driver",3],["carNumber",5],["start",6],["laps",7],["lapsLed",8],["incidents",9],["bestLap",10],["averageLap",11],["iRating",12]].every(([k,i])=>String(x[k]??'').trim()===y[i]);
    });
  });
  if(!match)throw Error('Latest Hosted finishing table differs from DRIVER DATA');
  const session={...latest,raceId:match.raceId,winner:match.driver};
  // The website driver-directory generator intentionally keeps a featured list.
  // The Hosted tab itself exposes every driver's ranking and race history.
  const featuredCount=Math.max(20,previous?.rankings?.length||0);
  const featured=db.rankings.slice(0,featuredCount).map(r=>Object.fromEntries(['rank','driver','races','wins','top5','top10','averageFinish'].map(k=>[k,String(r[k])])));
  return {...snapshot,latest:session,sessions:db.sessions,rankings:featured,audit:db.audit};
}
