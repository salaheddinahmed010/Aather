/* مسابقة آثر: أسبوعية 50ج وشهرية 200ج + لوحة الشرف + طلب الجائزة + لوحة التحكم السرية (#/Control) */
const ADMIN="salaheddinahmed010@gmail.com",CN=25,PRIZE={weekly:50,monthly:200},KIND={weekly:"الأسبوعية",monthly:"الشهرية"},
WAL=["Vodafone Cash","Orange Cash","Etisalat Cash","WE Pay","InstaPay"],DONATE_TO="" /* ضع رقم محفظتك هنا ليظهر للداعمين */;
const CT=id=>db.collection("contests").doc(id),EN=id=>CT(id).collection("entries"),PO=()=>db.collection("payout_requests");
const addD=(s,n)=>{const d=new Date(s+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
/* الأسبوع من السبت إلى الجمعة، والشهر ميلادي. o = عدد الفترات السابقة */
function perOf(k,o=0){const t=dkey();if(k==="weekly"){const st=addD(t,-((new Date(t+"T00:00:00Z").getUTCDay()+1)%7)-7*o);return{id:"weekly-"+st,start:st,end:addD(st,6),kind:k}}
 const d=new Date(Date.UTC(+t.slice(0,4),+t.slice(5,7)-1-o,1)),ym=d.toISOString().slice(0,7),last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
 return{id:"monthly-"+ym,start:ym+"-01",end:ym+"-"+String(last).padStart(2,"0"),kind:k}}
const dleft=p=>Math.max(0,Math.round((new Date(p.end+"T00:00:00Z")-new Date(dkey()+"T00:00:00Z"))/864e5)+1);
/* نفس الأسئلة لكل المتسابقين في الفترة الواحدة (خلط ثابت من رقم الفترة) */
function rng(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}}
let ALLQ;async function cqs(id){ALLQ=ALLQ||await (await fetch("contest-questions.json")).json();const r=rng(id),a=[...ALLQ];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,CN)}
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,"0")).join("");
async function cinfo(k){const p=perOf(k);let c={};try{const d=await CT(p.id).get();if(d.exists)c=d.data()}catch(e){DBERR(e)}return{...p,prize:c.prizeAmount||PRIZE[k],active:c.isActive!==false,c}}
async function board(id){const s=await EN(id).orderBy("points","desc").limit(20).get();return s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.points-a.points||(a.ts||0)-(b.ts||0))}
window.contestRank=async r=>{const d=await EN(r.cid).doc(user.uid).get();if(d.exists)r.points=d.data().points;return(await EN(r.cid).where("points",">",r.points).get()).size+1};
const TROPHY=`<svg viewBox="0 0 100 100"><path d="M30 14h40v22a20 20 0 0 1-40 0z" fill="#d9b862" stroke="#9a7a2e" stroke-width="3"/><path d="M30 20H16v6a14 14 0 0 0 14 14M70 20h14v6a14 14 0 0 1-14 14" fill="none" stroke="#9a7a2e" stroke-width="4"/><path d="M50 56v18M34 86h32M40 74h20v12H40z" fill="#b3924a" stroke="#9a7a2e" stroke-width="3" stroke-linejoin="round"/><path d="M50 22l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#fff8dc"/></svg>`;
const MED=["🥇","🥈","🥉"];
/* الاسم الأول كامل، وباقي الكلمات: أول 4 حروف ثم **** (الكلمة القصيرة تُخفى كلها) */
const maskName=n=>String(n||"").trim().split(/\s+/).filter(Boolean).map((w,i)=>{if(!i)return w;const c=[...w];return c.length>4?c.slice(0,4).join("")+"****":"****"}).join(" ")||"متسابق";
const ej=e=>e.exists&&(e.data().ans||[]).length>0;

