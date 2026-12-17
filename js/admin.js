const $=s=>document.querySelector(s);
const DEMO_EMAIL="changtingxie@gmail.com",DEMO_PW="78257191"; // 後台帳號（公開 repo 可見，勿與其他重要帳號共用密碼；正式版改用 Supabase Auth）
const seed=[["王小明","ming@example.tw","0912-000-001","臺北市","北部","每日預報",3,"啟用","2026-08-03"],
["陳小華","hua@example.tw","0912-000-002","高雄市","南部","降雨提醒",5,"啟用","2026-08-18"],
["林大同","tong@example.tw","0912-000-003","花蓮縣","東部","警特報",2,"啟用","2026-09-02"],
["張美玲","mei@example.tw","0912-000-004","臺中市","中部","每日預報",4,"啟用","2026-09-21"],
["李志強","zhi@example.tw","0912-000-005","澎湖縣","離島","警特報",1,"停用","2026-10-05"],
["黃雅婷","ya@example.tw","0912-000-006","宜蘭縣","北部","降雨提醒",6,"啟用","2026-10-19"],
["吳建宏","jian@example.tw","0912-000-007","臺南市","南部","每日預報",2,"啟用","2026-11-01"],
["劉淑芬","fen@example.tw","0912-000-008","南投縣","中部","不通知",0,"啟用","2026-11-14"],
["蔡宗翰","han@example.tw","0912-000-009","臺東縣","東部","降雨提醒",3,"啟用","2026-11-28"],
["鄭佳怡","yi@example.tw","0912-000-010","桃園市","北部","每日預報",7,"啟用","2026-12-02"],
["謝承恩","en@example.tw","0912-000-011","屏東縣","南部","警特報",2,"啟用","2026-12-09"],
["許心怡","xin@example.tw","0912-000-012","金門縣","離島","每日預報",1,"停用","2026-12-15"]]
.map((r,i)=>({id:i+1,name:r[0],email:r[1],phone:r[2],county:r[3],region:r[4],notify:r[5],trips:r[6],status:r[7],created:r[8]}));
let users=JSON.parse(localStorage.getItem("wxUsersV2")||"null")||structuredClone(seed);
const save=()=>localStorage.setItem("wxUsersV2",JSON.stringify(users));
function bars(el,pairs){const max=Math.max(1,...pairs.map(p=>p[1]));
 $(el).innerHTML=pairs.map(p=>`<div class="barRow"><span>${p[0]}</span><div class="bar"><i style="width:${p[1]/max*100}%"></i></div><span>${p[1]}</span></div>`).join("");}
const countBy=k=>{const m={};users.forEach(u=>m[u[k]]=(m[u[k]]||0)+1);return Object.entries(m);};
function render(){save();
 $("#kpis").innerHTML=[["總用戶",users.length],["啟用中",users.filter(u=>u.status==="啟用").length],
 ["總行程數",users.reduce((s,u)=>s+ +u.trips,0)],["訂閱通知",users.filter(u=>u.notify!=="不通知").length]]
 .map(k=>`<div class="kpi">${k[0]}<b>${k[1]}</b></div>`).join("");
 const months={};users.forEach(u=>{const m=u.created.slice(0,7);months[m]=(months[m]||0)+1;});
 bars("#growthChart",Object.entries(months).sort());bars("#regionChart",countBy("region"));
 bars("#notifyChart",countBy("notify"));bars("#statusChart",countBy("status"));
 const q=$("#q").value.trim().toLowerCase(),rg=$("#fRegion").value,st=$("#fStatus").value;
 let rows=users.filter(u=>(!q||(u.name+u.email+u.phone).toLowerCase().includes(q))&&(!rg||u.region===rg)&&(!st||u.status===st));
 const s=$("#fSort").value;rows.sort((a,b)=>s==="name"?a.name.localeCompare(b.name,"zh-Hant"):s==="trips"?b.trips-a.trips:a.created.localeCompare(b.created));
 $("#tbody").innerHTML=rows.map(u=>`<tr><td>${u.name}</td><td>${u.email}</td><td>${u.phone}</td><td>${u.county}</td><td>${u.region}</td><td>${u.notify}</td><td>${u.trips}</td><td>${u.status}</td><td>${u.created}</td>
 <td><button data-edit="${u.id}">編輯</button> <button data-del="${u.id}">刪除</button></td></tr>`).join("")||'<tr><td colspan="10">無符合用戶</td></tr>';
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{const u=users.find(x=>x.id==b.dataset.edit);
  $("#uId").value=u.id;$("#uName").value=u.name;$("#uEmail").value=u.email;$("#uPhone").value=u.phone;$("#uCounty").value=u.county;
  $("#uRegion").value=u.region;$("#uNotify").value=u.notify;$("#uTrips").value=u.trips;$("#uStatus").value=u.status;});
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{if(confirm("確定刪除此用戶？")){users=users.filter(x=>x.id!=b.dataset.del);render();}});}
function showAdmin(on){$("#loginBox").hidden=on;$("#adminBox").hidden=!on;$("#logoutBtn").hidden=!on;if(on)render();}
document.addEventListener("DOMContentLoaded",()=>{
 showAdmin(sessionStorage.getItem("wxAdminV2")==="1");
 $("#loginForm").onsubmit=e=>{e.preventDefault();
  if($("#loginEmail").value.trim()===DEMO_EMAIL&&$("#loginPw").value===DEMO_PW){sessionStorage.setItem("wxAdminV2","1");showAdmin(true);}
  else $("#loginMsg").textContent="帳號或密碼錯誤。";};
 $("#logoutBtn").onclick=()=>{sessionStorage.removeItem("wxAdminV2");showAdmin(false);};
 ["q","fRegion","fStatus","fSort"].forEach(id=>$("#"+id).addEventListener("input",render));
 $("#resetForm").onclick=()=>{$("#userForm").reset();$("#uId").value="";};
 $("#userForm").onsubmit=e=>{e.preventDefault();const id=$("#uId").value,email=$("#uEmail").value.trim();
  if(users.some(u=>u.email===email&&String(u.id)!==id)){alert("Email 已存在，不可重複。");return;}
  const data={name:$("#uName").value.trim(),email,phone:$("#uPhone").value.trim(),county:$("#uCounty").value.trim(),
   region:$("#uRegion").value,notify:$("#uNotify").value,trips:+$("#uTrips").value||0,status:$("#uStatus").value};
  if(id)Object.assign(users.find(u=>u.id==id),data);
  else users.push({id:Date.now(),created:new Date().toISOString().slice(0,10),...data});
  $("#userForm").reset();$("#uId").value="";render();};
 $("#exportCsv").onclick=()=>{const head="姓名,Email,電話,關注縣市,地區,通知偏好,行程數,狀態,建立日期";
  const txt="\ufeff"+head+"\n"+users.map(u=>[u.name,u.email,u.phone,u.county,u.region,u.notify,u.trips,u.status,u.created].join(",")).join("\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/csv"}));a.download="users.csv";a.click();};
 $("#restoreDemo").onclick=()=>{if(confirm("還原示範資料？")){users=structuredClone(seed);render();}};});
