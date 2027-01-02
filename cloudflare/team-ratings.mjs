// Public, anonymous community votes; separate from the application rating and the source tier.
const ORIGINS=new Set(["https://giftcode.bhh.io.vn","https://bhhlabs.github.io"]);
const CAP=500, COOLDOWN=10000, ID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i, TEAM=/^(source|bhh):[a-z0-9-]{1,80}$/;
const schema=[
 "CREATE TABLE IF NOT EXISTS team_ratings(team TEXT NOT NULL,voter TEXT NOT NULL,stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),day TEXT NOT NULL,updated_ms INTEGER NOT NULL,PRIMARY KEY(team,voter))",
 "CREATE TABLE IF NOT EXISTS team_rating_daily(day TEXT PRIMARY KEY,events INTEGER NOT NULL DEFAULT 0)",
 "CREATE TRIGGER IF NOT EXISTS team_rating_added AFTER INSERT ON team_ratings BEGIN INSERT INTO team_rating_daily(day,events) VALUES(NEW.day,1) ON CONFLICT(day) DO UPDATE SET events=events+1; END",
 "CREATE TRIGGER IF NOT EXISTS team_rating_changed AFTER UPDATE OF stars ON team_ratings WHEN NEW.stars<>OLD.stars BEGIN INSERT INTO team_rating_daily(day,events) VALUES(NEW.day,1) ON CONFLICT(day) DO UPDATE SET events=events+1; END"
];
const initialized=new WeakMap();
async function init(db){if(!initialized.has(db)){const p=(async()=>{for(const s of schema)await db.prepare(s).run()})();initialized.set(db,p);p.catch(()=>initialized.delete(db))}await initialized.get(db)}
function response(req,data,status=200){const origin=req.headers.get("Origin"),headers={"Content-Type":"application/json;charset=utf-8","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff","X-BHH-Team-Ratings":"v1"};if(ORIGINS.has(origin))headers["Access-Control-Allow-Origin"]=origin;return new Response(JSON.stringify(data),{status,headers})}
async function hash(id){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("team-rating:"+id.toLowerCase()));return Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,"0")).join("")}
function dayNow(){const p=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day}
async function summary(db,voter="",team=null){const result=await db.prepare("SELECT team,COUNT(*) AS count,AVG(stars) AS average,MAX(CASE WHEN voter=? THEN stars ELSE NULL END) AS mine FROM team_ratings"+(team?" WHERE team=?":"")+" GROUP BY team").bind(voter,...(team?[team]:[])).all();return Object.fromEntries((result.results||[]).map(r=>[r.team,{count:Number(r.count),average:Math.round(Number(r.average)*10)/10,mine:r.mine==null?null:Number(r.mine)}]))}
async function knownTeam(team){const [source,id]=team.split(":");const r=await fetch("https://giftcode.bhh.io.vn/"+(source==="source"?"team-members.json":"team-suggestions.json"),{cache:"no-store"});if(!r.ok)throw Error("catalog");const data=await r.json();if(!Array.isArray(data.teams))throw Error("catalog");return data.teams.some(t=>t.id===id)}
export async function teamRatings(req,env,limited){
 const origin=req.headers.get("Origin");if(origin&&!ORIGINS.has(origin))return response(req,{error:"Nguồn truy cập không hợp lệ."},403);
 if(req.method==="OPTIONS"){if(!ORIGINS.has(origin))return response(req,{error:"Nguồn không hợp lệ."},403);return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"600","Vary":"Origin"}})}
 if(!env.STATS_DB)return response(req,{error:"Đánh giá đội hình chưa sẵn sàng."},503);
 try{
 const db=env.STATS_DB;
 if(req.method==="GET"){await init(db);return response(req,{ratings:await summary(db)})}
 if(req.method!=="POST")return response(req,{error:"Phương thức không hợp lệ."},405);
 if(!ORIGINS.has(origin)||!/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")||""))return response(req,{error:"Yêu cầu không hợp lệ."},403);
 let b;try{b=JSON.parse(new TextDecoder().decode(await limited(req,1024)))}catch{return response(req,{error:"Dữ liệu không hợp lệ."},400)}
 if(!b||Array.isArray(b)||typeof b!=="object"||typeof b.id!=="string"||!ID.test(b.id))return response(req,{error:"Mã trình duyệt không hợp lệ."},400);
 if(b.action==="list"&&Object.keys(b).sort().join()==="action,id"){await init(db);return response(req,{ratings:await summary(db,await hash(b.id))})}
 if(b.action!=="rate"||Object.keys(b).sort().join()!=="action,id,stars,team"||typeof b.team!=="string"||!TEAM.test(b.team)||!Number.isInteger(b.stars)||b.stars<1||b.stars>5)return response(req,{error:"Chọn đội hình và số sao từ 1–5."},400);
 if(!await knownTeam(b.team))return response(req,{error:"Đội hình không còn trong danh sách."},404);
 await init(db);const voter=await hash(b.id),day=dayNow(),now=Date.now();
 await db.prepare("INSERT INTO team_ratings(team,voter,stars,day,updated_ms) SELECT ?,?,?,?,? WHERE COALESCE((SELECT events FROM team_rating_daily WHERE day=?),0) < ? ON CONFLICT(team,voter) DO UPDATE SET stars=excluded.stars,day=excluded.day,updated_ms=excluded.updated_ms WHERE team_ratings.stars<>excluded.stars AND team_ratings.updated_ms<=?").bind(b.team,voter,b.stars,day,now,day,CAP,now-COOLDOWN).run();
 const ratings=await summary(db,voter,b.team);
 if(ratings[b.team]?.mine!==b.stars)return response(req,{error:"Vui lòng chờ 10 giây hoặc thử lại sau.",ratings},429);
 return response(req,{ratings})
 }catch{return response(req,{error:"Tạm thời không đọc hoặc lưu được đánh giá đội hình."},503)}
}