/* ===== صفحة المسابقة ===== */
let cvk="weekly";
window.contestView=async function(){const el=$("#contest");el.innerHTML='<div class="card"><p>جاري التحميل…</p></div>';
 try{const cs=await Promise.all(["weekly","monthly"].map(cinfo)),es=await Promise.all(cs.map(c=>EN(c.id).doc(user.uid).get()));
 const wins=(await db.collection("contests").where("winnerId","==",user.uid).get()).docs,prs=await Promise.all(wins.map(d=>PO().doc(d.id+"_"+user.uid).get()));
 const don=(await db.collection("donations").where("status","==","verified").limit(30).get()).docs.map(d=>d.data());
 const card=(c,e)=>`<div class="card cc tilt"><span class="prize">🏆 جائزة ${c.prize} جنيه</span><h2 style="margin:8px 0">المسابقة ${KIND[c.kind]}</h2><p>${CN} سؤالًا · 30 ثانية لكل سؤال · تنتهي بعد ${dleft(c)} يوم</p>${ej(e)?`<div class="note">شاركت ✓ — نقاطك ${e.data().points} · الإجابات الصحيحة ${e.data().score}/${CN}</div>`:`<button class="btn btn-g" data-s="${c.kind}" ${c.active?"":"disabled"}>${c.active?"ابدأ المسابقة":"المسابقة مغلقة"}</button>`}</div>`;
 const pay=p=>({pending:"طلبك قيد المراجعة ⏳ سيصلك التحويل قريبًا بإذن الله",paid:"✅ تم تحويل الجائزة"+(p.adminMessage?" — "+esc(p.adminMessage):""),rejected:"❌ تعذّر صرف الجائزة"+(p.adminMessage?" — "+esc(p.adminMessage):"")}[p.status]||"");
 const claim=(id,c)=>`<p>اكتب بيانات محفظتك لنحوّل لك الجائزة:</p><select id="wt-${id}">${WAL.map(w=>`<option>${w}</option>`).join("")}</select><input id="wn-${id}" inputmode="numeric" placeholder="رقم المحفظة" dir="ltr"><br><button class="btn btn-g" data-claim="${id}" data-amt="${c.prizeAmount}">طلب استلام الجائزة</button>`;
 el.innerHTML=`<div class="card tilt"><div class="clock3d">${TROPHY}</div><h1>المسابقات</h1><p>تنافس واربح · الأسئلة نفسها لكل المتسابقين في الفترة</p></div>`+cs.map((c,i)=>card(c,es[i])).join("")+
 wins.map((d,i)=>{const c=d.data(),p=prs[i];return`<div class="card cc"><span class="prize">🎉 مبروك، فزت!</span><h2 style="margin:8px 0">${esc(c.title||"مسابقة آثر")}</h2><p>جائزتك ${c.prizeAmount} جنيه</p>${p.exists?`<div class="note">${pay(p.data())}</div>`:claim(d.id,c)}</div>`}).join("")+
 `<div class="card"><h2>🏅 لوحة الشرف</h2><div class="seg" id="bs"><a data-k="weekly">الأسبوعية</a><a data-k="monthly">الشهرية</a></div><div class="lb" id="bl"></div><div class="note" style="margin-top:12px">اختيار الفائز الأسبوعي يوم الجمعة، والشهري أول كل شهر، من لوحة الشرف حسب نقاطك. وأسئلة يوم الجمعة تُضاف إلى نقاط لوحة الشرف (أما الأسئلة اليومية فلا تُحتسب).</div></div>
 <div class="card"><h2>🤝 ادعم المسابقة</h2><p>${DONATE_TO?`حوّل إلى <b dir="ltr">${DONATE_TO}</b> ثم سجّل بياناتك ليظهر اسمك بعد تأكيد الإدارة:`:"سجّل بيانات تحويلك ليظهر اسمك بعد تأكيد الإدارة:"}</p><input id="d1" placeholder="الاسم (اختياري)"><input id="d2" type="number" inputmode="numeric" placeholder="المبلغ بالجنيه"><input id="d3" maxlength="4" inputmode="numeric" placeholder="آخر 4 أرقام من رقم العملية"><br><button class="btn btn-g" id="d4">تسجيل الدعم</button><div class="lb" style="margin-top:12px">${don.length?don.map(d=>`<div class="lr"><span class="n">💚</span><b style="flex:1">${esc(d.donorName||"فاعل خير")}</b><b class="gold">${+d.amount} ج</b></div>`).join(""):"<small>كن أول الداعمين</small>"}</div></div>`;
 el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>contestStart(b.dataset.s));
 el.querySelectorAll("[data-claim]").forEach(b=>b.onclick=()=>claimPrize(b.dataset.claim,+b.dataset.amt));
 $("#d4").onclick=donate;
 el.querySelectorAll("#bs a").forEach(a=>a.onclick=()=>loadBoard(a.dataset.k));loadBoard(cvk)}
 catch(e){DBERR(e);el.innerHTML='<div class="card"><p>تعذّر تحميل المسابقة. تأكد من إعداد Firestore والقواعد.</p></div>'}};
