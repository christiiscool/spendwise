/* Summit theme illustrations: the mountain hero, trail lanterns, the goal trail. */
(function () {
  var n = 0;
  function uid(p) { n += 1; return p + 's' + n; }
  var PH = {
    dawn: { sky: ['#2D3858', '#B97F97', '#F3B98F'], far: '#7A7FA3', snow: '#F7C9BE', snowS: '#D99AA2', mid: '#4D5877', mid2: '#3E4864', pine: '#2D4340', pine2: '#22352F', lake: ['#C99AAF', '#4E5A7A'], mist: '#F6D7D0', cabin: '#5A4036', roof: '#2F2A2E', win: '#FFCF7A', ground: '#2A3A38', trail: '#E9C3A9' },
    day: { sky: ['#5F8FC0', '#A9CBE5', '#E4EEF1'], far: '#7E97B8', snow: '#FFFFFF', snowS: '#C9D7E6', mid: '#5D7491', mid2: '#4B6079', pine: '#2F5446', pine2: '#244538', lake: ['#9CC2DE', '#4D7398'], mist: '#FFFFFF', cabin: '#7A5540', roof: '#3A3330', win: '#F4E2B0', ground: '#2F4A3E', trail: '#EADFC8' },
    golden: { sky: ['#40507E', '#D99A6C', '#F7D394'], far: '#9A8A9C', snow: '#FFE0B8', snowS: '#E5A884', mid: '#5E5A72', mid2: '#4C4860', pine: '#34473A', pine2: '#283A2F', lake: ['#E6B07E', '#5A5E7C'], mist: '#FBE3C4', cabin: '#6E4A38', roof: '#2E2828', win: '#FFC870', ground: '#2E3C33', trail: '#F0CFA0' },
    night: { sky: ['#0C1424', '#182844', '#2A3C5C'], far: '#34446A', snow: '#C9D3E8', snowS: '#8E9CBC', mid: '#26344F', mid2: '#1E2A42', pine: '#15262A', pine2: '#0F1D21', lake: ['#2E4468', '#121E33'], mist: '#4A5C80', cabin: '#3C2E2A', roof: '#16151A', win: '#FFC861', ground: '#132126', trail: '#55658A' }
  };
  var AS = window.ArtS = {};

  function pine(x, y, s, c, c2) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-1.5" y="-6" width="3" height="7" fill="' + c2 + '"/>' +
      '<path d="M0 -46 L10 -26 L6 -26 L14 -12 L8 -12 L17 0 L-17 0 L-8 -12 L-14 -12 L-6 -26 L-10 -26Z" fill="' + c + '"/>' +
      '<path d="M0 -46 L10 -26 L6 -26 L14 -12 L8 -12 L17 0 L0 0Z" fill="' + c2 + '" opacity=".55"/></g>';
  }
  function forest(x0, x1, y, s, c, c2, seed) {
    var o = '', x = x0, i = 0;
    while (x < x1) { var k = ((i * 37 + seed) % 10) / 10; o += pine(x.toFixed(0), (y + k * 6).toFixed(0), s * (.75 + k * .45), c, c2); x += 13 * s + k * 9 * s; i++; }
    return o;
  }
  // a snow cap on a peak P with slopes towards L and R
  function cap(P, L, R, t, c) {
    function lp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    var A = lp(P, L, t), B = lp(P, R, t * .9), pts = [B];
    for (var i = 1; i < 5; i++) { var q = lp(B, A, i / 5); pts.push([q[0], q[1] + (i % 2 ? 7 : -1) * t * 1.6]); }
    pts.push(A);
    var d = 'M' + P[0] + ' ' + P[1] + pts.map(function (q) { return ' L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + 'Z';
    var sh = 'M' + P[0] + ' ' + P[1] + ' L' + B[0].toFixed(1) + ' ' + B[1].toFixed(1) + ' L' + pts[1][0].toFixed(1) + ' ' + pts[1][1].toFixed(1) + ' L' + pts[2][0].toFixed(1) + ' ' + pts[2][1].toFixed(1) + 'Z';
    return '<path d="' + d + '" fill="' + c.snow + '"/><path d="' + sh + '" fill="' + c.snowS + '" opacity=".75"/>';
  }
  // points along the trail (from the cabin up to the summit), used for lanterns
  var TRAIL = 'M1012 420 C 1040 400 1000 380 1030 360 C 1070 336 1040 318 1068 300 C 1100 280 1070 262 1096 244 C 1118 228 1100 206 1116 190 C 1128 176 1122 160 1130 148';
  var LAMPS = [[1030, 404], [1028, 362], [1064, 334], [1062, 304], [1094, 272], [1090, 246], [1112, 220], [1110, 196], [1124, 172], [1127, 156], [1047, 388], [1081, 286]];
  AS.lamps = function (list) {
    return (list || []).map(function (l, i) {
      var p = LAMPS[i % LAMPS.length], s = 1 - i * .04;
      return '<g class="lamp' + (l.done ? ' lit' : '') + (l.fresh ? ' fresh' : '') + '" transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + s.toFixed(2) + ')">' +
        '<circle class="lamp-glow" cx="0" cy="-12" r="16" fill="url(#lampglow)"/>' +
        '<path d="M0 0 V-8" stroke="#2A2A2E" stroke-width="1.4"/><rect x="-3.2" y="-16" width="6.4" height="8" rx="1.6" class="lamp-body"/><path d="M-4 -16 H4 L0 -19Z" fill="#2A2A2E"/></g>';
    }).join('');
  };

  AS.hero = function (o) {
    var ph = o.phase || 'day', c = PH[ph] || PH.day, night = ph === 'night', id = uid('h'), s = [];
    s.push('<svg class="scene summit-scene phase-' + ph + '" viewBox="' + (o.compact ? '0 -180 1440 700' : '0 0 1440 520') + '" preserveAspectRatio="xMaxYMax slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="An illustrated mountain landscape with a lake, pine forest and a small cabin">');
    s.push('<defs><linearGradient id="' + id + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.sky[0] + '"/><stop offset=".6" stop-color="' + c.sky[1] + '"/><stop offset="1" stop-color="' + c.sky[2] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.lake[0] + '"/><stop offset="1" stop-color="' + c.lake[1] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.mist + '" stop-opacity="0"/><stop offset=".5" stop-color="' + c.mist + '" stop-opacity="' + (night ? .25 : .55) + '"/><stop offset="1" stop-color="' + c.mist + '" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + 'aur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FE0C0" stop-opacity="0"/><stop offset=".55" stop-color="#7FE0C0" stop-opacity=".55"/><stop offset="1" stop-color="#5FB8D8" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="lampglow"><stop offset="0" stop-color="#FFD27A" stop-opacity=".95"/><stop offset=".4" stop-color="#FFB24A" stop-opacity=".35"/><stop offset="1" stop-color="#FFB24A" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'sun"><stop offset="0" stop-color="#FFF4D6" stop-opacity=".95"/><stop offset=".3" stop-color="#FFE3A8" stop-opacity=".4"/><stop offset="1" stop-color="#FFE3A8" stop-opacity="0"/></radialGradient>' +
      '<filter id="' + id + 'blur"><feGaussianBlur stdDeviation="10"/></filter>' +
      '<clipPath id="' + id + 'lc"><path d="M380 432 C 520 418 760 418 1000 430 C 1060 440 1060 470 1000 480 C 760 494 520 494 380 482 C 330 470 330 440 380 432Z"/></clipPath></defs>');
    s.push(o.compact ? '<rect y="-180" width="1440" height="700" fill="' + c.sky[0] + '"/><rect width="1440" height="520" fill="url(#' + id + 'sky)"/>' : '<rect width="1440" height="520" fill="url(#' + id + 'sky)"/>');
    if (night) {
      var st = '';
      for (var i = 0; i < 70; i++) { var x = (i * 173.3) % 1440, y = (i * 61.7) % 260 - (o.compact && i % 3 === 0 ? 170 : 0); st += '<circle class="twinkle" style="animation-delay:' + (-i * .37).toFixed(2) + 's" cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (i % 5 === 0 ? 1.6 : .9) + '" fill="#F3F0E6"/>'; }
      s.push(st);
      s.push('<g class="aurora" filter="url(#' + id + 'blur)" opacity=".7"><path d="M-40 150 C 200 60 420 200 640 110 C 860 20 1060 150 1300 70 L1480 40 L1480 140 C 1260 190 1060 250 860 170 C 640 90 420 260 200 190 C 100 170 20 200 -40 230Z" fill="url(#' + id + 'aur)"/></g>');
      s.push('<g transform="translate(300 90)"><circle r="22" fill="#F4EEDC"/><circle cx="-9" cy="-5" r="22" fill="' + c.sky[0] + '"/></g>');
    } else {
      var sun = { dawn: [1290, 250, 30], day: [330, 70, 28], golden: [1260, 210, 40] }[ph];
      s.push('<circle cx="' + sun[0] + '" cy="' + sun[1] + '" r="' + sun[2] * 5 + '" fill="url(#' + id + 'sun)"/><circle cx="' + sun[0] + '" cy="' + sun[1] + '" r="' + sun[2] + '" fill="#FFF3D6"/>');
    }
    // far range
    s.push('<path d="M0 300 L90 236 L150 262 L240 190 L320 244 L400 214 L470 252 L560 200 L640 246 L720 222 L800 258 L880 210 L960 240 L1020 226 L1180 300 L1260 250 L1340 268 L1440 230 L1440 520 L0 520Z" fill="' + c.far + '"/>');
    s.push('<g opacity=".9">' + cap([90, 236], [0, 300], [150, 262], .3, c) + cap([240, 190], [150, 262], [320, 244], .38, c) + cap([400, 214], [320, 244], [470, 252], .3, c) + cap([560, 200], [470, 252], [640, 246], .38, c) + cap([720, 222], [640, 246], [800, 258], .3, c) + cap([880, 210], [800, 258], [960, 240], .36, c) + cap([1020, 226], [960, 240], [1180, 300], .2, c) + '</g>');
    // main peak with snow and the trail
    s.push('<path d="M900 330 L1010 220 L1060 236 L1130 140 L1170 180 L1200 168 L1300 280 L1440 330 L1440 520 L900 520Z" fill="' + c.mid + '"/>');
    s.push('<path d="M1130 140 L1170 180 L1200 168 L1300 280 L1440 330 L1440 520 L1160 520 L1150 300 L1170 230Z" fill="' + c.mid2 + '" opacity=".8"/>');
    s.push(cap([1130, 140], [1060, 236], [1170, 180], .42, c) + cap([1200, 168], [1170, 180], [1300, 280], .3, c) + cap([1010, 220], [900, 330], [1060, 236], .22, c));
    s.push('<g class="flag" transform="translate(1130 140)"><path d="M0 0 V-24" stroke="' + (night ? '#C9D3E8' : '#2A2A2E') + '" stroke-width="1.6"/><path class="flag-cloth" d="M0 -24 L16 -19 L0 -14Z" fill="#E07A3F"/></g>');
    s.push('<path d="' + TRAIL + '" fill="none" stroke="' + c.trail + '" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round" opacity=".8"/>');
    // mid ridge left
    s.push('<path d="M0 360 L120 300 L190 330 L300 270 L420 340 L520 316 L640 360 L760 330 L900 380 L900 520 L0 520Z" fill="' + c.mid2 + '"/>');
    s.push('<g opacity=".75">' + cap([300, 270], [190, 330], [420, 340], .26, c) + cap([120, 300], [0, 360], [190, 330], .2, c) + '</g>');
    // drifting mist
    s.push('<g class="mist"><rect x="-200" y="290" width="1900" height="70" fill="url(#' + id + 'mist)"/></g>');
    s.push('<g class="mist m2"><rect x="-300" y="336" width="2000" height="50" fill="url(#' + id + 'mist)"/></g>');
    // forests behind the lake
    s.push(forest(-10, 420, 420, 1, c.pine, c.pine2, 3) + forest(860, 1460, 424, 1.05, c.pine, c.pine2, 7));
    s.push('<path d="M0 424 C 200 414 400 420 600 426 C 900 434 1200 418 1440 426 L1440 520 L0 520Z" fill="' + c.ground + '"/>');
    // lake with reflection
    s.push('<path d="M380 432 C 520 418 760 418 1000 430 C 1060 440 1060 470 1000 480 C 760 494 520 494 380 482 C 330 470 330 440 380 432Z" fill="url(#' + id + 'lake)"/>');
    s.push('<g clip-path="url(#' + id + 'lc)" opacity=".35"><path d="M900 430 L1010 520 L1060 506 L1130 600 L1170 560 L1200 572 L1300 460 L900 430Z" fill="' + c.mid + '" transform="translate(-180 -10)"/></g>');
    s.push('<g class="shimmer" stroke="#FFFFFF" stroke-linecap="round" opacity="' + (night ? .25 : .5) + '"><path d="M470 448 h60 M620 458 h90 M780 446 h50 M560 470 h40 M860 466 h70" stroke-width="1.6"/></g>');
    // cabin by the lake
    s.push('<g transform="translate(992 404)">' + (night || ph === 'golden' ? '<circle cx="18" cy="14" r="34" fill="url(#lampglow)" opacity=".55"/>' : '') +
      '<g class="smoke" fill="' + (night ? '#7C89A8' : '#F2F2F0') + '" opacity=".7"><circle cx="30" cy="-22" r="3.5"/><circle cx="33" cy="-31" r="4.5"/><circle cx="31" cy="-42" r="5.5"/></g>' +
      '<rect x="26" y="-18" width="6" height="12" fill="' + c.roof + '"/>' +
      '<path d="M-2 22 L18 -10 L38 22Z" fill="' + c.cabin + '"/><path d="M-6 24 L18 -14 L42 24 L36 24 L18 -4 L0 24Z" fill="' + c.roof + '"/>' +
      '<path d="M12 22 V12 a6 6 0 0 1 12 0 V22Z" fill="' + c.win + '"/><path d="M18 6 V22" stroke="' + c.cabin + '" stroke-width="1.2"/></g>');
    s.push('<g class="lamps">' + AS.lamps(o.lamps) + '</g>');
    // foreground pines
    s.push(forest(-20, 330, 516, 1.9, c.pine2, '#0E1A18', 11) + forest(1180, 1470, 520, 2, c.pine2, '#0E1A18', 5));
    s.push('<path d="M0 506 C 300 496 600 502 900 508 C 1100 512 1300 500 1440 504 L1440 520 L0 520Z" fill="' + c.pine2 + '"/>');
    s.push('</svg>');
    return s.join('');
  };

  // a small lantern for habit tiles
  AS.tileLantern = function () {
    return '<svg class="tile-lantern" viewBox="-20 -40 40 44" aria-hidden="true"><circle class="tl-glow" cx="0" cy="-20" r="17" fill="url(#tlglow)"/>' +
      '<defs><radialGradient id="tlglow"><stop offset="0" stop-color="#FFD27A" stop-opacity=".9"/><stop offset="1" stop-color="#FFB24A" stop-opacity="0"/></radialGradient></defs>' +
      '<path d="M0 -36 V-31" stroke="currentColor" stroke-width="1.6"/><path d="M-5 -30 Q0 -34 5 -30" stroke="currentColor" stroke-width="1.6" fill="none"/>' +
      '<rect x="-6" y="-30" width="12" height="16" rx="3" class="tl-body" stroke="currentColor" stroke-width="1.5"/><path d="M-7 -14 H7 L5 -10 H-5Z" fill="currentColor"/>' +
      '<path class="tl-flame" d="M0 -26 C 2.5 -23 2.5 -19 0 -18 C -2.5 -19 -2.5 -23 0 -26Z" fill="#FFB24A"/></svg>';
  };

  // goal as a trail: base camp -> Q1 -> Q2 -> Q3 -> summit
  AS.trail = function (pct, qdone) {
    var id = uid('t'), pts = [[30, 120], [200, 96], [370, 72], [540, 50], [690, 22]];
    var path = 'M30 120 C 110 120 130 96 200 96 S 300 72 370 72 S 470 50 540 50 S 640 22 690 22';
    var camps = ['Base camp', 'Q1', 'Q2', 'Q3', 'Summit'];
    var o = '<svg class="trail" viewBox="0 0 720 150" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<path d="M0 150 L80 104 L140 120 L250 70 L330 96 L430 54 L520 74 L620 20 L690 4 L720 30 L720 150Z" class="tr-ridge"/>' +
      '<path d="' + path + '" class="tr-path"/><path id="' + id + '" d="' + path + '" class="tr-done" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + (100 - pct * 100).toFixed(1) + '"/>';
    pts.forEach(function (p, i) {
      var reached = i === 0 || (i < 4 ? qdone[i - 1] : pct >= .999);
      if (i === 4) o += '<g transform="translate(' + p[0] + ' ' + p[1] + ')" class="tr-flag' + (reached ? ' on' : '') + '"><path d="M0 0 V-22" class="tr-pole"/><path d="M0 -22 L15 -17 L0 -12Z" class="tr-cloth"/></g>';
      else o += '<g transform="translate(' + p[0] + ' ' + p[1] + ')" class="tr-camp' + (reached ? ' on' : '') + '"><path d="M-9 0 L0 -13 L9 0Z" class="tr-tent"/><path d="M0 -13 L-2 0 M0 -13 L2 0" class="tr-door"/></g>';
      o += '<text x="' + p[0] + '" y="' + (p[1] + 20) + '" text-anchor="middle" class="tr-l">' + camps[i] + '</text>';
    });
    var t = Math.max(0, Math.min(1, pct)), seg = t * 4, k = Math.min(3, Math.floor(seg)), f = seg - k;
    var hx = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, hy = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f;
    o += '<g class="tr-you" transform="translate(' + hx.toFixed(1) + ' ' + (hy - 1).toFixed(1) + ')"><circle r="9" class="tr-you-halo"/><circle r="4.5" class="tr-you-dot"/></g>';
    return o + '</svg>';
  };
})();
