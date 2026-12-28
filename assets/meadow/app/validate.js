/* Checks a planner object and returns a list of plain-language problems ([] = all good).
   Used by the app, and by tools/check.js if Node is installed. */
(function (root) {
  var COLORS = ['blue', 'pink', 'lilac', 'sage', 'sand', 'peach'];
  var THEMES = ['meadow', 'blush', 'summit'];
  function check(p) {
    var out = [];
    function bad(m) { out.push(m); }
    if (!p || typeof p !== 'object') return ['window.PLANNER is not set. The file must start with: window.PLANNER = {'];
    var now = new Date(), Y = +p.year > 1900 ? +p.year : (now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear());
    if (!p.name) bad('"name" is missing.');
    if (p.year && !(+p.year > 1900 && +p.year < 3000)) bad('"year" should be a four-digit number, like ' + Y + '.');
    if (p.theme && THEMES.indexOf(p.theme) < 0) bad('"theme" should be one of: ' + THEMES.join(', ') + '.');
    ['areas', 'goals', 'habits', 'vision', 'journal_prompts', 'sunday_review', 'dates'].forEach(function (k) {
      if (p[k] != null && !Array.isArray(p[k])) bad('"' + k + '" should be a list in [square brackets].');
    });
    (p.goals || []).forEach(function (g, i) {
      var n = 'Goal ' + (i + 1);
      if (!g || !g.title) bad(n + ' has no "title".');
      if (g && g.quarters) ['Q1', 'Q2', 'Q3', 'Q4'].forEach(function (q) {
        if (g.quarters[q] != null && !Array.isArray(g.quarters[q])) bad(n + ': quarters.' + q + ' should be a list of milestones.');
      });
      if (g && g.color && COLORS.indexOf(g.color) < 0) bad(n + ': color should be one of ' + COLORS.join(', ') + '.');
    });
    (p.habits || []).forEach(function (h, i) {
      var n = 'Habit ' + (i + 1);
      if (!h || !(h.name || typeof h === 'string')) bad(n + ' has no "name".');
      if (h && h.target && h.target.per && ['day', 'week'].indexOf(h.target.per) < 0) bad(n + ': target.per should be "day" or "week".');
      if (h && h.color && COLORS.indexOf(h.color) < 0) bad(n + ': color should be one of ' + COLORS.join(', ') + '.');
    });
    (p.dates || []).forEach(function (d, i) {
      if (!d || !/^(\d{4}-)?\d{2}-\d{2}$/.test(d.date || '')) bad('Date ' + (i + 1) + ': "date" should look like "03-14" (every year) or "' + Y + '-03-14" (once).');
    });
    var tr = p.modules && p.modules.travel;
    if (tr && tr.trips) tr.trips.forEach(function (t, i) {
      if (!t.place) bad('Trip ' + (i + 1) + ' has no "place".');
      ['start', 'end'].forEach(function (k) { if (t[k] && !/^(\d{4}-)?\d{2}-\d{2}$/.test(t[k])) bad('Trip ' + (i + 1) + ': "' + k + '" should look like "06-12" or "' + Y + '-06-12".'); });
    });
    return out;
  }
  root.PlannerCheck = check;
  if (typeof module !== 'undefined') module.exports = check;
})(typeof window !== 'undefined' ? window : globalThis);
