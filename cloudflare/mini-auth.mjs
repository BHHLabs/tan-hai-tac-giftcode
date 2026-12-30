// Firebase bearer authentication: the Worker never accepts or stores a password or email.
// References: firebase.google.com/docs/auth/admin/verify-id-tokens
const CERTS="https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const te=new TextEncoder();
const origin="https://giftcode.bhh.io.vn";
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
export class AccountError extends Error{constructor(message,status=400){super(message);this.status=status}}
const deny=()=>new AccountError("Phiên đăng nhập không hợp lệ hoặc đã hết hạn.",401);
function b64(s){if(typeof s!=="string"||!/^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1)throw deny();return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))}
function decode(s){try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(b64(s)))}catch{throw deny()}}
function config(env){const p=env.FIREBASE_PROJECT_ID,k=env.FIREBASE_API_KEY,a=env.FIREBASE_APP_ID;
 if(!/^[a-z][a-z0-9-]{4,29}$/.test(p||"")||!/^AIza[A-Za-z0-9_-]{25,50}$/.test(k||"")||!/^1:\d+:web:[0-9a-f]+$/.test(a||""))return null;
 return {projectId:p,apiKey:k,appId:a,authDomain:p+".firebaseapp.com"}}
// Only public certs fetched from the official fixed TLS endpoint. Extract certificate SPKI
// via bounded DER element parser, not user-chosen keys or endpoint.
export function certSPKI(pem){
 const bytes=Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g,"")),c=>c.charCodeAt(0));
 function tlv(off){let i=off+1,n=bytes[i++];if(n===undefined)throw deny();if(n&128){let count=n&127;if(count<1||count>4)throw deny();n=0;while(count--)n=n*256+bytes[i++]}if(!Number.isSafeInteger(n)||n<0||i+n>bytes.length)throw deny();return {tag:bytes[off],start:off,content:i,end:i+n}}
 const root=tlv(0),tbs=tlv(root.content);if(root.tag!==48||tbs.tag!==48)throw deny();let f=tlv(tbs.content);
 if(f.tag===160)f=tlv(f.end); // version optional
 for(let i=0;i<5;i++)f=tlv(f.end); // serial, signature, issuer, validity, subject
 if(f.tag!==48||f.end>tbs.end)throw deny();return bytes.slice(f.start,f.end)
}
let cache={expires:0,keys:{},fetched:0};
async function publicKeys(now){if(cache.expires>now)return cache.keys;
 const r=await fetch(CERTS,{redirect:"error"});if(!r.ok)throw new AccountError("Dịch vụ đăng nhập tạm thời không khả dụng.",503);
 const keys=await r.json();if(!keys||typeof keys!=="object"||Array.isArray(keys)||Object.keys(keys).length>20)throw deny();
 const ttl=Number((r.headers.get("Cache-Control")||"").match(/max-age=(\d+)/i)?.[1]||"60");
 cache={expires:now+Math.max(10,Math.min(86400,ttl))*1000,keys,fetched:now};return keys
}
export async function verifyFirebase(token,project,now=Date.now(),keyLoader=publicKeys){
 if(typeof token!=="string"||token.length>8192)throw deny();const parts=token.split(".");if(parts.length!==3)throw deny();
 const h=decode(parts[0]),c=decode(parts[1]),t=Math.floor(now/1000);
 if(!h||h.alg!=="RS256"||typeof h.kid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(h.kid)||h.jku||h.x5u||h.crit||h.jwk||!c||c.aud!==project||c.iss!=="https://securetoken.google.com/"+project||typeof c.sub!=="string"||!c.sub||c.sub.length>128||!Number.isSafeInteger(c.exp)||c.exp<=t||c.exp>t+3700||!Number.isSafeInteger(c.iat)||c.iat>t+30||c.iat<t-3700||!Number.isSafeInteger(c.auth_time)||c.auth_time>t+30||c.auth_time>c.iat+30||c.firebase?.tenant||!["google.com","password"].includes(c.firebase?.sign_in_provider))throw deny();
 const keys=await keyLoader(now);if(!Object.hasOwn(keys,h.kid)||typeof keys[h.kid]!=="string")throw deny();
 const key=await crypto.subtle.importKey("spki",certSPKI(keys[h.kid]),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,b64(parts[2]),te.encode(parts[0]+"."+parts[1])))throw deny();
 if(c.email_verified!==true)throw new AccountError("Hãy xác minh email trước khi sử dụng phòng chat.",403);
 return c.sub; // never return email/profile or token
}
const schema=["CREATE TABLE IF NOT EXISTS mini_accounts(actor TEXT PRIMARY KEY,nickname TEXT NOT NULL,created INTEGER NOT NULL)","CREATE TABLE IF NOT EXISTS mini_account_settings(id INTEGER PRIMARY KEY CHECK(id=1),required INTEGER NOT NULL DEFAULT 0 CHECK(required IN(0,1)))","INSERT OR IGNORE INTO mini_account_settings(id) VALUES(1)"];
async function ensure(db){await db.batch(schema.map(s=>db.prepare(s)))}
const RENAME_DELAY=86400000,RENAME_SCHEMA="CREATE TABLE IF NOT EXISTS mini_account_renames(actor TEXT PRIMARY KEY,changed INTEGER NOT NULL,request_id TEXT NOT NULL)";
const foldName=s=>String(s).normalize("NFKC").normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/gi,"d").toLowerCase();
async function tableExists(db,name){return !!(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind(name).first())}
async function ensureRenames(db){if(!await tableExists(db,"mini_account_renames"))await db.prepare(RENAME_SCHEMA).run()}
async function renameAt(db,actor){const r=await db.prepare("SELECT changed FROM mini_account_renames WHERE actor=?").bind(actor).first();return r?Number(r.changed)+RENAME_DELAY:0}
async function checkedNickname(value,validateNickname,adminName,db){const nickname=validateNickname(value);if(foldName(nickname)===foldName(await adminName(db)))throw new AccountError("Biệt danh này thuộc quản trị.");return nickname}
function namesUpdate(db,actor,nickname,now,guard=null){const where=guard?" AND EXISTS(SELECT 1 FROM mini_account_renames WHERE actor=? AND request_id=?)":"";return db.prepare("INSERT INTO mini_names(actor,nickname,last_at) SELECT actor,?,? FROM mini_accounts WHERE actor=?"+where+" ON CONFLICT(actor) DO UPDATE SET nickname=excluded.nickname,last_at=excluded.last_at").bind(nickname,now,actor,...(guard?[actor,guard]:[]))}