async function loadBoard(k){cvk=k;document.querySelectorAll("#bs a").forEach(a=>a.classList.toggle("on",a.dataset.k===k));const box=$("#bl");box.innerHTML="<small>جاري التحميل…</small>";
 try{const l=await board(perOf(k).id);box.innerHTML=l.length?l.map((e,i)=>`<div class="lr${i<3?" g"+(i+1):""}${e.id===user.uid?" me":""}"><span class="n">${MED[i]||i+1}</span><b style="flex:1">${esc(maskName(e.userName))}</b><small>${(e.ans||[]).length?e.score+"/"+CN:"أسئلة الجمعة"}</small><b class="gold">${e.points}</b></div>`).join(""):"<small>لا متسابقين بعد، كن الأول!</small>"}catch(e){DBERR(e)}}
async function claimPrize(cid,amt){const n=$("#wn-"+cid).value.trim(),t=$("#wt-"+cid).value;if(t!=="InstaPay"&&!/^01\d{9}$/.test(n))return toast("اكتب رقم محفظة صحيح من 11 رقم يبدأ بـ 01");if(n.length<6)return toast("اكتب رقم المحفظة");
 try{await PO().doc(cid+"_"+user.uid).set({userId:user.uid,userName:user.displayName,contestId:cid,walletNumber:n,walletType:t,amount:amt,status:"pending",createdAt:Date.now()});toast("تم إرسال طلبك، سنحوّل الجائزة قريبًا");contestView()}catch(e){DBERR(e)}}
async function donate(){const a=+$("#d2").value,r=$("#d3").value.trim();if(!(a>0)||r.length<3)return toast("اكتب المبلغ وآخر أرقام من رقم العملية");
 try{await db.collection("donations").add({donorName:$("#d1").value.trim().slice(0,40)||"فاعل خير",amount:a,transactionRef:r,status:"pending",userId:user.uid,ts:Date.now()});toast("جزاك الله خيرًا، سيظهر اسمك بعد التأكيد");["d1","d2","d3"].forEach(i=>$("#"+i).value="")}catch(e){DBERR(e)}}

/* ===== تشغيل المسابقة وإنهاؤها ===== */
window.contestStart=async function(k){const c=await cinfo(k);if(!c.active)return toast("المسابقة مغلقة");
 {const d=await EN(c.id).doc(user.uid).get();if(ej(d))return toast("شاركت في هذه المسابقة من قبل")}
 N=CN;qz={type:"contest",kind:k,cid:c.id,qs:await cqs(c.id),i:0,score:0,pts:0,ans:[],live:true};show("quiz");ask()};
