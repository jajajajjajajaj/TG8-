import { useEffect, useMemo, useState } from "react";
import { C, num, panel, h2, th, td, tdL, btn, fmt0, NumInput } from "./ui.jsx";

// ── 펫 레벨업·돌파 비용 (등급별). 출처: kingshotguide.com / kingshotguide.org 펫 데이터베이스 (kingshot.net 대조)
//    food: "그 레벨로 올릴 때" 드는 펫 사료 (Lv2부터). adv: 해당 레벨에서 돌파할 때 드는 [성장 교본, 영양제, 진급 메달]
//    같은 등급의 펫은 비용표가 같음 (확인: 노랑 = 강력한 들소 · 알파 흑표범 · 철갑 전투 코끼리 일치)
const F = s => [0, 0, ...s.split(",").map(Number)];   // food[L], L=2..max
export const PET_GRADES = [
  { key:"white",  name:"하양", desc:"1세대 · 1마리", max:50, color:"#C9CED6",
    food:F("150,160,170,180,190,200,210,220,235,250,265,280,295,310,325,340,355,370,390,410,430,450,470,490,510,530,550,570,600,630,660,690,720,750,780,810,840,870,910,950,990,1030,1070,1110,1150,1190,1230,1270,1320"),
    adv:{10:[15,0,0],20:[30,0,0],30:[45,10,0],40:[60,20,0],50:[90,30,10]} },
  { key:"green",  name:"초록", desc:"1세대 · 2마리", max:60, color:"#5ED49B",
    food:F("200,220,240,260,280,300,320,340,370,400,430,460,490,520,550,580,610,640,680,720,760,800,840,880,920,960,1000,1040,1100,1160,1220,1280,1340,1400,1460,1520,1580,1640,1720,1800,1880,1960,2040,2120,2200,2280,2360,2440,2540,2640,2740,2840,2940,3040,3140,3240,3340,3440,3560"),
    adv:{10:[20,0,0],20:[40,0,0],30:[60,10,0],40:[90,20,0],50:[130,30,10],60:[175,50,20]} },
  { key:"blue",   name:"파랑", desc:"2세대 · 2마리", max:70, color:"#5B8DEF",
    food:F("300,330,360,390,420,450,480,510,555,600,645,690,735,780,825,870,915,960,1020,1080,1140,1200,1260,1320,1380,1440,1500,1560,1650,1740,1830,1920,2010,2100,2190,2280,2370,2460,2580,2700,2820,2940,3060,3180,3300,3420,3540,3660,3810,3960,4110,4260,4410,4560,4710,4860,5010,5160,5340,5520,5700,5880,6060,6240,6420,6600,6780,6960,7140"),
    adv:{10:[25,0,0],20:[50,0,0],30:[75,10,0],40:[100,20,0],50:[155,30,10],60:[200,50,20],70:[255,80,40]} },
  { key:"purple", name:"보라", desc:"3세대 · 2마리", max:80, color:"#B07BEA",
    food:F("400,440,480,520,560,600,640,680,740,800,860,920,980,1040,1100,1160,1220,1280,1360,1440,1520,1600,1680,1760,1840,1920,2000,2080,2200,2320,2440,2560,2680,2800,2920,3040,3160,3280,3440,3600,3760,3920,4080,4240,4400,4560,4720,4880,5080,5280,5480,5680,5880,6080,6280,6480,6680,6880,7120,7360,7600,7840,8080,8320,8560,8800,9040,9280,9520,9760,10000,10240,10480,10720,10960,11200,11440,11680,12000"),
    adv:{10:[30,0,0],20:[60,0,0],30:[95,10,0],40:[125,20,0],50:[190,30,10],60:[250,50,20],70:[310,80,40],80:[380,100,60]} },
  { key:"yellow", name:"노랑", desc:"4세대 이후", max:100, color:"#F2C35B",
    food:F("500,550,600,650,700,750,800,850,925,1000,1075,1150,1225,1300,1375,1450,1525,1600,1700,1800,1900,2000,2100,2200,2300,2400,2500,2600,2750,2900,3050,3200,3350,3500,3650,3800,3950,4100,4300,4500,4700,4900,5100,5300,5500,5700,5900,6100,6350,6600,6850,7100,7350,7600,7850,8100,8350,8600,8900,9200,9500,9800,10100,10400,10700,11000,11300,11600,11900,12200,12500,12800,13100,13400,13700,14000,14300,14600,15000,15400,15800,16200,16600,17000,17400,17800,18200,18600,19000,19400,19800,20200,20600,21000,21400,21800,22200,22600,23100"),
    adv:{10:[35,0,0],20:[70,0,0],30:[110,15,0],40:[145,35,0],50:[220,50,10],60:[290,65,20],70:[365,85,40],80:[440,100,60],90:[585,115,80],100:[730,135,100]} },
];
export const PET_MATS = [["food","펫 사료"],["manual","성장 교본"],["potion","영양제"],["medal","진급 메달"]];
const byKey = Object.fromEntries(PET_GRADES.map(g=>[g.key,g]));