export async function accountState(env){const cfg=config(env),db=env.STATS_DB;if(!db)return {available:false,required:false};
 let row;try{row=await db.prepare("SELECT required FROM mini_account_settings WHERE id=1").first()}catch(e){const exists=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='mini_account_settings'").first();if(exists)throw e;if(!cfg)return {available:false,required:false};await ensure(db);row=await db.prepare("SELECT required FROM mini_account_settings WHERE id=1").first()}
 if(!row&&cfg){await ensure(db);row=await db.prepare("SELECT required FROM mini_account_settings WHERE id=1").first()}
 return {available:!!cfg,required:row?.required===1,...(cfg?{config:cfg}:{})}}
async function actorFor(req,env,cfg){const a=req.headers.get("Authorization")||"";if(!a.startsWith("Bearer "))throw deny();
 const uid=await verifyFirebase(a.slice(7),cfg.projectId);if(typeof env.ADMIN_PASSWORD!=="string"||env.ADMIN_PASSWORD.length<20)throw new AccountError("Dịch vụ tài khoản chưa sẵn sàng.",503);
 const key=await crypto.subtle.importKey("raw",te.encode(env.ADMIN_PASSWORD),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return hex(await crypto.subtle.sign("HMAC",key,te.encode("firebase-account:"+cfg.projectId+":"+uid)))
}
export async function verifiedAccountActor(req,env){const cfg=config(env);if(!cfg)throw new AccountError("Đăng nhập chưa sẵn sàng.",503);return actorFor(req,env,cfg)}
export async function accountIdentity(req,env,settings){if(!settings.available){if(settings.required)throw deny();return null}
 if(!req.headers.has("Authorization")){if(settings.required)throw deny();return null}
 const actor=await actorFor(req,env,settings.config);
 const row=await env.STATS_DB.prepare("SELECT nickname FROM mini_accounts WHERE actor=?").bind(actor).first();
 if(!row)throw new AccountError("Hãy đặt biệt danh trước khi gửi tin.",409);return {actor,nickname:row.nickname}
}
function reply(req,data,status=200){const h={"Content-Type":"application/json;charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin"};if(req.headers.get("Origin")===origin)h["Access-Control-Allow-Origin"]=origin;
 if(req.method==="OPTIONS"){h["Access-Control-Allow-Methods"]="GET, POST, OPTIONS";h["Access-Control-Allow-Headers"]="Content-Type, Authorization";return new Response(null,{status:204,headers:h})}
 return new Response(JSON.stringify(data),{status,headers:h})}
export async function accountPublic(req,env,validateNickname,adminName,parseBody){try{
 if(req.headers.get("Origin")!==origin)throw new AccountError("Nguồn yêu cầu không hợp lệ.",403);
 if(req.method==="OPTIONS")return reply(req,{},204);
 const s=await accountState(env);if(!s.available)return reply(req,{available:false,required:s.required});
 if(req.method==="GET"&&!req.headers.has("Authorization"))return reply(req,s);
 const actor=await actorFor(req,env,s.config),db=env.STATS_DB;let row=await db.prepare("SELECT nickname FROM mini_accounts WHERE actor=?").bind(actor).first();await ensureRenames(db);
 if(req.method==="POST"){
  const j=await parseBody(req,["nickname"],1024),nickname=await checkedNickname(j.nickname,validateNickname,adminName,db),now=Date.now();
  if(!row){await db.prepare("INSERT OR IGNORE INTO mini_accounts(actor,nickname,created) VALUES(?,?,?)").bind(actor,nickname,now).run();row=await db.prepare("SELECT nickname FROM mini_accounts WHERE actor=?").bind(actor).first();if(row?.nickname!==nickname)return reply(req,{error:"Tài khoản đã có biệt danh. Hãy làm mới trước khi đổi.",nickname:row?.nickname||null,nextNicknameChangeAt:await renameAt(db,actor)},409)}
  else if(row.nickname!==nickname){
   const old=row.nickname,changeId=crypto.randomUUID(),cutoff=now-RENAME_DELAY;
   const gate=db.prepare("INSERT INTO mini_account_renames(actor,changed,request_id) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM mini_accounts WHERE actor=? AND nickname=?) ON CONFLICT(actor) DO UPDATE SET changed=excluded.changed,request_id=excluded.request_id WHERE mini_account_renames.changed<=?").bind(actor,now,changeId,actor,old,cutoff);
   const change=db.prepare("UPDATE mini_accounts SET nickname=? WHERE actor=? AND nickname=? AND EXISTS(SELECT 1 FROM mini_account_renames WHERE actor=? AND request_id=?)").bind(nickname,actor,old,actor,changeId);
   const updateNames=await tableExists(db,"mini_names");const result=await db.batch([gate,change,...(updateNames?[namesUpdate(db,actor,nickname,now,changeId)]:[])]);
   row=await db.prepare("SELECT nickname FROM mini_accounts WHERE actor=?").bind(actor).first();
   if(!result[0].meta?.changes||!result[1].meta?.changes){const next=await renameAt(db,actor);return reply(req,{error:next>now?"Chỉ đổi biệt danh một lần mỗi 24 giờ.":"Biệt danh đã thay đổi; làm mới trước khi thử lại.",nickname:row?.nickname||null,nextNicknameChangeAt:next},next>now?429:409)}
  }
 }else if(req.method!=="GET")throw new AccountError("Không tìm thấy.",404);
 return reply(req,{available:true,required:s.required,nickname:row?.nickname||null,nextNicknameChangeAt:row?await renameAt(db,actor):0})
 }catch(e){return reply(req,{error:e instanceof AccountError?e.message:typeof e.status==="number"&&e.status<500?e.message:"Dịch vụ đăng nhập chưa sẵn sàng."},e instanceof AccountError?e.status:typeof e.status==="number"&&e.status<500?e.status:503)}}
export async function accountAdmin(req,env,parseBody){try{
 const s=await accountState(env);if(req.method==="GET")return reply(req,{available:s.available,required:s.required});
 if(req.method!=="POST"||req.headers.get("Origin")!==new URL(req.url).origin||req.headers.get("X-BHH-Admin")!=="1")throw new AccountError("Yêu cầu không hợp lệ.",403);
 const j=await parseBody(req,["required"],512);if(typeof j.required!=="boolean")throw new AccountError("Cấu hình không hợp lệ.");
 if(!s.available&&j.required)throw new AccountError("Chưa cấu hình Firebase.",503);if(!s.available&&!s.required)return reply(req,{available:false,required:false});
 if(j.required&&!(await env.STATS_DB.prepare("SELECT actor FROM mini_accounts LIMIT 1").first()))throw new AccountError("Cần thử đăng nhập và đặt biệt danh trước khi bật bắt buộc.",409);
 await env.STATS_DB.prepare("UPDATE mini_account_settings SET required=? WHERE id=1").bind(+j.required).run();
 return reply(req,{available:s.available,required:j.required})
 }catch(e){return reply(req,{error:e instanceof AccountError?e.message:"Không cập nhật được cấu hình."},e instanceof AccountError?e.status:503)}}

export async function accountUsersAdmin(req,env,validateNickname,adminName,parseBody){try{
 const url=new URL(req.url),db=env.STATS_DB;if(!db)throw new AccountError("D1 chưa kết nối.",503);
 if(req.method==="POST"&&(req.headers.get("Origin")!==url.origin||req.headers.get("X-BHH-Admin")!=="1"))throw new AccountError("Yêu cầu không hợp lệ.",403);
 await accountState(env);
 if(!await tableExists(db,"mini_accounts")){if(req.method==="GET")return reply(req,{accounts:[],page:1,hasNext:false,total:0,totalPages:1});throw new AccountError("Chưa có tài khoản.",404)}
 await ensureRenames(db);const hasNames=await tableExists(db,"mini_names"),hasMutes=await tableExists(db,"mini_mutes");
 if(req.method==="GET"){
  const q=(url.searchParams.get("q")||"").normalize("NFKC").trim(),page=Number(url.searchParams.get("page")||1),limit=Number(url.searchParams.get("limit")||20);
  if([...q].length>48||!Number.isSafeInteger(page)||page<1||page>1000000||![20,50].includes(limit))throw new AccountError("Từ khóa hoặc trang không hợp lệ.");
  const isId=/^[0-9a-f]{1,16}$/i.test(q),where=q?" WHERE instr(lower(a.nickname),lower(?))>0 OR substr(a.actor,1,?)=?":"",args=q?[q,isId?q.length:0,isId?q.toLowerCase():"!"]:[],now=Date.now();
  const select="SELECT substr(a.actor,1,16) AS id,a.nickname,a.created,"+(hasNames?"n.last_at":"NULL")+" AS lastSeen,"+(hasMutes?"CASE WHEN m.until_at>? THEN m.until_at ELSE NULL END":"NULL")+" AS muteUntil,COALESCE(r.changed+86400000,0) AS nextNicknameChangeAt FROM mini_accounts a "+(hasNames?"LEFT JOIN mini_names n ON n.actor=a.actor ":"")+(hasMutes?"LEFT JOIN mini_mutes m ON m.actor=a.actor ":"")+"LEFT JOIN mini_account_renames r ON r.actor=a.actor"+where+" ORDER BY a.created DESC,a.actor LIMIT ? OFFSET ?";
  const total=Number((await db.prepare("SELECT COUNT(*) AS total FROM mini_accounts a"+where).bind(...args).first())?.total||0),totalPages=Math.max(1,Math.ceil(total/limit)),actualPage=Math.min(page,totalPages);const rows=(await db.prepare(select).bind(...(hasMutes?[now]:[]),...args,limit+1,(actualPage-1)*limit).all()).results||[];
  return reply(req,{accounts:rows.slice(0,limit),page:actualPage,hasNext:actualPage<totalPages,total,totalPages})
 }
 if(req.method!=="POST")throw new AccountError("Không tìm thấy.",404);
 const j=await parseBody(req,["op","id","value"],1024);if(typeof j.id!=="string"||!/^[0-9a-f]{16}$/.test(j.id)||!["rename","unmute","reset-cooldown"].includes(j.op))throw new AccountError("Thao tác hoặc mã tài khoản không hợp lệ.");
 const found=(await db.prepare("SELECT actor,nickname FROM mini_accounts WHERE actor LIKE ? LIMIT 2").bind(j.id+"%").all()).results||[];if(found.length!==1)throw new AccountError("Không tìm thấy tài khoản duy nhất.",404);
 const actor=found[0].actor,now=Date.now();
 if(j.op==="rename"){const nickname=await checkedNickname(j.value,validateNickname,adminName,db);await db.batch([db.prepare("UPDATE mini_accounts SET nickname=? WHERE actor=?").bind(nickname,actor),...(hasNames?[namesUpdate(db,actor,nickname,now)]:[])]);return reply(req,{ok:true})}
 if(j.value!==null)throw new AccountError("Yêu cầu không hợp lệ.");
 if(j.op==="unmute"){if(hasMutes)await db.prepare("DELETE FROM mini_mutes WHERE actor=?").bind(actor).run();return reply(req,{ok:true})}
 await db.prepare("DELETE FROM mini_account_renames WHERE actor=?").bind(actor).run();return reply(req,{ok:true})
 }catch(e){return reply(req,{error:e instanceof AccountError?e.message:typeof e.status==="number"&&e.status<500?e.message:"Không xử lý được tài khoản."},e instanceof AccountError?e.status:typeof e.status==="number"&&e.status<500?e.status:503)}}