window.contestFinish=async function(){qz.live=false;const d=now(),pct=Math.round(qz.score/CN*100),cp=qz.score*100+qz.pts,passed=qz.score/CN>=PASS,ref=EN(qz.cid).doc(user.uid);let tot=cp;
 const rec={type:"contest",kind:qz.kind,cid:qz.cid,date:dkey(),score:qz.score,total:CN,pct,passed,name:user.displayName,
 dateStr:d.toLocaleDateString("ar-EG",{timeZone:TZ,weekday:"long",year:"numeric",month:"long",day:"numeric"}),timeStr:d.toLocaleTimeString("ar-EG",{timeZone:TZ,hour:"2-digit",minute:"2-digit"})};
 try{await db.runTransaction(async t=>{const x=await t.get(ref),e=x.exists?x.data():{};if((e.ans||[]).length)throw new Error("شاركت من قبل");const fp=e.fpts||0;tot=cp+fp;
  t.set(ref,{userId:user.uid,userName:maskName(user.displayName),score:qz.score,total:CN,pct,ans:qz.ans,cpts:cp,fpts:fp,fdays:e.fdays||[],points:tot,ts:e.ts||Date.now()})})}catch(e){DBERR(e)}
 rec.points=tot;rec.rank=await contestRank(rec).catch(()=>1);await S.set("contest-"+rec.cid,rec);show("res");
 $("#rc").innerHTML=`<div class="big">${tot}</div><p>نقطة · ${qz.score} / ${CN} إجابة صحيحة · ${pct}%</p><h2>🏅 مركزك الآن: ${rec.rank}</h2>`+(passed?`<div class="cert"><img id="ci"></div><button class="btn btn-g" id="dl">حفظ الشهادة PNG</button>`:`<p>لم تبلغ 50% لنيل الشهادة، لكن نقاطك محفوظة في لوحة الشرف.</p>`)+`<p style="margin-top:14px"><button class="btn btn-g" onclick="show('contest')">لوحة الشرف</button></p>`;
 if(passed){const u=await makeCert(rec);$("#ci").src=u;$("#dl").onclick=()=>dl(u,rec)}};
/* أسئلة الجمعة تُضاف إلى نقاط لوحة الشرف الأسبوعية والشهرية (الأسئلة اليومية لا تُضاف) */
window.addFridayPts=async function(day,score,pts){const add=score*100+pts;
 for(const k of["weekly","monthly"]){const ref=EN(perOf(k).id).doc(user.uid);
  await db.runTransaction(async t=>{const x=await t.get(ref),e=x.exists?x.data():null;if(e&&(e.fdays||[]).includes(day))return;
   const b=e||{userId:user.uid,userName:maskName(user.displayName),score:0,total:CN,pct:0,ans:[],cpts:0,fpts:0,fdays:[],points:0},cp=b.cpts??b.points??0,fp=(b.fpts||0)+add;
   t.set(ref,{...b,cpts:cp,fpts:fp,fdays:[...(b.fdays||[]),day],points:cp+fp,ts:b.ts||Date.now()})})}
 toast("أُضيفت "+add+" نقطة إلى لوحة الشرف")};

