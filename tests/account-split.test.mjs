import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {randomUUID} from "node:crypto";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
function dom(){
 const document={hidden:false,currentScript:{src:"https://giftcode.bhh.io.vn/support.js?v=13"},activeElement:null};
 function eventTarget(o){const events=new Map();o.addEventListener=(k,f)=>{if(!events.has(k))events.set(k,[]);events.get(k).push(f)};o.dispatchEvent=e=>{e.target??=o;return Promise.all((events.get(e.type)||[]).map(fn=>fn(e)))};return o}
 const ev=type=>({type,preventDefault(){},stopPropagation(){}});
 const element=tag=>{const o=eventTarget({tag,children:[],attrs:{},dataset:{},style:{},value:"",hidden:false,disabled:false,open:false,scrollHeight:0,clientHeight:0,scrollTop:0,parent:null});
 Object.defineProperty(o,"isConnected",{get(){return o===document.body||!!o.parent?.isConnected}});
 Object.defineProperty(o,"textContent",{get(){return o._text||o.children.map(c=>c.textContent).join("")},set(v){o._text=String(v);o.children=[]}});
 o.append=(...els)=>{for(const x of els){if(x.parent)x.parent.children=x.parent.children.filter(y=>y!==x);o._text="";x.parent=o;o.children.push(x)}};
 o.replaceChildren=(...els)=>{for(const x of o.children)x.parent=null;o._text="";o.children=[];o.append(...els)};
 o.setAttribute=(k,v)=>{o.attrs[k]=String(v);if(k==="open")o.open=true};o.removeAttribute=k=>{delete o.attrs[k];if(k==="open")o.open=false};
 o.focus=()=>{document.activeElement=o};o.showModal=()=>{o.open=true};o.close=()=>{o.open=false;o.dispatchEvent(ev("close"))};
 o.reportValidity=()=>!o.required||!!o.value;
 o.click=async()=>{if(!o.disabled){await o.onclick?.(ev("click"));await o.dispatchEvent(ev("click"))}};
 o.submit=()=>o.dispatchEvent(ev("submit"));
 return o};
 document.body=element("body");const header=element("div");header.className="header-tools";document.body.append(header);document.querySelector=s=>s===".header-tools"?header:null;document.createElement=element;document.createElementNS=(_,tag)=>element(tag);eventTarget(document);document.activeElement=header;
 const win=eventTarget({}),store={getItem(){return null},setItem(){},removeItem(){}},find=(parent,f)=>{if(f(parent))return parent;for(const x of parent.children){const y=find(x,f);if(y)return y}return null},all=(parent,f)=>[...(f(parent)?[parent]:[]),...parent.children.flatMap(x=>all(x,f))];
 const context={window:win,document,localStorage:store,sessionStorage:store,location:{origin:"https://giftcode.bhh.io.vn"},crypto:{randomUUID},URL,AbortController,AbortSignal,Event:class{constructor(type){this.type=type}},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts?.detail}},setTimeout(){return 1},clearTimeout(){},confirm:()=>true};
 return {context,document,win,find,all,element,header,ev}
}
const flush=()=>new Promise(r=>setImmediate(r));
test("Account UI mounts in a distinct dialog outside public chat, lazy-loads once and returns from chat CTA without showing credential form in chat",async()=>{
 const d=dom(),{context,document,win,find,header,element,ev}=d;let loads=0,mounts=0,clear=0,change,chatReads=0;
 context.fetch=async url=>{if(url.endsWith("/api/mini-account")){loads++;return {ok:true,json:async()=>({available:true,config:{fixture:true}})}}if(url.endsWith("/api/mini-chat")){chatReads++;return {ok:true,json:async()=>({accountAvailable:true,enabled:true,feedbackEnabled:true,limit:20,messages:[]})}}throw Error(url)};
 context.fixture={mountAccount:async({host,onChange})=>{mounts++;change=onChange;const form=element("form"),password=element("input");password.type="password";form.append(password);host.append(form);onChange({signedIn:false,verified:false,nickname:null,loading:false});return {clearCredentials(){clear++},header:async()=>({})}}};
 let src=read("support.js").replace('await import(new URL("mini-account-ui.mjs?v=8",root).href)',"fixture");
 vm.runInNewContext(src,context);
 const account=find(document.body,x=>x.className?.includes("bhh-account-dialog")),support=find(document.body,x=>x.className==="bhh-support-dialog"),launcher=find(header,x=>x.className==="bhh-account-launcher");assert.ok(account&&support&&launcher);assert.equal(account.parent,document.body);assert.equal(support.parent,document.body);
 await launcher.click();await flush();assert.equal(loads,1);assert.equal(mounts,1);assert.equal(chatReads,0);assert.equal(account.open,true);assert.equal(support.open,false);assert.ok(find(account,x=>x.type==="password"));assert.equal(find(support,x=>x.type==="password"),null);
 await find(account,x=>x.attrs["aria-label"]==="Đóng tài khoản").click();assert.equal(account.open,false);assert.equal(clear,1);
 win.BHHSupportOpen("chat");await flush();assert.equal(support.open,true);assert.equal(chatReads,1);assert.equal(loads,1);assert.equal(find(support,x=>x.type==="password"),null);
 const cta=find(support,x=>x.className==="btn support-account-cta");assert.equal(cta.hidden,false);await cta.click();assert.equal(support.open,false);assert.equal(account.open,true);assert.equal(loads,1);
 change({signedIn:true,verified:true,nickname:"Fixture",loading:false});assert.equal(launcher.dataset.signedIn,"true");assert.equal(cta.hidden,true);
 await find(account,x=>x.attrs["aria-label"]==="Đóng tài khoản").click();await flush();assert.equal(account.open,false);assert.equal(support.open,true);assert.equal(mounts,1);
 assert.equal(find(support,x=>x.type==="password"),null);assert.equal(find(support,x=>x.textContent==="Đang đăng nhập: Fixture")!==null,true);
 win.BHHAccountRating.open();await flush();assert.equal(account.open,true);assert.equal(support.open,false);win.dispatchEvent(ev("bhh:route-leave"));assert.equal(account.open,false);assert.equal(support.open,false);
 for(const page of ["index.html",...["cam-nang","chien-ham","doi-hinh","huong-dan","meta","tai-game","ung-ho","vat-pham"].map(x=>x+"/index.html")]){const h=read(page);assert.match(h,/support\.js\?v=13/);assert.match(h,/support\.css\?v=6/)}
});
test("Two separate forms use different autocomplete controls, enforce matching password and preserve Firebase-only credential flow",async()=>{
 const {context,document,find,all,element}=dom(),host=element("div");document.body.append(host);
 let observer,creates=[],signins=[],verification=0,requests=[],reset=0;
 const auth={currentUser:null},user={uid:"fake-user",emailVerified:false,getIdToken:async()=>"fixture-token"};
 context.modules=[{initializeApp:()=>({})},{
  initializeAuth:()=>auth,browserLocalPersistence:{},browserSessionPersistence:{},browserPopupRedirectResolver:{},onAuthStateChanged:(_,fn)=>{observer=fn},
  signInWithEmailAndPassword:async(_,email,pwd)=>{signins.push([email,pwd]);throw Object.assign(Error("fixture"),{code:"auth/invalid-credential"})},
  createUserWithEmailAndPassword:async(_,email,pwd)=>{creates.push([email,pwd]);auth.currentUser=user;return {user}},
  sendEmailVerification:async()=>{verification++},sendPasswordResetEmail:async()=>{reset++},signOut:async()=>{auth.currentUser=null},
  reload:async()=>{user.emailVerified=true}
 }];
 context.fetch=async(url,opts)=>{requests.push({url,opts});return {ok:true,json:async()=>({available:true,nickname:"Fixture",nextNicknameChangeAt:0})}};
 const src=read("mini-account-ui.mjs").replace("export async function mountAccount","async function mountAccount").replace(/const \[\{initializeApp\},f\]=await Promise\.all\(\[[\s\S]*?\]\);/,"const [{initializeApp},f]=modules;");
 const mount=vm.runInNewContext(src+"\nmountAccount",context),ui=await mount({host,api:"https://worker.invalid",config:{},onChange:()=>{}});await observer(null);
 const login=find(host,x=>x.id==="bhh-login-form"),register=find(host,x=>x.id==="bhh-register-form");assert.ok(login&&register);assert.equal(login.hidden,false);assert.equal(register.hidden,true);
 const le=find(login,x=>x.type==="email"),lp=find(login,x=>x.type==="password"),re=find(register,x=>x.type==="email"),passwords=all(register,x=>x.type==="password");
 assert.notEqual(le,re);assert.equal(lp.autocomplete,"current-password");assert.equal(passwords.length,2);assert.ok(passwords.every(x=>x.autocomplete==="new-password"));
 le.value="fixture@example.invalid";lp.value="login-password";await login.submit();assert.equal(signins.length,1);assert.equal(lp.value,"");assert.equal(creates.length,0);assert.equal(requests.length,0);
 await find(host,x=>x.tag==="button"&&x.textContent==="Đăng ký").click();assert.equal(login.hidden,true);assert.equal(register.hidden,false);
 re.value="new@example.invalid";passwords[0].value="password-1234";passwords[1].value="wrong-password";await register.submit();assert.equal(creates.length,0);
 passwords[1].value=passwords[0].value;await register.submit();assert.deepEqual(creates,[["new@example.invalid","password-1234"]]);assert.equal(verification,1);assert.equal(requests.length,0);assert.equal(register.hidden,true);assert.ok(passwords.every(x=>x.value===""));
 const verify=find(host,x=>x.textContent==="Tôi đã xác minh email");await verify.click();assert.equal(requests.length,1);assert.equal(requests[0].opts.headers.Authorization,"Bearer fixture-token");assert.equal(requests[0].opts.body,undefined);assert.equal(ui.state.verified,true);
 await find(host,x=>x.textContent==="Đăng xuất").click();assert.equal(login.hidden,false);assert.equal(register.hidden,true);assert.equal(le.value,"");assert.equal(re.value,"");
 le.value="fixture@example.invalid";lp.value="secret-do-not-keep";ui.clearCredentials();assert.equal(lp.value,"");
 await find(login,x=>x.textContent==="Quên mật khẩu").click();assert.equal(reset,0); // existing 60s mail cooldown remains across signup/reset
});
