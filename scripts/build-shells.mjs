import fs from 'node:fs'

const read = name => fs.readFileSync(name, 'utf8')
const license = read('assets/meadow/LICENSE')
const workbench = read('index.html')
  .replace('<!-- YEAR_PLANNER_ART -->', () => '<script>' + read('assets/year-planner-art.js') + '</script>')
  .replace('/* YEAR_PLANNER_STYLE */', () => read('assets/year-planner.css'))
const fonts = workbench.match(/@font-face\s*\{[^}]+\}/g)?.join('\n') || ''
const fontLicense = read('DM-Sans-LICENSE.txt')
const meadow = read('assets/meadow/index.html')
  .replace('<!DOCTYPE html>', () => '<!DOCTYPE html>\n<!--\n' + license + '\n' + fontLicense + '\n-->')
  .replace('<!-- SPENDWISE_TYPOGRAPHY -->', () => '<style>' + fonts + '</style>')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => '<style>\n' + read('assets/meadow/' + file) + '\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => '<script>\n' + read('assets/meadow/' + file) + '\n</script>')

console.log('const html=' + JSON.stringify(workbench) + ';')
console.log('const meadowHtml=' + JSON.stringify(meadow) + ';')