/* ===== لوحة التحكم السرية: الرابط #/Control ===== */
let ck=["weekly",0],ctlU=[],ctlE,ctlTop,ctlFirst=1;
window.ctlRoute=function(){if(location.hash!=="#/Control"||!user)return;if(user.email!==ADMIN)return toast("غير مصرّح لك بدخول هذه الصفحة");show("control");ctl()};
addEventListener("hashchange",()=>user&&ctlRoute());
async function mk(p){const qs=await cqs(p.id);await CT(p.id).set({title:"مسابقة آثر "+KIND[p.kind],type:p.kind,prizeAmount:PRIZE[p.kind],correctAnswerHash:await sha(qs.map(q=>q.a).join("")),isActive:true},{merge:true})}
function notify(m){toast(m);navigator.vibrate&&navigator.vibrate(200);try{new Notification("آثر",{body:m})}catch(e){}}
function ctl(){ctlU.forEach(f=>f());ctlU=[];ctlE&&ctlE();ctlFirst=1;try{Notification.permission==="default"&&Notification.requestPermission()}catch(e){}
 const nm=[["weekly",0,"الأسبوع الحالي"],["weekly",1,"الأسبوع السابق"],["monthly",0,"الشهر الحالي"],["monthly",1,"الشهر السابق"]];
 $("#control").innerHTML=`<h2 style="margin-bottom:12px">لوحة التحكم</h2><div class="card"><h3>المسابقات والمراكز</h3><div class="seg" id="cs" style="flex-wrap:wrap">${nm.map(n=>`<a data-k="${n[0]}" data-o="${n[1]}">${n[2]}</a>`).join("")}</div>
 <button class="btn btn-g" id="cmk">إنشاء / تحديث</button> <button class="btn btn-gold" id="cwin">اعتماد الفائز الأول</button> <button class="btn btn-out" id="ccl">إغلاق المسابقة</button><p id="cinf" style="margin-top:10px"></p><div class="lb" id="cen"></div></div>
 <div class="card"><h3>طلبات الجوائز</h3><div class="lb" id="cpo"></div></div><div class="card"><h3>الداعمون</h3><div class="lb" id="cdo"></div></div>`;
 const pid=()=>perOf(ck[0],ck[1]);
 const sel=()=>{document.querySelectorAll("#cs a").forEach(a=>a.classList.toggle("on",a.dataset.k===ck[0]&&+a.dataset.o===ck[1]));ctlEntries()};
 document.querySelectorAll("#cs a").forEach(a=>a.onclick=()=>{ck=[a.dataset.k,+a.dataset.o];sel()});
 $("#cmk").onclick=async()=>{try{await mk(pid());toast("تم إنشاء المسابقة")}catch(e){DBERR(e)}};
 $("#ccl").onclick=async()=>{try{await CT(pid().id).set({isActive:false},{merge:true});toast("تم إغلاق المسابقة")}catch(e){DBERR(e)}};
 $("#cwin").onclick=async()=>{if(!ctlTop)return toast("لا متسابقين");const p=pid();if(!confirm("اعتماد "+ctlTop.userName+" فائزًا ("+ctlTop.points+" نقطة)؟"))return;
  try{await CT(p.id).set({title:"مسابقة آثر "+KIND[p.kind],type:p.kind,prizeAmount:PRIZE[p.kind],winnerId:ctlTop.userId,winnerName:ctlTop.userName,winnerPoints:ctlTop.points,isActive:false},{merge:true});toast("تم اعتماد الفائز، سيظهر له طلب استلام الجائزة")}catch(e){DBERR(e)}};
 function ctlEntries(){ctlE&&ctlE();const p=pid();CT(p.id).get().then(d=>{const c=d.exists?d.data():null;$("#cinf").innerHTML=c?`${c.isActive===false?"🔒 مغلقة":"🟢 مفتوحة"} · الجائزة ${c.prizeAmount||PRIZE[p.kind]} ج${c.winnerName?" · الفائز: <b>"+esc(c.winnerName)+"</b>":""}`:"لم تُنشأ بعد (تعمل افتراضيًا ومفتوحة)"}).catch(()=>{});
  ctlE=EN(p.id).orderBy("points","desc").onSnapshot(async s=>{const qs=await cqs(p.id),l=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.points-a.points||(a.ts||0)-(b.ts||0));ctlTop=l[0];
   $("#cen").innerHTML=l.length?l.map((e,i)=>{const has=(e.ans||[]).length>0,bad=has?(e.ans.length!==CN||e.ans.filter((a,j)=>a===qs[j].a).length!==e.score||(e.cpts??e.points)>e.score*130):(e.cpts||0)>0;
   return`<div class="lr"><span class="n">${i+1}</span><b style="flex:1">${esc(maskName(e.userName))}${bad?" ⚠️":""}<br><small>${has?e.score+"/"+CN:"جمعة فقط"} · مسابقة ${e.cpts??e.points} + جمعة ${e.fpts||0} · ${e.id.slice(0,6)}${bad?" · نتيجة مشكوك فيها":""}</small></b><input type="number" value="${e.points}" data-p="${e.id}" style="width:84px"><button class="btn btn-g" data-sv="${e.id}">حفظ</button><button class="btn btn-out" data-rm="${e.id}">حذف</button></div>`}).join(""):"<small>لا متسابقين في هذه الفترة</small>";
   document.querySelectorAll("[data-sv]").forEach(b=>b.onclick=()=>EN(p.id).doc(b.dataset.sv).update((v=>({points:v,cpts:v-(l.find(x=>x.id===b.dataset.sv).fpts||0)}))(+document.querySelector(`[data-p="${b.dataset.sv}"]`).value)).then(()=>toast("تم تعديل النقاط")).catch(DBERR));
   document.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>confirm("حذف هذا المتسابق؟")&&EN(p.id).doc(b.dataset.rm).delete().catch(DBERR))},DBERR)}
 sel();
 ctlU.push(PO().orderBy("createdAt","desc").onSnapshot(s=>{if(!ctlFirst)s.docChanges().forEach(c=>c.type==="added"&&notify("طلب جائزة جديد من "+c.doc.data().userName));ctlFirst=0;
  const st={pending:"قيد المراجعة",paid:"تم التحويل",rejected:"مرفوض"};
  $("#cpo").innerHTML=s.docs.length?s.docs.map(d=>{const r=d.data();return`<div class="lr" style="flex-wrap:wrap"><b style="flex:1">${esc(r.userName||"")} — ${+r.amount} ج<br><small dir="ltr">${esc(r.walletType)} · ${esc(r.walletNumber)}</small><br><small>${esc(r.contestId)}</small></b><span class="tag">${st[r.status]||""}</span>${r.status==="pending"?`<input data-m="${d.id}" value="تم تحويل الجائزة، بارك الله فيك" style="flex:1 1 100%"><button class="btn btn-g" data-pd="${d.id}">تم التحويل</button><button class="btn btn-out" data-rj="${d.id}">رفض</button>`:""}</div>`}).join(""):"<small>لا طلبات</small>";
  const up=(id,st)=>PO().doc(id).update({status:st,adminMessage:document.querySelector(`[data-m="${id}"]`).value.slice(0,200),paidAt:Date.now()}).catch(DBERR);
  document.querySelectorAll("[data-pd]").forEach(b=>b.onclick=()=>up(b.dataset.pd,"paid"));document.querySelectorAll("[data-rj]").forEach(b=>b.onclick=()=>up(b.dataset.rj,"rejected"))},DBERR));
 ctlU.push(db.collection("donations").orderBy("ts","desc").onSnapshot(s=>{$("#cdo").innerHTML=s.docs.length?s.docs.map(d=>{const r=d.data();return`<div class="lr"><b style="flex:1">${esc(r.donorName||"")} — ${+r.amount} ج<br><small dir="ltr">${esc(r.transactionRef||"")}</small></b>${r.status==="pending"?`<button class="btn btn-g" data-vf="${d.id}">تأكيد</button>`:`<span class="tag">مؤكَّد</span>`}<button class="btn btn-out" data-dd="${d.id}">حذف</button></div>`}).join(""):"<small>لا دعم مسجّل</small>";
  document.querySelectorAll("[data-vf]").forEach(b=>b.onclick=()=>db.collection("donations").doc(b.dataset.vf).update({status:"verified"}).catch(DBERR));
  document.querySelectorAll("[data-dd]").forEach(b=>b.onclick=()=>confirm("حذف؟")&&db.collection("donations").doc(b.dataset.dd).delete().catch(DBERR))},DBERR))}
user&&ctlRoute();
