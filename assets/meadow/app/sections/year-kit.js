/* Shared pieces for the three "time" sections: Year at a glance (year), Monthly reset (months) and Year in review (review-year).
   Seasonal art for every month in every theme, the shape-of-your-year drawing, and the year scan (moods, habits, markers).
   Exposed as App.TY. Storage keys owned here: ty_marks (day markers you add), ty_moments, ty_review; months (monthly pages). */
(function () {
  var A = App, esc = C.esc;
  var TY = A.TY = {};
  var n = 0;
  function uid(p) { n++; return (p || 'ty') + n + Math.floor(Math.random() * 1e4); }
  TY.uid = uid;
  TY.theme = function () { return (A.P && A.P.theme) || 'meadow'; };
  TY.st = function () { return C.store; };
  TY.SEASON = ['Deep winter', 'Late winter', 'First thaw', 'Spring rain', 'In bloom', 'Long light', 'High summer', 'Late summer', 'Harvest', 'Turning leaves', 'Fog and embers', 'Midwinter'];
  TY.FLOWER = ['snowdrop', 'tulip', 'daffodil', 'cherry blossom', 'lily of the valley', 'rose', 'lemon', 'sunflower', 'apple', 'maple leaf', 'acorn', 'holly'];
  TY.reduced = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // ---------------------------------------------------------------- meadow seasons
  var MW = [
    { s: ['#D9E4F1', '#F4F7FB'], h: ['#E8EEF4', '#DCE5EE', '#F7FAFC'], m: 'snow', sun: '#F7F3E3' },
    { s: ['#E2DEF1', '#F7F2F7'], h: ['#E7E4F1', '#D9D5EA', '#F5F3FA'], m: 'snowdrop', sun: '#FBEFD8' },
    { s: ['#D8E9F4', '#F5F8EC'], h: ['#D2E5C6', '#BCD9AF', '#DDEDD0'], m: 'daffodil', sun: '#FBE7A6' },
    { s: ['#D5E5F4', '#F8EEF2'], h: ['#C8E1BA', '#AFD3A0', '#D4E9C7'], m: 'blossom', sun: '#FBE3B0', rain: 1 },
    { s: ['#CCE2F4', '#F3F8EC'], h: ['#B9DBA8', '#A0CD8D', '#CAE6BA'], m: 'flowers', sun: '#FBDE8A' },
    { s: ['#C2DEF5', '#FFF3D8'], h: ['#ABD599', '#90C67E', '#C0E0AF'], m: 'poppies', sun: '#FAD46A' },
    { s: ['#BCDCF5', '#FFF0D5'], h: ['#BBD98F', '#9EC978', '#D5E7AA'], m: 'sea', sun: '#FAD06A' },
    { s: ['#F6D8B4', '#FCEDD7'], h: ['#DAD18B', '#C9C171', '#E8DEA2'], m: 'sunflower', sun: '#F7C56A' },
    { s: ['#E4E2EF', '#F7EEE0'], h: ['#D0CC97', '#BEB67B', '#DFD8AA'], m: 'apples', sun: '#F6CF86' },
    { s: ['#F1DAC6', '#F9EEE3'], h: ['#E4BB8C', '#D7A170', '#EECFA8'], m: 'leaves', sun: '#F3B983' },
    { s: ['#D8DCE3', '#EFEEEA'], h: ['#CAC3AF', '#B6AF99', '#DBD6C7'], m: 'fog', sun: '#EFE6D2' },
    { s: ['#2E3A5C', '#5E6D94'], h: ['#E3E8F1', '#D2DAE7', '#F4F7FB'], m: 'night', sun: '#F4EED8' }
  ];
  var HILL = ['M0 118C80 92 150 98 222 113S342 92 400 106V200H0Z', 'M0 146C70 128 140 138 200 142S330 124 400 138V200H0Z', 'M0 174C90 158 180 168 260 166S360 156 400 163V200H0Z'];
  function lolly(x, y, s, c, trunk) { return '<path d="M' + x + ' ' + y + 'v' + (-9 * s) + '" stroke="' + (trunk || '#8C7A5E') + '" stroke-width="' + (2 * s) + '"/><circle cx="' + x + '" cy="' + (y - 14 * s) + '" r="' + (8 * s) + '" fill="' + c + '"/>'; }
  function bare(x, y, s) { return '<path d="M' + x + ' ' + y + 'v' + (-22 * s) + 'M' + x + ' ' + (y - 12 * s) + 'l' + (-7 * s) + ' ' + (-8 * s) + 'M' + x + ' ' + (y - 15 * s) + 'l' + (6 * s) + ' ' + (-9 * s) + 'M' + x + ' ' + (y - 19 * s) + 'l' + (-4 * s) + ' ' + (-5 * s) + '" stroke="#8E8575" stroke-width="' + (1.6 * s) + '" fill="none" stroke-linecap="round"/>'; }
  function pine(x, y, s, c) { return '<path d="M' + x + ' ' + (y - 26 * s) + 'l' + (8 * s) + ' ' + (20 * s) + 'h' + (-16 * s) + 'z" fill="' + c + '"/><path d="M' + x + ' ' + (y - 6 * s) + 'v' + (6 * s) + '" stroke="#7A6A55" stroke-width="' + (2 * s) + '"/>'; }
  function bloom(x, y, r, c, mid) { x = +x; y = +y; var o = ''; for (var i = 0; i < 5; i++) { var a = i * 1.2566; o += '<circle cx="' + (x + Math.cos(a) * r).toFixed(1) + '" cy="' + (y + Math.sin(a) * r).toFixed(1) + '" r="' + (r * .85).toFixed(1) + '" fill="' + c + '"/>'; } return o + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * .6).toFixed(1) + '" fill="' + (mid || '#F6D36B') + '"/>'; }
  function stem(x, y, h, c, r, mid) { x = +x; y = +y; return '<path d="M' + x + ' ' + y + 'v' + (-h) + '" stroke="#7FA86E" stroke-width="1.4"/>' + bloom(x, y - h, r, c, mid); }
  function cloud(x, y, s, c) { return '<g fill="' + (c || '#FFFFFF') + '" opacity=".9"><ellipse cx="' + x + '" cy="' + y + '" rx="' + 22 * s + '" ry="' + 8 * s + '"/><circle cx="' + (x - 7 * s) + '" cy="' + (y - 6 * s) + '" r="' + 8 * s + '"/><circle cx="' + (x + 7 * s) + '" cy="' + (y - 8 * s) + '" r="' + 10 * s + '"/></g>'; }
  function rnd(seed) { var k = 0; return function () { k++; return C.hash(seed + ':' + k); }; }
  function meadow(m, id) {
    var S = MW[m], r = rnd('mw' + m), o = '', i;
    o += '<defs><linearGradient id="' + id + 'k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + S.s[0] + '"/><stop offset="1" stop-color="' + S.s[1] + '"/></linearGradient></defs>';
    o += '<rect width="400" height="200" fill="url(#' + id + 'k)"/>';
    if (S.m === 'night') { for (i = 0; i < 26; i++) o += '<circle class="tw" style="--d:' + (r() * 3).toFixed(2) + 's" cx="' + (r() * 400).toFixed(0) + '" cy="' + (r() * 95).toFixed(0) + '" r="' + (0.6 + r() * 1.1).toFixed(1) + '" fill="#FFF8E1"/>'; o += '<g class="ty-sun"><circle cx="320" cy="40" r="15" fill="' + S.sun + '"/><circle cx="327" cy="35" r="13" fill="' + S.s[0] + '"/></g>'; }
    else o += '<circle class="ty-sun" cx="' + (m === 7 ? 90 : 318) + '" cy="' + (m === 7 ? 70 : 46) + '" r="' + (m >= 5 && m <= 7 ? 22 : 17) + '" fill="' + S.sun + '"/>';
    if (S.m !== 'night' && S.m !== 'fog') o += cloud(120, 44, 1) + cloud(236, 30, .7);
    if (S.rain) o += cloud(250, 40, 1.1, '#EEF2F8') + '<g stroke="#A9BCD6" stroke-width="1.2" stroke-linecap="round">' + [236, 246, 256, 266].map(function (x, k) { return '<path class="ty-rain" style="--d:' + (k * .2) + 's" d="M' + x + ' 54l-3 9"/>'; }).join('') + '</g>';
    o += '<path d="' + HILL[0] + '" fill="' + S.h[0] + '"/>';
    if (S.m === 'sea') o += '<rect y="118" width="400" height="30" fill="#9CCBE6"/><path d="M40 128h30M140 136h40M260 126h26" stroke="#E9F5FB" stroke-width="1.6" stroke-linecap="round"/><g class="ty-boat"><path d="M300 126h22l-4 5h-15z" fill="#F4F0E6"/><path d="M311 125v-15l8 13z" fill="#F29EB2"/></g>';
    o += '<path d="' + HILL[1] + '" fill="' + S.h[1] + '"/>';
    // trees on the middle hill
    var tx = [34, 70, 150, 300, 352];
    tx.forEach(function (x, k) {
      var y = 146 - (k % 2) * 4;
      if (S.m === 'snow' || S.m === 'fog' || S.m === 'snowdrop') o += bare(x, y, 1);
      else if (S.m === 'night') o += pine(x, y, 1, '#5E7A7A') + '<path d="M' + x + ' ' + (y - 26) + 'l5 12h-10z" fill="#F4F7FB"/>';
      else if (S.m === 'blossom') o += lolly(x, y, 1.1, k % 2 ? '#F6C4D1' : '#F2B1C3');
      else if (S.m === 'leaves') o += lolly(x, y, 1.1, ['#E39A5E', '#D9784F', '#EDB868'][k % 3]);
      else if (S.m === 'apples') o += lolly(x, y, 1.1, '#93B979') + '<circle cx="' + (x - 3) + '" cy="' + (y - 15) + '" r="1.8" fill="#D9584F"/><circle cx="' + (x + 3) + '" cy="' + (y - 11) + '" r="1.8" fill="#D9584F"/>';
      else o += lolly(x, y, 1.1, ['#7FB36E', '#8CC07A', '#6FA563'][k % 3]);
    });
    if (S.m === 'night') o += '<g><path d="M196 140h26v-14l-13-10-13 10z" fill="#F3EEE6"/><path d="M192 127l17-14 17 14" fill="none" stroke="#C9C3D8" stroke-width="3"/><rect class="ty-glow" x="203" y="128" width="7" height="7" rx="1" fill="#F7C96A"/></g>';
    o += '<path d="' + HILL[2] + '" fill="' + S.h[2] + '"/>';
    // foreground motif
    if (S.m === 'snow' || S.m === 'night') { for (i = 0; i < 30; i++) o += '<circle class="ty-snow" style="--d:' + (r() * 4).toFixed(2) + 's" cx="' + (r() * 400).toFixed(0) + '" cy="' + (r() * 180).toFixed(0) + '" r="' + (0.8 + r() * 1.4).toFixed(1) + '" fill="#FFFFFF" opacity=".9"/>'; }
    if (S.m === 'snowdrop') for (i = 0; i < 9; i++) { var x = 30 + i * 42 + r() * 10, y = 186 - r() * 8; o += '<path d="M' + x + ' ' + y + 'v-12q0-4 4-4" stroke="#7FA86E" stroke-width="1.3" fill="none"/><path d="M' + (x + 4) + ' ' + (y - 16) + 'q-4 2-3 7q3 2 6 0q1-5-3-7z" fill="#FFFFFF"/>'; }
    var cols = { daffodil: ['#F6D36B'], blossom: ['#F29EB2', '#FFFFFF'], flowers: ['#F29EB2', '#B9A3E6', '#F6D36B', '#8DB8E6'], poppies: ['#E9775F', '#F29E7E'], sea: ['#F6D36B', '#FFFFFF'], sunflower: ['#F2B83B'], apples: ['#F4A27E'], leaves: ['#E39A5E'] }[S.m];
    if (cols) for (i = 0; i < 12; i++) { var fx = 14 + i * 33 + r() * 12, fy = 192 - r() * 12; o += stem(fx.toFixed(0), fy.toFixed(0), 8 + r() * 10, cols[i % cols.length], S.m === 'sunflower' ? 4.2 : 3, S.m === 'sunflower' ? '#8A5A2B' : null); }
    if (S.m === 'leaves') for (i = 0; i < 8; i++) o += '<path class="ty-leaf" style="--d:' + (r() * 4).toFixed(2) + 's" d="M' + (r() * 400).toFixed(0) + ' ' + (r() * 120).toFixed(0) + 'q4-5 8 0q-4 5-8 0z" fill="' + ['#E39A5E', '#D9784F', '#EDB868'][i % 3] + '"/>';
    if (S.m === 'fog') o += '<g fill="#FFFFFF"><rect class="ty-fog" y="128" width="420" height="10" rx="5" opacity=".55"/><rect class="ty-fog" style="--d:2s" x="-40" y="152" width="440" height="12" rx="6" opacity=".45"/></g>';
    return o;
  }

  // ---------------------------------------------------------------- summit seasons
  var SW = [
    { s: ['#152235', '#33465F'], r: ['#3C5272', '#2C3F5A', '#1E3A34'], snow: 1, sky: 'stars', g: '#DCE3EC' },
    { s: ['#0F1C2B', '#243A4C'], r: ['#36506A', '#273E56', '#1B3531'], snow: 1, sky: 'aurora', g: '#D5DEE8' },
    { s: ['#3A4A66', '#D2A98C'], r: ['#5D6F8C', '#46597A', '#244236'], snow: .6, sky: 'dawn', g: '#56705A' },
    { s: ['#4C5F7A', '#93A6B7'], r: ['#62748D', '#4D617B', '#2A4A3C'], snow: .3, sky: 'rain', g: '#4E6B54' },
    { s: ['#5D82A9', '#CFDDE6'], r: ['#7489A6', '#5A7090', '#2F5440'], snow: .2, sky: 'day', g: '#5E8460', flowers: 1 },
    { s: ['#6E98C1', '#F3D6A8'], r: ['#7F93AE', '#627995', '#2F5A42'], snow: .1, sky: 'sun', g: '#618A5F', lake: 1 },
    { s: ['#2F4E78', '#EBA46B'], r: ['#5A6383', '#434C6C', '#26413A'], snow: 0, sky: 'sunset', g: '#3E5D49', lake: 1, tent: 1 },
    { s: ['#0E1827', '#253852'], r: ['#2F4560', '#22354D', '#172E2A'], snow: 0, sky: 'meteors', g: '#22392F' },
    { s: ['#6987A8', '#E9C99D'], r: ['#76879F', '#5D708C', '#3F5540'], snow: 0, sky: 'day', g: '#7C7A4A', larch: 1 },
    { s: ['#3E506B', '#AAB7C3'], r: ['#5E6F88', '#4A5C76', '#2E4A3A'], snow: .5, sky: 'cloud', g: '#6E5B3E', larch: 1 },
    { s: ['#4A5667', '#8E98A1'], r: ['#5F6B7B', '#4C5869', '#2B4238'], snow: .3, sky: 'fog', g: '#46574B' },
    { s: ['#0D1626', '#1F2E47'], r: ['#2B3F5B', '#1F3049', '#162B28'], snow: 1, sky: 'stars', g: '#D4DCE6', cabin: 1 }
  ];
  var PEAK = [[0, 132], [38, 96], [66, 114], [118, 66], [166, 104], [208, 80], [256, 116], [300, 72], [348, 108], [400, 90]];
  function summit(m, id) {
    var S = SW[m], r = rnd('sw' + m), o = '', i;
    o += '<defs><linearGradient id="' + id + 'k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + S.s[0] + '"/><stop offset="1" stop-color="' + S.s[1] + '"/></linearGradient></defs><rect width="400" height="200" fill="url(#' + id + 'k)"/>';
    if (S.sky === 'stars' || S.sky === 'aurora' || S.sky === 'meteors') {
      for (i = 0; i < 40; i++) o += '<circle class="tw" style="--d:' + (r() * 3).toFixed(2) + 's" cx="' + (r() * 400).toFixed(0) + '" cy="' + (r() * 110).toFixed(0) + '" r="' + (0.5 + r() * 1).toFixed(1) + '" fill="#F3ECDD"/>';
      o += '<g class="ty-sun"><circle cx="62" cy="38" r="11" fill="#EFE6D0"/><circle cx="67" cy="34" r="10" fill="' + S.s[0] + '"/></g>';
    }
    if (S.sky === 'aurora') o += '<g class="ty-aurora" fill="none" stroke-linecap="round"><path d="M-10 70C80 30 160 90 250 40S380 50 420 20" stroke="#7FD6B0" stroke-width="16" opacity=".28"/><path d="M-10 84C90 50 170 100 260 60S370 70 420 44" stroke="#8FB7E6" stroke-width="10" opacity=".22"/></g>';
    if (S.sky === 'meteors') o += '<path d="M10 90Q200 40 400 70" stroke="#BFC8E6" stroke-width="26" opacity=".07" fill="none"/>' + [[300, 20], [210, 34], [110, 18]].map(function (p, k) { return '<path class="ty-meteor" style="--d:' + (k * 1.3) + 's" d="M' + p[0] + ' ' + p[1] + 'l-34 16" stroke="#F3ECDD" stroke-width="1.4" stroke-linecap="round"/>'; }).join('');
    if (S.sky === 'sun' || S.sky === 'day' || S.sky === 'dawn') o += '<circle class="ty-sun" cx="' + (S.sky === 'dawn' ? 300 : 316) + '" cy="' + (S.sky === 'dawn' ? 96 : 42) + '" r="' + (S.sky === 'sun' ? 20 : 15) + '" fill="#F6E3B4"/>';
    if (S.sky === 'sunset') o += '<circle class="ty-sun" cx="200" cy="104" r="26" fill="#F3B27A"/>';
    if (S.sky === 'rain' || S.sky === 'cloud') o += cloud(110, 40, 1.4, '#C7D0DB') + cloud(270, 30, 1.1, '#B9C4D0');
    if (S.sky === 'rain') o += '<g stroke="#C7D0DB" stroke-width="1" opacity=".7">' + Array.apply(null, Array(16)).map(function (x, k) { return '<path class="ty-rain" style="--d:' + (k % 4 * .2) + 's" d="M' + (80 + k * 14) + ' ' + (50 + (k % 3) * 6) + 'l-4 12"/>'; }).join('') + '</g>';
    var pk = 'M' + PEAK.map(function (p) { return p[0] + ' ' + p[1]; }).join('L') + 'V200H0Z';
    o += '<path d="' + pk + '" fill="' + S.r[0] + '"/>';
    if (S.snow) PEAK.forEach(function (p, k) { if (k === 0 || k === PEAK.length - 1 || p[1] > 100) return; var w = 7 + 9 * S.snow, h = 6 + 12 * S.snow; o += '<path d="M' + (p[0] - w) + ' ' + (p[1] + h) + 'L' + p[0] + ' ' + p[1] + 'L' + (p[0] + w) + ' ' + (p[1] + h) + 'l-5 -3l-4 4l-5-4z" fill="#EDF1F5" opacity=".92"/>'; });
    o += '<path d="M0 150L56 118L104 138L168 108L226 142L290 116L342 138L400 122V200H0Z" fill="' + S.r[1] + '"/>';
    if (S.lake) o += '<ellipse cx="200" cy="176" rx="150" ry="10" fill="#8DB3D3" opacity=".8"/><path d="M120 176h40M220 178h50" stroke="#DDEAF3" stroke-width="1.2" stroke-linecap="round"/>';
    if (S.sky === 'fog') o += '<g fill="#DCE1E6"><rect class="ty-fog" y="136" width="420" height="12" rx="6" opacity=".45"/><rect class="ty-fog" style="--d:2s" x="-40" y="158" width="440" height="14" rx="7" opacity=".4"/></g>';
    o += '<rect y="182" width="400" height="18" fill="' + S.g + '"/>';
    for (i = 0; i < 22; i++) {
      var x = i * 19 + r() * 8, h = 18 + r() * 16, gold = S.larch && i % 3 === 1;
      if (S.lake && x > 70 && x < 330) continue;
      o += '<path d="M' + x.toFixed(0) + ' ' + (186 - h).toFixed(0) + 'l' + (h * .3).toFixed(1) + ' ' + h.toFixed(0) + 'h' + (-h * .6).toFixed(1) + 'z" fill="' + (gold ? (m === 9 ? '#D98A3F' : '#D9A441') : S.r[2]) + '"/>';
      if (S.snow >= 1) o += '<path d="M' + x.toFixed(0) + ' ' + (186 - h).toFixed(0) + 'l' + (h * .12).toFixed(1) + ' ' + (h * .4).toFixed(0) + 'h' + (-h * .24).toFixed(1) + 'z" fill="#EDF1F5"/>';
    }
    if (S.flowers) for (i = 0; i < 18; i++) o += '<circle cx="' + (10 + r() * 380).toFixed(0) + '" cy="' + (186 + r() * 12).toFixed(0) + '" r="1.6" fill="' + ['#F2C14E', '#E07A3F', '#EDE5D6'][i % 3] + '"/>';
    if (S.tent) o += '<path d="M60 186l14-20 14 20z" fill="#E07A3F"/><path d="M74 166v20" stroke="#8A3F1C" stroke-width="1"/><circle class="ty-glow" cx="96" cy="183" r="3" fill="#F7C96A"/>';
    if (S.cabin) o += '<g><path d="M186 186v-16l14-11 14 11v16z" fill="#4A3426"/><path d="M182 172l18-15 18 15" stroke="#EDF1F5" stroke-width="3" fill="none"/><rect class="ty-glow" x="196" y="174" width="8" height="8" fill="#F7B955"/><circle class="ty-glow" cx="226" cy="184" r="2.4" fill="#F7C96A"/></g>';
    if (S.snow >= 1 && S.sky !== 'aurora') for (i = 0; i < 18; i++) o += '<circle class="ty-snow" style="--d:' + (r() * 4).toFixed(2) + 's" cx="' + (r() * 400).toFixed(0) + '" cy="' + (r() * 180).toFixed(0) + '" r="' + (0.6 + r()).toFixed(1) + '" fill="#F3ECDD" opacity=".8"/>';
    return o;
  }

  // ---------------------------------------------------------------- blush botanicals (ink and watercolour)
  var BL = [
    { k: 'bell', c: '#FFFFFF', w: '#DCE3EE' }, { k: 'tulip', c: '#EBA3B6', w: '#F3D0DA' }, { k: 'flower6', c: '#F3D27A', w: '#F7E6B5' },
    { k: 'branch', c: '#F4BFCB', w: '#F6D6DE' }, { k: 'bells', c: '#FFFFFF', w: '#DCEBD9' }, { k: 'rose', c: '#E7A1B3', w: '#F3CAD4' },
    { k: 'fruit', c: '#F2D36B', w: '#F6E5B0' }, { k: 'sun', c: '#F0C24F', w: '#F6DDA2' }, { k: 'fruit', c: '#D9776F', w: '#F2C6BF' },
    { k: 'maple', c: '#E09A6A', w: '#F2CDB2' }, { k: 'acorn', c: '#B98A5E', w: '#E9D6C2' }, { k: 'holly', c: '#C0394F', w: '#E3C9CC' }
  ];
  var INK = '#6E1F33', LEAF = '#A9C39A';
  function leafP(x, y, a, s) { return '<path d="M0 0C' + 6 * s + ' ' + -4 * s + ' ' + 14 * s + ' ' + -4 * s + ' ' + 20 * s + ' 0C' + 14 * s + ' ' + 4 * s + ' ' + 6 * s + ' ' + 4 * s + ' 0 0z" transform="translate(' + x + ' ' + y + ') rotate(' + a + ')" fill="' + LEAF + '" fill-opacity=".75" stroke="' + INK + '" stroke-width="1.1"/>'; }
  function petals(x, y, k, rx, ry, c, rot) { var o = ''; for (var i = 0; i < k; i++) o += '<ellipse cx="' + x + '" cy="' + (y - ry) + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + ((360 / k) * i + (rot || 0)) + ' ' + x + ' ' + y + ')" fill="' + c + '" stroke="' + INK + '" stroke-width="1"/>'; return o; }
  function sprig(m) {
    var B = BL[m], o = '<path d="M50 112C48 90 54 70 50 44" stroke="' + INK + '" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
    if (B.k !== 'branch' && B.k !== 'holly' && B.k !== 'maple') o += leafP(50, 92, -150, 1) + leafP(51, 78, -30, .9);
    switch (B.k) {
      case 'bell': o += '<path d="M50 44q8-2 10 8" stroke="' + INK + '" stroke-width="1.2" fill="none"/><path d="M60 50c-6 2-8 10-6 16c3 2 7 2 10 0c2-6 0-14-4-16z" fill="#FFF" stroke="' + INK + '" stroke-width="1.1"/>'; break;
      case 'tulip': o += '<path d="M40 30c0 14 4 20 10 20s10-6 10-20l-5 6-5-9-5 9z" fill="' + B.c + '" stroke="' + INK + '" stroke-width="1.1"/>'; break;
      case 'flower6': o += petals(50, 40, 6, 5, 10, B.c) + '<circle cx="50" cy="40" r="5" fill="#F2B84B" stroke="' + INK + '" stroke-width="1"/>'; break;
      case 'sun': o += petals(50, 38, 14, 3.4, 11, B.c) + '<circle cx="50" cy="38" r="8" fill="#8A5A2B" stroke="' + INK + '" stroke-width="1"/>'; break;
      case 'rose': o += '<circle cx="50" cy="38" r="11" fill="' + B.c + '" stroke="' + INK + '" stroke-width="1.1"/><path d="M45 38c0-4 6-6 8-2s-3 7-6 4" stroke="' + INK + '" stroke-width="1" fill="none"/>'; break;
      case 'bells': o += '<path d="M50 44q14 0 16 14" stroke="' + INK + '" stroke-width="1.1" fill="none"/>' + [[55, 47], [61, 51], [65, 58]].map(function (p) { return '<path d="M' + p[0] + ' ' + p[1] + 'q-4 2-3 6q3 2 6 0q1-4-3-6z" fill="#FFF" stroke="' + INK + '" stroke-width="1"/>'; }).join(''); break;
      case 'fruit': o += '<circle cx="50" cy="38" r="12" fill="' + B.c + '" stroke="' + INK + '" stroke-width="1.1"/><path d="M46 32q2-3 5-2" stroke="#FFF" stroke-width="1.6" fill="none" stroke-linecap="round"/>' + leafP(51, 26, -40, .7); break;
      case 'branch': o = '<path d="M22 100C40 80 52 64 82 40" stroke="' + INK + '" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M48 74c4-6 8-8 14-8" stroke="' + INK + '" stroke-width="1.1" fill="none"/>' + [[34, 86], [52, 66], [64, 66], [72, 48], [84, 40]].map(function (p) { return petals(p[0], p[1], 5, 3.4, 5, B.c) + '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.6" fill="#C0394F"/>'; }).join(''); break;
      case 'maple': o = '<path d="M50 112V58" stroke="' + INK + '" stroke-width="1.4"/><path d="M50 30l5 12 9-6-2 11 12 1-9 8 4 6-12-2-7 6-7-6-12 2 4-6-9-8 12-1-2-11 9 6z" fill="' + B.c + '" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"/>'; break;
      case 'acorn': o += '<ellipse cx="50" cy="46" rx="8" ry="10" fill="' + B.c + '" stroke="' + INK + '" stroke-width="1.1"/><path d="M41 40q9-10 18 0z" fill="#8A6440" stroke="' + INK + '" stroke-width="1.1"/>'; break;
      case 'holly': o = '<path d="M50 112V60" stroke="' + INK + '" stroke-width="1.4"/><path d="M50 62l-8-4-2-8 6 2 2-6 4 6 6-4-2 8z" fill="#7E9E74" stroke="' + INK + '" stroke-width="1" transform="rotate(-30 50 60) translate(-14 4)"/><path d="M50 62l-8-4-2-8 6 2 2-6 4 6 6-4-2 8z" fill="#7E9E74" stroke="' + INK + '" stroke-width="1" transform="rotate(30 50 60) translate(14 4)"/>' + [[46, 54], [53, 52], [50, 59]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + B.c + '" stroke="' + INK + '" stroke-width="1"/>'; }).join(''); break;
    }
    return o;
  }
  function blush(m, id) {
    var B = BL[m];
    return '<defs><filter id="' + id + 'b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>' +
      '<rect width="400" height="200" fill="#FFFAF6"/>' +
      '<g filter="url(#' + id + 'b)" opacity=".85"><ellipse cx="250" cy="100" rx="110" ry="62" fill="' + B.w + '"/><ellipse cx="170" cy="120" rx="70" ry="40" fill="' + B.w + '" opacity=".7"/></g>' +
      '<g transform="translate(150 -14) scale(1.9)">' + sprig(m) + '</g>' +
      '<rect x="18" y="14" width="62" height="16" fill="#F3C7D2" opacity=".7" transform="rotate(-6 49 22)"/>';
  }

  // art(m, kind): kind "scene" (400x200 landscape, sliced to fill) or "sprig" (blush botanical only)
  TY.art = function (m, kind, theme, cls) {
    theme = theme || TY.theme(); m = ((m % 12) + 12) % 12;
    var id = uid('a');
    if (kind === 'sprig') return '<svg class="ty-sprig ' + (cls || '') + '" viewBox="10 20 80 96" aria-hidden="true">' + sprig(m) + '</svg>';
    var body = theme === 'summit' ? summit(m, id) : theme === 'blush' ? blush(m, id) : meadow(m, id);
    if (kind === 'wide') return '<svg class="ty-art ' + (cls || '') + '" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g>' + body + '</g><g class="mir" transform="translate(800 0) scale(-1 1)">' + body.replace(/id="([^"]+)"/g, 'id="$1m"').replace(/url\(#([^)]+)\)/g, 'url(#$1m)') + '</g></svg>';
    var vb = kind === 'strip' ? '0 62 400 138' : '0 0 400 200';
    return '<svg class="ty-art ' + (cls || '') + '" viewBox="' + vb + '" preserveAspectRatio="' + (kind === 'strip' ? 'xMidYMid' : 'xMidYMax') + ' slice" aria-hidden="true">' + body + '</svg>';
  };

  // ---------------------------------------------------------------- data
  TY.iso = function (d) { return C.iso(d); };
  TY.mdIso = function (s, y) { return /^\d{2}-\d{2}$/.test(s) ? y + '-' + s : s; };
  TY.marks = function (P) {
    var y = P.year, out = {};
    function add(iso, o) { (out[iso] = out[iso] || []).push(o); }
    P.dates.forEach(function (d) { add(TY.mdIso(d.date, y), { k: d.kind === 'birthday' || d.kind === 'anniversary' ? d.kind : 'event', t: d.title }); });
    if (P.mod.travel && A.trips) {
      try {
        A.trips().forEach(function (t) {
          if (!t.s) return; var e = t.e || t.s, n = Math.min(60, C.diffDays(t.s, e));
          for (var i = 0; i <= n; i++) add(C.iso(C.addDays(t.s, i)), { k: 'trip', t: t.place, first: i === 0, last: i === n });
        });
      } catch (e) { }
    }
    TY.st().arr('ty_marks').forEach(function (mk, i) { if (mk && mk.d) add(mk.d, { k: mk.k || 'milestone', t: mk.t, mine: i }); });
    return out;
  };
  TY.habitCount = function (P, d) { var c = 0; if (d && d.h) P.habits.forEach(function (h) { if (d.h[h.id]) c++; }); return c; };
  // one pass over the year up to today
  TY.scan = function (P) {
    var y = P.year, td = C.today(), start = C.parse(y + '-01-01'), N = C.daysInYear(y);
    var R = { logged: 0, journal: 0, great: 0, good: 0, stars: [], moodsum: 0, moodn: 0, months: [], habit: P.habits.map(function () { return 0; }), grat: 0, workouts: 0, mins: 0, nospend: 0, days: 0, bestDay: null, moodCount: [0, 0, 0, 0, 0, 0] };
    for (var m = 0; m < 12; m++) R.months.push({ sum: 0, n: 0, great: 0, journal: 0, habits: 0, days: 0, logged: 0 });
    for (var i = 0; i < N; i++) {
      var d = C.addDays(start, i); if (d > td) break;
      var iso = C.iso(d), x = A.day(iso), M = R.months[d.getMonth()]; R.days++; M.days++;
      if (!x) continue;
      var any = false;
      if (x.mood) { R.moodsum += x.mood; R.moodn++; M.sum += x.mood; M.n++; R.moodCount[x.mood]++; if (x.mood === 5) { R.great++; M.great++; } if (x.mood >= 4) R.good++; any = true; }
      if (x.j) { R.journal++; M.journal++; any = true; }
      if (x.star) { R.stars.push(iso); any = true; }
      if (x.grat && x.grat.filter(Boolean).length) { R.grat += x.grat.filter(Boolean).length; any = true; }
      if (x.wo && x.wo.length) { R.workouts += x.wo.length; x.wo.forEach(function (w) { R.mins += +w.m || 0; }); }
      if (x.nospend) R.nospend++;
      var hc = 0; P.habits.forEach(function (h, k) { if (x.h && x.h[h.id]) { R.habit[k]++; hc++; } });
      M.habits += hc; if (hc) any = true;
      if (any) { R.logged++; M.logged++; }
    }
    R.months.forEach(function (M) { M.avg = M.n ? M.sum / M.n : 0; });
    R.avg = R.moodn ? R.moodsum / R.moodn : 0;
    var best = -1; R.months.forEach(function (M, k) { if (M.n >= 5 && M.avg > best) { best = M.avg; R.bestMonth = k; } });
    return R;
  };

  // ---------------------------------------------------------------- the shape of your year
  // a line across 12 months whose height is the average mood; each theme draws it its own way
  TY.shape = function (P, R, opts) {
    opts = opts || {};
    var th = TY.theme(), small = window.innerWidth < 600, W = small ? 400 : 720, H = opts.h || (small ? 170 : 150), top = 26, bot = H - 30, id = uid('sh');
    var vals = R.months.filter(function (M) { return M.n; }).map(function (M) { return M.avg; });
    var lo = 1, hi = 5;
    if (vals.length > 1) { lo = Math.max(1, Math.min.apply(null, vals) - .35); hi = Math.min(5, Math.max.apply(null, vals) + .2); if (hi - lo < 1) { var mid = (hi + lo) / 2; lo = mid - .5; hi = mid + .5; } }
    var ys = A.yearStatus(), tfrac = ys.before ? 0 : ys.after ? 1 : ys.frac;
    var pts = R.months.map(function (M, k) { var x = 30 + k * ((W - 60) / 11), v = M.n ? M.avg : 0; return { x: x, y: v ? bot - 6 - ((v - lo) / (hi - lo)) * (bot - top - 6) : bot - 6, v: v, k: k }; });
    var lastK = -1; pts.forEach(function (p) { if (p.v) lastK = p.k; });
    function smooth(ps) { if (!ps.length) return ''; var d = 'M' + ps[0].x.toFixed(1) + ' ' + ps[0].y.toFixed(1); for (var i = 1; i < ps.length; i++) { var a = ps[i - 1], b = ps[i], cx = (a.x + b.x) / 2; d += 'C' + cx.toFixed(1) + ' ' + a.y.toFixed(1) + ' ' + cx.toFixed(1) + ' ' + b.y.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1); } return d; }
    function sharp(ps) { return 'M' + ps.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L'); }
    var done = pts.slice(0, lastK + 1), rest = pts.slice(Math.max(0, lastK));
    var line = th === 'summit' ? sharp : smooth, o = '';
    var labels = pts.map(function (p) { return '<text x="' + p.x.toFixed(1) + '" y="' + (H - 8) + '" class="sh-l' + (small ? ' sm' : '') + '' + (p.k === lastK ? ' now' : '') + '">' + (small || th === 'meadow' ? C.MON[p.k][0] : th === 'summit' ? C.MON[p.k].toUpperCase() : C.MON[p.k].toLowerCase()) + '</text>'; }).join('');
    if (lastK < 0) {
      o += '<path d="M30 ' + (bot - 6) + 'H' + (W - 30) + '" class="sh-future"/>' + labels;
      return '<svg class="ty-shape sh-' + th + ' sh-empty" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="The shape of your year appears here as you log how days feel">' + o + '</svg>';
    }
    var area = line(done) + 'V' + bot + 'H' + done[0].x.toFixed(1) + 'Z';
    o += '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sh-g0"/><stop offset="1" class="sh-g1"/></linearGradient></defs>';
    if (th === 'summit') {
      for (var g = 1; g <= 4; g++) o += '<path d="M30 ' + (bot - g * (bot - top) / 4).toFixed(1) + 'H' + (W - 30) + '" class="sh-grid"/>';
    }
    if (done.length > 1) o += '<path d="' + area + '" fill="url(#' + id + 'g)" class="sh-area"/>';
    if (done.length > 1) o += '<path d="' + line(done) + '" class="sh-line" pathLength="1"/>';
    if (rest.length > 1) o += '<path d="' + line(rest) + '" class="sh-future"/>';
    done.forEach(function (p) {
      if (!p.v) return; var mv = Math.round(p.v), cx = p.x.toFixed(1), cy = p.y.toFixed(1);
      if (th === 'summit') o += '<g class="sh-pt" style="--i:' + p.k + '"><circle cx="' + cx + '" cy="' + cy + '" r="7" class="sh-glow"/><rect x="' + (p.x - 3) + '" y="' + (p.y - 4) + '" width="6" height="8" rx="1.5" class="sh-lantern"/></g>';
      else if (th === 'blush') o += '<g class="sh-pt" style="--i:' + p.k + '"><path d="M' + cx + ' ' + (p.y + 4).toFixed(1) + 'c-6-5-8-8-5-11c2-2 4-1 5 1c1-2 3-3 5-1c3 3 1 6-5 11z" class="sh-heart m' + mv + '"/></g>';
      else o += '<g class="sh-pt" style="--i:' + p.k + '"><path d="M' + cx + ' ' + cy + 'v' + (bot - p.y).toFixed(1) + '" class="sh-stem"/>' + bloom(p.x, p.y, 5, 'var(--m' + mv + 'x, var(--a-pink))', '#F6D36B').replace(/fill="var\(--m(\d)x, var\(--a-pink\)\)"/g, 'class="sh-pet m$1"') + '</g>';
    });
    if (R.bestMonth != null && pts[R.bestMonth].v && (R.bestMonth !== lastK || ys.after)) {
      var b = pts[R.bestMonth];
      if (th === 'summit') o += '<g class="sh-flag"><path d="M' + b.x + ' ' + (b.y - 8) + 'v-20" stroke="var(--ink-2)" stroke-width="1.2"/><path d="M' + b.x + ' ' + (b.y - 28) + 'l12 4-12 4z" fill="var(--orange)"/></g>';
      else if (th === 'blush') o += '<text x="' + b.x + '" y="' + (b.y - 16) + '" class="sh-note">best</text>';
      else o += '<text x="' + b.x + '" y="' + (b.y - 14) + '" class="sh-note">brightest</text>';
    }
    // you are here
    if (!ys.after && !ys.before && lastK >= 0) {
      var tx = 30 + tfrac * 12 / 11 * (W - 60) - (W - 60) / 22, cur = pts[lastK];
      tx = Math.max(30, Math.min(W - 30, cur.x + ((C.today().getDate() / 31) - .5) * ((W - 60) / 11)));
      if (th === 'summit') o += '<g class="sh-here"><path d="M' + tx.toFixed(1) + ' ' + top + 'V' + bot + '" class="sh-hline"/><text x="' + tx.toFixed(1) + '" y="' + (top - 6) + '" class="sh-ht">YOU ARE HERE</text></g>';
      else if (th === 'blush') o += '<g class="sh-here"><path d="M' + tx.toFixed(1) + ' ' + (top + 4) + 'V' + bot + '" class="sh-hline"/><text x="' + tx.toFixed(1) + '" y="' + (top - 2) + '" class="sh-ht">today</text></g>';
      else o += '<g class="sh-here"><circle cx="' + tx.toFixed(1) + '" cy="' + (top + 2) + '" r="9" class="sh-sun"/><path d="M' + tx.toFixed(1) + ' ' + (top + 14) + 'V' + bot + '" class="sh-hline"/></g>';
    }
    o += labels;
    return '<svg class="ty-shape sh-' + th + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="The shape of your year: average mood for each month">' + o + '</svg>';
  };

  // count numbers up and reveal blocks as they scroll into view
  TY.reveal = function (root) {
    var els = root.querySelectorAll('[data-reveal]');
    function count(el) {
      el.querySelectorAll('[data-to]').forEach(function (n) {
        var to = +n.getAttribute('data-to'); if (TY.reduced() || to < 2) { n.textContent = to.toLocaleString('en-GB'); return; }
        var t0 = performance.now(), dur = 900 + Math.min(700, to * 4);
        (function step(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(to * e).toLocaleString('en-GB'); if (k < 1) requestAnimationFrame(step); })(t0);
      });
    }
    if (!('IntersectionObserver' in window) || TY.reduced()) { els.forEach(function (e) { e.classList.add('in'); count(e); }); return; }
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); count(en.target); io.unobserve(en.target); } }); }, { root: null, threshold: .18 });
    els.forEach(function (e) { io.observe(e); });
    // anything already on screen shows at once
    setTimeout(function () { els.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 && !e.classList.contains('in')) { e.classList.add('in'); count(e); io.unobserve(e); } }); }, 30);
  };
  TY.num = function (v) { return '<b data-to="' + (+v || 0) + '">' + (+v || 0).toLocaleString('en-GB') + '</b>'; };
  TY.plural = function (n, one, many) { return n === 1 ? one : (many || one + 's'); };
  TY.copy = function (txt, ok) {
    function fallback() { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { } t.remove(); A.toast(ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { A.toast(ok); }, fallback); else fallback();
  };
  TY.esc = esc;
})();
