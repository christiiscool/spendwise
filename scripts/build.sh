set -eu
mkdir -p dist/server dist/.openai
cp .openai/hosting.json dist/.openai/
node -e 'console.log("const html="+JSON.stringify(require("fs").readFileSync("index.html","utf8"))+";")' >dist/server/index.js
node -e 'const fs=require("fs");const icons=Object.fromEntries([180,192,512].map(n=>["/icon-"+n+".png",fs.readFileSync("assets/icon-"+n+".png").toString("base64")]));console.log("const icons="+JSON.stringify(icons)+";const manifest="+fs.readFileSync("assets/manifest.webmanifest","utf8")+";")' >>dist/server/index.js
node -e 'console.log("const welcome="+JSON.stringify(require("fs").readFileSync("welcome.html","utf8"))+";")' >>dist/server/index.js
node -e 'console.log("const sheetScript="+JSON.stringify(require("fs").readFileSync("scripts/SpendwiseSync.gs","utf8"))+";")' >>dist/server/index.js
node -e 'console.log("const calendarScript="+JSON.stringify(require("fs").readFileSync("scripts/SpendwiseCalendar.gs","utf8"))+";")' >>dist/server/index.js
cat worker/index.js >>dist/server/index.js
node scripts/validate-artifact.mjs
tar -czf /tmp/spendwise.tar.gz .openai/hosting.json dist/server/index.js