/** 현재 레벨 → 목표 레벨 비용.
 *  - 사료: 현재+1 ~ 목표 레벨
 *  - 돌파: 현재 ≤ 10단위 < 목표 인 단계 모두. 현재 레벨에서 이미 돌파했으면 그 단계는 제외.
 *  - includeTargetAdv: 목표 레벨이 10단위면 그 돌파까지 포함 (예: 60 도달 후 60 돌파) */
export function petCost(grade, from, to, curDone=false, includeTargetAdv=false){
  const g = byKey[grade]; const o = { food:0, manual:0, potion:0, medal:0 };
  if (!g) return o;
  from = Math.max(1,Math.min(g.max,from)); to = Math.max(1,Math.min(g.max,to));
  for (let L=from+1; L<=to; L++) o.food += g.food[L] || 0;
  for (const [m,[a,b,c]] of Object.entries(g.adv)) {
    const lv = +m;
    const need = (lv>=from && lv<to && !(lv===from && curDone)) || (includeTargetAdv && lv===to && !(lv===from && curDone));
    if (need) { o.manual+=a; o.potion+=b; o.medal+=c; }
  }
  return o;
}

const STORE_KEY = "tg8_pet_v1";
function load(){ try{ const s=JSON.parse(localStorage.getItem(STORE_KEY)); if(s) return s; }catch{} return null; }
const DEFAULT_ROWS = [
  { grade:"white",  from:1, to:50, count:1 },
  { grade:"green",  from:1, to:60, count:2 },
  { grade:"blue",   from:1, to:70, count:2 },
  { grade:"purple", from:1, to:80, count:2 },
  { grade:"yellow", from:50, to:60, count:1 },
];

