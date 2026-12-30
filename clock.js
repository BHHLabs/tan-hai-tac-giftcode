"use strict";
const clockEl=document.getElementById("live-clock"),clockFormat=new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
function updateClock(){if(!clockEl)return;const now=new Date(),p=Object.fromEntries(clockFormat.formatToParts(now).map(x=>[x.type,x.value]));clockEl.textContent=p.hour+":"+p.minute+":"+p.second+" · "+p.day+"/"+p.month+"/"+p.year;clockEl.dateTime=now.toISOString()}
updateClock();setInterval(updateClock,1000);document.addEventListener("visibilitychange",updateClock);
