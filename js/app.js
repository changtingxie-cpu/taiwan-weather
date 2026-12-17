const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const C=window.COUNTIES;let W={},selected="taipei",layer="temp",hourOff=0,startIdx=0,live=true,playing=null;
let compare=new Set(),trip=JSON.parse(localStorage.getItem("wxTripV2")||"[]");
const LAYERS={temp:{label:"溫度",unit:"°C",get:h=>h.temp,scale:[[10,"#3b82f6"],[16,"#22c55e"],[22,"#eab308"],[28,"#f97316"],[99,"#ef4444"]],legend:["≤16°C","17–22°C","23–28°C","29°C+"]},
rain:{label:"降雨機率",unit:"%",get:h=>h.rainP,scale:[[20,"#164e63"],[40,"#0ea5e9"],[60,"#2563eb"],[80,"#7c3aed"],[101,"#db2777"]],legend:["≤20%","21–60%","61–80%","81%+"]},
wind:{label:"風速",unit:"km/h",get:h=>h.wind,scale:[[10,"#14532d"],[20,"#65a30d"],[30,"#eab308"],[40,"#f97316"],[999,"#ef4444"]],legend:["≤10","11–30","31–40","41+"]},
hum:{label:"濕度",unit:"%",get:h=>h.hum,scale:[[50,"#a16207"],[70,"#65a30d"],[85,"#0891b2"],[101,"#1d4ed8"]],legend:["≤50%","51–70%","71–85%","86%+"]}};
const color=(l,v)=>LAYERS[l].scale.find(s=>v<=s[0])[1];
const fmtT=t=>t?t.slice(5,10).replace("-","/")+" "+t.slice(11,16):"";
function demoData(c,seed){const base={北部:20,中部:23,南部:26,東部:23,離島:22}[c.region]+((seed*7)%5-2);
 const now=new Date();now.setMinutes(0,0,0);const hourly={time:[],temperature_2m:[],precipitation_probability:[],precipitation:[],weather_code:[],wind_speed_10m:[],relative_humidity_2m:[]};
 for(let i=-12;i<336;i++){const d=new Date(now.getTime()+i*36e5);hourly.time.push(d.toISOString().slice(0,16));
  const wave=Math.sin((d.getHours()-9)/24*6.28)*4+Math.sin(i/37+seed)*2;hourly.temperature_2m.push(+(base+wave).toFixed(1));
  const rp=Math.max(0,Math.min(95,Math.round(35+35*Math.sin(i/29+seed*2))));hourly.precipitation_probability.push(rp);
  hourly.precipitation.push(rp>60?1.2:rp>40?.2:0);hourly.weather_code.push(rp>75?63:rp>45?61:rp>25?3:1);
  hourly.wind_speed_10m.push(+(12+8*Math.abs(Math.sin(i/17+seed))).toFixed(1));hourly.relative_humidity_2m.push(Math.round(65+rp*.3));}
 const daily={time:[],weather_code:[],temperature_2m_max:[],temperature_2m_min:[],precipitation_sum:[],precipitation_probability_max:[],wind_speed_10m_max:[],uv_index_max:[]};
 for(let d=0;d<14;d++){const dt=new Date(now.getTime()+d*864e5);daily.time.push(dt.toISOString().slice(0,10));
  daily.temperature_2m_max.push(+(base+4+Math.sin(d/3+seed)*2).toFixed(1));daily.temperature_2m_min.push(+(base-3+Math.cos(d/4+seed)*2).toFixed(1));
  const rp=Math.round(30+40*Math.abs(Math.sin(d/2.5+seed)));daily.precipitation_probability_max.push(rp);daily.precipitation_sum.push(rp>60?8:rp>40?2:0);
  daily.weather_code.push(rp>70?63:rp>40?61:2);daily.wind_speed_10m_max.push(+(18+seed%10).toFixed(1));daily.uv_index_max.push(6);}
 return{current:{time:hourly.time[12],temperature_2m:hourly.temperature_2m[12],relative_humidity_2m:hourly.relative_humidity_2m[12],apparent_temperature:hourly.temperature_2m[12]+1,precipitation:0,weather_code:hourly.weather_code[12],wind_speed_10m:hourly.wind_speed_10m[12]},hourly,daily};}