export default function Pet(){
  const saved = useMemo(load,[]);
  const [rows,setRows] = useState(saved?.rows ?? DEFAULT_ROWS);
  const [curDone,setCurDone] = useState(saved?.curDone ?? false);
  const [tgtAdv,setTgtAdv] = useState(saved?.tgtAdv ?? false);
  const [have,setHave] = useState(saved?.have ?? {food:0,manual:0,potion:0,medal:0});
  const [refGrade,setRefGrade] = useState(saved?.refGrade ?? "yellow");
  useEffect(()=>{ try{ localStorage.setItem(STORE_KEY, JSON.stringify({rows,curDone,tgtAdv,have,refGrade})); }catch{} },[rows,curDone,tgtAdv,have,refGrade]);

  const setRow = (i,patch) => setRows(rs=>rs.map((r,j)=>{
    if (j!==i) return r;
    const n = {...r,...patch}; const mx = byKey[n.grade].max;
    n.from = Math.max(1,Math.min(mx,Math.floor(+n.from||1)));
    n.to = Math.max(1,Math.min(mx,Math.floor(+n.to||1)));
    n.count = Math.max(0,Math.min(20,Math.floor(+n.count||0)));
    return n;
  }));
  const addRow = () => setRows(rs=>[...rs,{ grade:"yellow", from:1, to:10, count:1 }]);
  const delRow = i => setRows(rs=>rs.filter((_,j)=>j!==i));

  const calc = useMemo(()=>{
    const list = rows.map(r=>{ const one = petCost(r.grade,r.from,r.to,curDone,tgtAdv);
      return { ...r, one, sum:Object.fromEntries(PET_MATS.map(([k])=>[k, one[k]*r.count])) }; });
    const total = Object.fromEntries(PET_MATS.map(([k])=>[k, list.reduce((a,r)=>a+r.sum[k],0)]));
    return { list, total };
  },[rows,curDone,tgtAdv]);

  const ok = PET_MATS.every(([k])=>have[k]>=calc.total[k]);
  const lvSel = (g,value,onChange) => (
    <select value={value} onChange={e=>onChange(+e.target.value)} style={sel}>
      {Array.from({length:byKey[g].max},(_,i)=>i+1).map(L=><option key={L} value={L}>{L}{byKey[g].adv[L]?" ◆":""}</option>)}
    </select>);
  const ref = byKey[refGrade];

  return (
    <>
      <div style={{...panel,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginBottom:16,borderColor:C.brassSoft}}>
        {PET_MATS.map(([k,ko])=>{ const left=have[k]-calc.total[k]; return (
          <div key={k}><div style={sub}>{ko} 필요</div>
            <div style={{fontSize:24,fontWeight:800,color:C.brass,...num}}>{fmt0(calc.total[k])}</div>
            <div style={{...sub,...num,color:left<0?C.bad:C.ok}}>보유 {fmt0(have[k])} → {left<0?`${fmt0(-left)} 부족`:`${fmt0(left)} 남음`}</div></div>);})}
        <div><div style={sub}>판정</div>
          <div style={{fontSize:18,fontWeight:800,color:ok?C.ok:C.bad}}>{ok?"모두 충족":"부족 있음"}</div></div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"minmax(280px,340px) 1fr",gap:16,alignItems:"start"}} className="tg8grid">
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <section style={panel}>
            <h2 style={h2}>보유 재료</h2>
            <div style={{display:"grid",gap:8}}>
              {PET_MATS.map(([k,ko])=><label key={k} style={rowS}><span>{ko}</span><NumInput value={have[k]} onChange={v=>setHave(h=>({...h,[k]:v}))} w={110}/></label>)}
            </div>
          </section>
          <section style={panel}>
            <h2 style={h2}>돌파 계산 방식</h2>
            <div style={{display:"grid",gap:8,fontSize:13}}>
              <label style={{display:"flex",gap:8,alignItems:"flex-start"}}><input type="checkbox" checked={curDone} onChange={e=>setCurDone(e.target.checked)}/>
                <span>현재 레벨에서 이미 돌파함<div style={sub}>예: 50레벨에서 돌파를 마쳤으면 체크 → 50 돌파 재료 제외</div></span></label>
              <label style={{display:"flex",gap:8,alignItems:"flex-start"}}><input type="checkbox" checked={tgtAdv} onChange={e=>setTgtAdv(e.target.checked)}/>
                <span>목표 레벨 돌파까지 포함<div style={sub}>예: 60까지 올린 뒤 60 돌파 재료도 포함</div></span></label>
            </div>
            <div style={{...sub,marginTop:10,lineHeight:1.6}}>기본: 50 → 60이면 <b style={{color:C.ink}}>50 돌파 재료 + 51~60 사료</b>. 레벨 목록의 ◆는 돌파 레벨.</div>
          </section>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:16,minWidth:0}}>
          <section style={{...panel,overflowX:"auto"}}>
            <h2 style={h2}>등급별 현재 → 목표</h2>
            <table style={{borderCollapse:"collapse",width:"100%"}}>
              <thead><tr><th style={{...th,textAlign:"left"}}>등급</th><th style={th}>현재</th><th style={th}>목표</th><th style={th}>마리</th>
                {PET_MATS.map(([k,ko])=><th key={k} style={th}>{ko}</th>)}<th style={th}></th></tr></thead>
              <tbody>{calc.list.map((r,i)=>{ const g=byKey[r.grade]; return (
                <tr key={i}>
                  <td style={tdL}><select value={r.grade} onChange={e=>setRow(i,{grade:e.target.value})} style={{...sel,color:g.color,fontWeight:700}}>
                    {PET_GRADES.map(x=><option key={x.key} value={x.key}>{x.name} · {x.desc} (최대 {x.max})</option>)}</select></td>
                  <td style={td}>{lvSel(r.grade,r.from,v=>setRow(i,{from:v}))}</td>
                  <td style={td}>{lvSel(r.grade,r.to,v=>setRow(i,{to:v}))}</td>
                  <td style={td}><input type="number" min="0" max="20" value={r.count} onChange={e=>setRow(i,{count:e.target.value})} style={{...sel,width:48,textAlign:"center"}}/></td>
                  {PET_MATS.map(([k])=><td key={k} style={td} title={`1마리: ${fmt0(r.one[k])}`}>{fmt0(r.sum[k])}</td>)}
                  <td style={td}><button style={{...btn,color:C.bad,padding:"2px 8px"}} onClick={()=>delRow(i)} aria-label="행 삭제">삭제</button></td>
                </tr>);})}
                <tr style={{fontWeight:700,color:C.brass}}><td style={tdL} colSpan={4}>합계</td>{PET_MATS.map(([k])=><td key={k} style={td}>{fmt0(calc.total[k])}</td>)}<td style={td}></td></tr>
              </tbody>
            </table>
            <div style={{display:"flex",gap:8,alignItems:"center",marginTop:10,flexWrap:"wrap"}}>
              <button style={btn} onClick={addRow}>+ 행 추가</button>
              <span style={sub}>같은 등급이라도 레벨이 다르면 행을 나눠 넣으세요. 마리 수만큼 곱해서 합산합니다.</span>
            </div>
          </section>

          <section style={{...panel,overflowX:"auto"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:10}}>
              <h2 style={{...h2,margin:0}}>등급별 기준표</h2>
              {PET_GRADES.map(g=>(
                <button key={g.key} onClick={()=>setRefGrade(g.key)} style={{...btn,...(refGrade===g.key?{background:C.brass,color:C.onAccent,fontWeight:700}:{})}}>{g.name}</button>))}
            </div>
            <table style={{borderCollapse:"collapse",width:"100%"}}>
              <thead><tr><th style={th}>구간</th><th style={th}>사료 (구간 합)</th><th style={th}>돌파</th>{PET_MATS.slice(1).map(([k,ko])=><th key={k} style={th}>{ko}</th>)}<th style={th}>누적 사료</th></tr></thead>
              <tbody>{Array.from({length:ref.max/10},(_,i)=>{ const lo=i*10+1, hi=i*10+10; const f=petCost(ref.key,lo,hi).food; const a=ref.adv[hi]||[0,0,0];
                return (<tr key={i}><td style={td}>{lo === 1 ? 1 : lo}~{hi}</td><td style={td}>{fmt0(f)}</td><td style={td}>{hi}{hi===ref.max?" (최대)":""}</td>
                  <td style={td}>{fmt0(a[0])}</td><td style={td}>{fmt0(a[1])}</td><td style={td}>{fmt0(a[2])}</td>
                  <td style={{...td,color:C.dim}}>{fmt0(petCost(ref.key,1,hi).food)}</td></tr>);})}</tbody>
            </table>
          </section>

          <section style={{...panel,fontSize:12,color:C.dim,lineHeight:1.7}}>
            <b style={{color:C.ink}}>참고</b> 수치는 kingshotguide.com · kingshotguide.org 펫 데이터베이스 기준(kingshot.net 대조). 같은 등급의 펫은 비용표가 같습니다:
            하양 회색 늑대, 초록 스라소니·들소, 파랑 치타·엘크, 보라 사자·회색곰, 노랑 4세대 이후 전부. 최대 레벨의 돌파는 스킬 최종 단계용입니다.
          </section>
        </div>
      </div>
    </>
  );
}

const rowS = {display:"flex",justifyContent:"space-between",alignItems:"center",gap:8};
const sub = {fontSize:11,color:C.dim};
const sel = {background:C.field,color:C.brass,border:`1px solid ${C.line}`,borderRadius:6,padding:"4px 6px",fontFamily:"inherit",fontSize:12,maxWidth:220};
