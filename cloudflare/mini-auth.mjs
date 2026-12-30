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
export async function accountState(env){const cfg=config(env),db=env.STATS_DB;if(!db)return {available:false,required:false};
 let row;try{row=await db.prepare("SELECT required FROM mini_account_settings WHERE id=1").first()}catch(e){const exists=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='mini_account_settings'").first();if(exists)throw e;if(!cfg)return {available:false,required:false};await ensure(db);row=await db.prepare("SELECT required FROM mini_account_settings WHERE id=1").first()}
 if(!row&&cfg){await ensure(db);row=await db.prepare("SELECT required FROM mini_account_settings WHERE id=1").first()}
 return {available:!!cfg,required:row?.required===1,...(cfg?{config:cfg}:{})}}
async function actorFor(req,env,cfg){const a=req.headers.get("Authorization")||"";if(!a.startsWith("Bearer "))throw deny();
 const uid=await verifyFirebase(a.slice(7),cfg.projectId);if(typeof env.ADMIN_PASSWORD!=="string"||env.ADMIN_PASSWORD.length<20)throw new AccountError("Dịch vụ tài khoản chưa sẵn sàng.",503);
 const key=await crypto.subtle.importKey("raw",te.encode(env.ADMIN_PASSWORD),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return hex(await crypto.subtle.sign("HMAC",key,te.encode("firebase-account:"+cfg.projectId+":"+uid)))
}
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
 const actor=await actorFor(req,env,s.config),db=env.STATS_DB;let row=await db.prepare("SELECT nickname FROM mini_accounts WHERE actor=?").bind(actor).first();
 if(req.method==="POST"){const j=await parseBody(req,["nickname"],1024),nickname=validateNickname(j.nickname);
 if(row&&row.nickname!==nickname)throw new AccountError("Biệt danh đã cố định, liên hệ quản trị nếu cần đổi.",409);
 if(nickname.normalize("NFKC").toLocaleLowerCase("vi")===String(await adminName(db)).normalize("NFKC").toLocaleLowerCase("vi"))throw new AccountError("Biệt danh không phù hợp.");
 await db.prepare("INSERT OR IGNORE INTO mini_accounts(actor,nickname,created) VALUES(?,?,?)").bind(actor,nickname,Date.now()).run();
 row=await db.prepare("SELECT nickname FROM mini_accounts WHERE actor=?").bind(actor).first();
 if(row.nickname!==nickname)throw new AccountError("Biệt danh đã cố định.",409)
 }else if(req.method!=="GET")throw new AccountError("Không tìm thấy.",404);
 return reply(req,{available:true,required:s.required,nickname:row?.nickname||null})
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
