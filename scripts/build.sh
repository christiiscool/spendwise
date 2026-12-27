set -eu
mkdir -p dist/server dist/.openai
cp .openai/hosting.json dist/.openai/
node -e 'const fs=require("fs"),read=name=>fs.readFileSync(name,"utf8");const html=read("index.html").replace("<!-- YEAR_PLANNER_ART -->","<script>"+read("assets/year-planner-art.js")+"</script>").replace("/* YEAR_PLANNER_STYLE */",()=>read("assets/year-planner.css"));console.log("const html="+JSON.stringify(html)+";")' >dist/server/index.js
node -e 'const fs=require("fs");const icons=Object.fromEntries([180,192,512].map(n=>["/icon-"+n+".png",fs.readFileSync("assets/icon-"+n+".png").toString("base64")]));console.log("const icons="+JSON.stringify(icons)+";const manifest="+fs.readFileSync("assets/manifest.webmanifest","utf8")+";")' >>dist/server/index.js
node -e 'console.log("const welcome="+JSON.stringify(require("fs").readFileSync("welcome.html","utf8"))+";")' >>dist/server/index.js
node -e 'console.log("const sheetScript="+JSON.stringify(require("fs").readFileSync("scripts/SpendwiseSync.gs","utf8"))+";")' >>dist/server/index.js
node -e 'console.log("const calendarScript="+JSON.stringify(require("fs").readFileSync("scripts/SpendwiseCalendar.gs","utf8"))+";")' >>dist/server/index.js
node -e 'const fs=require("fs"),crypto=require("crypto"),source=fs.readFileSync("assets/offline.js","utf8"),revision=crypto.createHash("sha256").update(source).update(fs.readFileSync("index.html")).update(fs.readFileSync("assets/year-planner-art.js")).update(fs.readFileSync("assets/year-planner.css")).update(fs.readFileSync("assets/manifest.webmanifest")).digest("hex").slice(0,16);console.log("const offlineScript="+JSON.stringify(source.replace("__SPENDWISE_BUILD__",revision))+";")' >>dist/server/index.js
cat worker/index.js >>dist/server/index.js
node scripts/validate-artifact.mjs
tar -czf /tmp/spendwise.tar.gz .openai/hosting.json dist/server/index.js