async function load(){const lat=C.map(c=>c.lat).join(","),lon=C.map(c=>c.lon).join(",");
 const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max&timezone=Asia%2FTaipei&forecast_days=14`;
 try{const r=await fetch(url);if(!r.ok)throw new Error(r.status);const j=await r.json();const arr=Array.isArray(j)?j:[j];
  C.forEach((c,i)=>W[c.id]=arr[i]);live=true;
  $("#srcLine").textContent=`即時資料來源：Open-Meteo｜更新時間：${fmtT(arr[0].current.time)}（Asia/Taipei）｜22 縣市`;
 }catch(e){C.forEach((c,i)=>W[c.id]=demoData(c,i+1));live=false;
  $("#srcLine").textContent="⚠ 即時 API 連線失敗，目前顯示示範備援資料（非即時），請稍後重新整理。";}
 const times=W.taipei.hourly.time,nowH=new Date().toISOString().slice(0,13);
 startIdx=Math.max(0,times.findIndex(t=>t.slice(0,13)>=nowH));if(startIdx<0)startIdx=0;
 renderAll();readShared();}
const at=(id,off=hourOff)=>{const h=W[id].hourly,i=Math.min(startIdx+off,h.time.length-1);
 return{time:h.time[i],temp:h.temperature_2m[i],rainP:h.precipitation_probability[i]??0,precip:h.precipitation[i]??0,code:h.weather_code[i],wind:h.wind_speed_10m[i],hum:h.relative_humidity_2m[i]};};
function renderAll(){renderMap();renderKpiRank();renderDetail();renderDash();renderTrip();}
function renderMap(){const L=LAYERS[layer];$("#points").innerHTML=C.map(c=>{const v=L.get(at(c.id));
 return`<circle class="pt ${c.id===selected?"sel":""}" data-id="${c.id}" cx="${c.x}" cy="${c.y}" r="13" fill="${color(layer,v)}" tabindex="0" role="button" aria-label="${c.name} ${L.label} ${Math.round(v)}${L.unit}"><title>${c.name}</title></circle>
 <text class="ptVal" x="${c.x}" y="${c.y+4}">${Math.round(v)}</text><text class="ptLabel" x="${c.x}" y="${c.y+26}">${c.name.replace(/[市縣]$/,"")}</text>`;}).join("");
 $$("#points .pt").forEach(p=>{const go=()=>{selected=p.dataset.id;$("#countySel").value=selected;renderAll();};
  p.addEventListener("click",go);p.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go();}});});
 $("#legend").innerHTML=`<strong>${L.label}（${L.unit}）</strong>`+L.legend.map((t,i)=>`<span><i style="background:${L.scale[Math.min(i+1,L.scale.length-1)][1]}"></i>${t}</span>`).join("");
 $("#timeLabel").textContent=hourOff===0?"現在":fmtT(at("taipei").time)+`（+${hourOff} 小時）`;}
function renderKpiRank(){const rows=C.map(c=>({c,h:at(c.id)}));
 const hot=[...rows].sort((a,b)=>b.h.temp-a.h.temp)[0],cold=[...rows].sort((a,b)=>a.h.temp-b.h.temp)[0],
 rain=[...rows].sort((a,b)=>b.h.rainP-a.h.rainP)[0],wind=[...rows].sort((a,b)=>b.h.wind-a.h.wind)[0],
 avg=rows.reduce((s,r)=>s+r.h.temp,0)/rows.length;
 $("#kpis").innerHTML=[[hot.c.name+" 最高溫",hot.h.temp+"°C"],[cold.c.name+" 最低溫",cold.h.temp+"°C"],["全台平均溫",avg.toFixed(1)+"°C"],[rain.c.name+" 降雨機率最高",rain.h.rainP+"%"],[wind.c.name+" 風速最高",wind.h.wind+" km/h"]]
  .map(k=>`<div class="kpi">${k[0]}<b>${k[1]}</b></div>`).join("");
 const L=LAYERS[layer];$("#rankTitle").textContent=L.label+"排行（"+fmtT(at("taipei").time)+"）";
 $("#ranking").innerHTML=[...rows].sort((a,b)=>L.get(b.h)-L.get(a.h)).slice(0,10)
  .map(r=>`<li><button data-id="${r.c.id}">${r.c.name}（${r.c.region}）</button><span>${Math.round(L.get(r.h))}${L.unit}</span></li>`).join("");
 $$("#ranking button").forEach(b=>b.onclick=()=>{selected=b.dataset.id;$("#countySel").value=selected;renderAll();});}
function summary(c){const w=W[c.id],d=w.daily,h0=at(c.id,0),h24=at(c.id,24),h72=at(c.id,71);
 const dt=(h24.temp-h0.temp).toFixed(1),rainDays=d.precipitation_probability_max.slice(0,7).filter(x=>x>=50).length;
 const trend=dt>1.5?`未來 24 小時回暖約 ${dt}°C`:dt<-1.5?`未來 24 小時降溫約 ${Math.abs(dt)}°C`:"未來 24 小時溫度大致持平";
 return`${c.name}目前 ${window.WMO[w.current.weather_code]||""}、${w.current.temperature_2m}°C。${trend}；72 小時後約 ${h72.temp}°C、降雨機率 ${h72.rainP}%。未來一週有 ${rainDays} 天降雨機率達 50% 以上，最高溫 ${Math.max(...d.temperature_2m_max.slice(0,7))}°C、最低溫 ${Math.min(...d.temperature_2m_min.slice(0,7))}°C，日夜溫差請留意。`;}
function indices(c){const w=W[c.id],t=w.current.temperature_2m,rp=Math.max(...w.hourly.precipitation_probability.slice(startIdx,startIdx+12)),uv=w.daily.uv_index_max[0]||0,wind=w.current.wind_speed_10m;
 return[["穿著指數",t>=28?"短袖透氣":t>=23?"短袖＋薄外套":t>=18?"長袖＋外套":"保暖外套"],["雨具",rp>=60?"必帶雨傘":rp>=30?"建議攜帶":"可不帶"],
 ["防曬",uv>=8?"強，務必防曬":uv>=5?"中等，建議防曬":"較弱"],["出行",wind>=40||rp>=80?"留意強風大雨":rp>=50?"路面濕滑慢行":"大致適合出行"]];}
function lineChart(series,labels,unit){const w=900,h=240,p=36,vals=series.flatMap(s=>s.data),min=Math.min(...vals)-2,max=Math.max(...vals)+2;
 const X=i=>p+i*(w-2*p)/(labels.length-1),Y=v=>h-p-(v-min)*(h-2*p)/(max-min||1);
 return`<svg viewBox="0 0 ${w} ${h}" role="img">${series.map(s=>`<polyline fill="none" stroke="${s.color}" stroke-width="2.5" points="${s.data.map((v,i)=>X(i)+","+Y(v)).join(" ")}"/>`).join("")}
 ${labels.map((l,i)=>i%Math.ceil(labels.length/8)===0?`<text x="${X(i)}" y="${h-8}" fill="#a9cbe4" font-size="12" text-anchor="middle">${l}</text>`:"").join("")}
 <text x="6" y="18" fill="#ffd166" font-size="13">${series.map(s=>s.name).join(" / ")}（${unit}）範圍 ${min.toFixed(0)}–${max.toFixed(0)}</text></svg>`;}
function renderDetail(){const c=C.find(x=>x.id===selected),w=W[c.id];$("#detailTitle").textContent=c.name+"天氣變化詳情";
 $("#detailBody").innerHTML=`<div class="detailGrid"><img src="${c.img}" alt="${c.name}代表真實照片"><div>
 <p class="temp">${w.current.temperature_2m}°C <small>${window.WMO[w.current.weather_code]||""}，體感 ${w.current.apparent_temperature}°C</small></p>
 <p>${summary(c)}</p><p>濕度 ${w.current.relative_humidity_2m}%｜風速 ${w.current.wind_speed_10m} km/h｜目前降雨 ${w.current.precipitation} mm｜今日 ${w.daily.temperature_2m_min[0]}–${w.daily.temperature_2m_max[0]}°C、降雨機率最高 ${w.daily.precipitation_probability_max[0]}%、UV 最高 ${w.daily.uv_index_max[0]}</p>
 <div class="idx">${indices(c).map(i=>`<div>${i[0]}<br><strong>${i[1]}</strong></div>`).join("")}</div>
 <p class="hint">建議為規則產生，僅供參考。</p></div></div>`;
 const idx=Array.from({length:72},(_,i)=>startIdx+i),labs=idx.map(i=>W[c.id].hourly.time[i].slice(5,13).replace("T"," "));
 $("#hourlyChart").innerHTML=lineChart([{name:"溫度°C",color:"#ffd166",data:idx.map(i=>w.hourly.temperature_2m[i])},
  {name:"降雨機率%",color:"#38bdf8",data:idx.map(i=>w.hourly.precipitation_probability[i]??0)}],labs,"°C/%");
 $("#dailyChart").innerHTML=lineChart([{name:"最高溫",color:"#fb923c",data:w.daily.temperature_2m_max},
  {name:"最低溫",color:"#38bdf8",data:w.daily.temperature_2m_min}],w.daily.time.map(t=>t.slice(5)),"°C");
 $("#dailyTable").innerHTML=`<table><tr><th>日期</th><th>天氣</th><th>高/低溫</th><th>降雨量</th><th>降雨機率</th><th>最大風速</th><th>UV</th></tr>
 ${w.daily.time.map((t,i)=>`<tr><td>${t}</td><td>${window.WMO[w.daily.weather_code[i]]||""}</td><td>${w.daily.temperature_2m_max[i]} / ${w.daily.temperature_2m_min[i]}°C</td><td>${w.daily.precipitation_sum[i]} mm</td><td>${w.daily.precipitation_probability_max[i]}%</td><td>${w.daily.wind_speed_10m_max[i]} km/h</td><td>${w.daily.uv_index_max[i]}</td></tr>`).join("")}</table>`;}
function filtered(){const kw=$("#fKw").value.trim(),rg=$("#fRegion").value,ty=$("#fType").value,tp=$("#fTemp").value,rn=$("#fRain").value;
 let rows=C.map(c=>({c,h:at(c.id)})).filter(r=>(!kw||r.c.name.includes(kw))&&(!rg||r.c.region===rg)&&(!ty||window.wxType(r.h.code)===ty)
  &&(!tp||(tp==="cold"?r.h.temp<=18:tp==="mild"?r.h.temp>18&&r.h.temp<=25:r.h.temp>25))
  &&(!rn||(rn==="low"?r.h.rainP<30:rn==="mid"?r.h.rainP>=30&&r.h.rainP<=60:r.h.rainP>60)));
 const s=$("#fSort").value;rows.sort((a,b)=>s==="tempAsc"?a.h.temp-b.h.temp:s==="rainDesc"?b.h.rainP-a.h.rainP:s==="windDesc"?b.h.wind-a.h.wind:s==="name"?a.c.name.localeCompare(b.c.name,"zh-Hant"):b.h.temp-a.h.temp);
 return rows;}
function bars(el,pairs,max){$(el).innerHTML=pairs.map(p=>`<div class="barRow"><span>${p[0]}</span><div class="bar"><i style="width:${Math.max(3,p[1]/max*100)}%"></i></div><span>${p[2]}</span></div>`).join("");}
function renderDash(){const rows=filtered(),types=["晴朗","多雲","霧","降雨","雷雨"],regions=["北部","中部","南部","東部","離島"];
 $("#matrix").innerHTML=`<table><tr><th>地區＼型態</th>${types.map(t=>`<th>${t}</th>`).join("")}</tr>
 ${regions.map(rg=>`<tr><th>${rg}</th>${types.map(t=>{const n=C.filter(c=>c.region===rg&&window.wxType(at(c.id).code)===t).length;
  return`<td class="cell ${n>=3?"hot":""}" data-r="${rg}" data-t="${t}" tabindex="0">${n}</td>`;}).join("")}</tr>`).join("")}</table>`;
 $$("#matrix .cell").forEach(td=>{const go=()=>{$("#fRegion").value=td.dataset.r;$("#fType").value=td.dataset.t;renderDash();};
  td.onclick=go;td.onkeydown=e=>{if(e.key==="Enter")go();};});
 bars("#regionChart",regions.map(rg=>{const a=C.filter(c=>c.region===rg).map(c=>at(c.id).temp);const v=a.reduce((s,x)=>s+x,0)/a.length;return[rg,v,v.toFixed(1)+"°C"];}),35);
 bars("#typeChart",types.map(t=>[t,C.filter(c=>window.wxType(at(c.id).code)===t).length,C.filter(c=>window.wxType(at(c.id).code)===t).length+" 縣市"]),22);
 $("#cardCount").textContent=`符合條件 ${rows.length} / 22 縣市（時間：${fmtT(at("taipei").time)}）`;
 $("#cards").innerHTML=rows.map(r=>`<article class="card"><img src="${r.c.img}" alt="${r.c.name}代表真實照片"><div class="bd">
  <h3>${r.c.name} <small>${r.c.region}</small></h3><p class="temp">${r.h.temp}°C</p>
  <p>${window.WMO[r.h.code]||""}｜降雨機率 ${r.h.rainP}%<br>濕度 ${r.h.hum}%｜風速 ${r.h.wind} km/h</p>
  <button data-view="${r.c.id}">看詳情</button> <label><input type="checkbox" data-cmp="${r.c.id}" ${compare.has(r.c.id)?"checked":""}> 比較</label></div></article>`).join("")||"<p>無符合縣市，請放寬篩選。</p>";
 $$("[data-view]").forEach(b=>b.onclick=()=>{selected=b.dataset.view;$("#countySel").value=selected;renderAll();$("#detail").scrollIntoView({behavior:"smooth"});});
 $$("[data-cmp]").forEach(ch=>ch.onchange=()=>{if(ch.checked){if(compare.size>=4){ch.checked=false;alert("最多比較 4 個縣市");return;}compare.add(ch.dataset.cmp);}else compare.delete(ch.dataset.cmp);renderCompare();});
 renderCompare();}
function renderCompare(){if(!compare.size){$("#compare").innerHTML="<p>在縣市卡片勾選「比較」即可並排比較未來一週。</p>";return;}
 const cs=[...compare].map(id=>C.find(c=>c.id===id));
 $("#compare").innerHTML=`<table><tr><th>日期</th>${cs.map(c=>`<th>${c.name}</th>`).join("")}</tr>
 ${W[cs[0].id].daily.time.slice(0,7).map((t,i)=>`<tr><td>${t}</td>${cs.map(c=>{const d=W[c.id].daily;return`<td>${window.WMO[d.weather_code[i]]||""}<br>${d.temperature_2m_min[i]}–${d.temperature_2m_max[i]}°C<br>雨 ${d.precipitation_probability_max[i]}%</td>`;}).join("")}</tr>`).join("")}</table>`;}
function tripWx(item){const c=C.find(x=>x.id===item.id),d=W[c.id].daily,i=d.time.indexOf(item.date);
 if(i<0)return`${c.name} ${item.date}：超出 14 天預報範圍`;
 return`${c.name} ${item.date}：${window.WMO[d.weather_code[i]]||""}，${d.temperature_2m_min[i]}–${d.temperature_2m_max[i]}°C，降雨機率 ${d.precipitation_probability_max[i]}%，降雨量 ${d.precipitation_sum[i]} mm，最大風速 ${d.wind_speed_10m_max[i]} km/h`;}
function renderTrip(){localStorage.setItem("wxTripV2",JSON.stringify(trip));
 $("#tripList").innerHTML=trip.length?trip.map((t,i)=>`<div class="tripItem"><strong>${i+1}. ${tripWx(t)}</strong>
 <button data-up="${i}">↑</button><button data-down="${i}">↓</button><button data-del="${i}">移除</button></div>`).join(""):"<p>尚未加入任何縣市。</p>";
 $$("[data-del]").forEach(b=>b.onclick=()=>{trip.splice(+b.dataset.del,1);renderTrip();});
 $$("[data-up]").forEach(b=>b.onclick=()=>{const i=+b.dataset.up;if(i>0)[trip[i-1],trip[i]]=[trip[i],trip[i-1]];renderTrip();});
 $$("[data-down]").forEach(b=>b.onclick=()=>{const i=+b.dataset.down;if(i<trip.length-1)[trip[i+1],trip[i]]=[trip[i],trip[i+1]];renderTrip();});}
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.replaceAll("-","+").replaceAll("_","/")))));
function readShared(){const m=location.hash.match(/#trip=([\w-]+)/);if(!m)return;try{const o=dec(m[1]);
 $("#sharedTrip").innerHTML=`<h3>分享的行程天氣：${o.name||""}</h3>`+o.items.map(t=>`<div class="tripItem">${tripWx(t)}</div>`).join("")
 +`<button id="loadShared" class="primary">載入到我的清單</button>`;
 $("#loadShared").onclick=()=>{trip=o.items;$("#tripName").value=o.name||"";renderTrip();};}catch(e){$("#sharedTrip").textContent="分享連結無法解析。";}}
async function copy(txt,msg){try{await navigator.clipboard.writeText(txt);alert(msg);}catch(e){prompt("請手動複製：",txt);}}
function init(){$("#countySel").innerHTML=C.map(c=>`<option value="${c.id}">${c.name}</option>`).join("");
 $("#tripCounty").innerHTML=$("#countySel").innerHTML;$("#tripDate").value=new Date().toISOString().slice(0,10);
 $("#countySel").onchange=e=>{selected=e.target.value;renderAll();};
 $$(".layers button").forEach(b=>b.onclick=()=>{layer=b.dataset.layer;$$(".layers button").forEach(x=>x.classList.toggle("on",x===b));renderMap();renderKpiRank();});
 $("#timeSlider").oninput=e=>{hourOff=+e.target.value;renderMap();renderKpiRank();renderDash();};
 $("#playBtn").onclick=()=>{if(playing){clearInterval(playing);playing=null;$("#playBtn").textContent="▶ 播放";return;}
  $("#playBtn").textContent="⏸ 暫停";playing=setInterval(()=>{hourOff=(hourOff+1)%72;$("#timeSlider").value=hourOff;renderMap();renderKpiRank();renderDash();},700);};
 ["fKw","fRegion","fType","fTemp","fRain","fSort"].forEach(id=>$("#"+id).addEventListener("input",renderDash));
 $("#tripAdd").onclick=()=>{trip.push({id:$("#tripCounty").value,date:$("#tripDate").value});renderTrip();};
 $("#tripShare").onclick=()=>{const url=location.origin+location.pathname+"#trip="+enc({name:$("#tripName").value,items:trip});history.replaceState(null,"",url);copy(url,"分享連結已複製，開啟即可在網頁顯示行程天氣。");};
 $("#tripPrint").onclick=()=>print();
 $("#tripDl").onclick=()=>{const txt=$("#tripName").value+"\n"+trip.map(tripWx).join("\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/plain"}));a.download="行程天氣清單.txt";a.click();};
 $("#copySite").onclick=()=>copy(location.origin+location.pathname,"網站連結已複製。");
 load();}
document.addEventListener("DOMContentLoaded",init);
