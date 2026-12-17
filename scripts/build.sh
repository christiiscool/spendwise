set -eu
mkdir -p dist/server dist/.openai
cp .openai/hosting.json dist/.openai/
node -e 'console.log("const html="+JSON.stringify(require("fs").readFileSync("index.html","utf8"))+";")' >dist/server/index.js
cat worker/index.js >>dist/server/index.js
node scripts/validate-artifact.mjs
tar -czf /tmp/spendwise.tar.gz -C dist .openai/hosting.json server/index.js
