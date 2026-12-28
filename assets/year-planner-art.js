/*
MIT License

Copyright (c) 2026 Can We Build This

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/* Hand-made SVG illustrations. Everything is drawn here, no image files.
   Art.meadow({phase, flowers})  the Today hero landscape
   Art.scene(name)               a small picture for the vision board
   Art.glass(fraction) Art.jar(fraction) Art.face(n) Art.bloom(color) */
(function () {
  var uidN = 0;
  function uid(p) { uidN += 1; return p + uidN; }

  // ---------- palettes per time of day ----------
  var PH = {
    dawn: {
      sky: ['#B9C3E6', '#F1C6CF', '#FCE3CF'], far: '#C9B9CB', far2: '#D8C8CF', mid: '#A3BE9F', near: '#89B287', fg: '#79A77A',
      tree: '#6E9C72', tree2: '#5B8A62', hi: '#9CC596', trunk: '#8A6A55', path: '#F4E2CF', haze: '#FBE3D6',
      cloud: '#FFF4EE', wall: '#FBEFE3', roof: '#D2685A', roofD: '#A9504A', win: '#F6D7A8', door: '#8D5E4A', ink: '#3E4A52'
    },
    day: {
      sky: ['#A8CBEA', '#CFE3F1', '#F0F5EE'], far: '#B7CFC4', far2: '#C9DBD0', mid: '#9DC69A', near: '#83B880', fg: '#6DA86F',
      tree: '#5F9C66', tree2: '#4E8A58', hi: '#8FC38A', trunk: '#8A6A55', path: '#F4EAD2', haze: '#EEF5F2',
      cloud: '#FFFFFF', wall: '#FCF5E8', roof: '#D45F4E', roofD: '#AE4A3F', win: '#CFE3F1', door: '#8D5E4A', ink: '#2F3B33'
    },
    golden: {
      sky: ['#9FB5DA', '#F3C49A', '#FBE6BF'], far: '#CDB48E', far2: '#DCC6A0', mid: '#A8B479', near: '#90A866', fg: '#7E9A5A',
      tree: '#6F8F55', tree2: '#5B7B47', hi: '#A9BC78', trunk: '#7C5C45', path: '#F6DFB8', haze: '#FBE3C2',
      cloud: '#FFF1DE', wall: '#FBEBD4', roof: '#CC5A43', roofD: '#A3452F', win: '#FBD58F', door: '#7E5240', ink: '#3D3528'
    },
    night: {
      sky: ['#151E3A', '#27355E', '#45507A'], far: '#33416A', far2: '#3B4A74', mid: '#2C4757', near: '#264151', fg: '#1F3846',
      tree: '#1F3A45', tree2: '#18303A', hi: '#2C4C56', trunk: '#2A3238', path: '#3F566A', haze: '#3A4770',
      cloud: '#6F7BA3', wall: '#C9C3BE', roof: '#7E3D3E', roofD: '#5E2E30', win: '#FFD786', door: '#4A3A35', ink: '#F4F1EC'
    }
  };
  var Art = {};
  Art.palette = function (phase) { return PH[phase] || PH.day; };

  function cloud(x, y, s, fill, op) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="' + fill + '" opacity="' + op + '">' +
      '<ellipse cx="0" cy="0" rx="62" ry="17"/><circle cx="-26" cy="-9" r="19"/><circle cx="6" cy="-19" r="26"/>' +
      '<circle cx="36" cy="-7" r="17"/><ellipse cx="0" cy="4" rx="58" ry="10" opacity=".6"/></g>';
  }
  function roundTree(x, y, s, c, c2, hi, trunk) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<path d="M-2.5 0 L-1.8 -20 L1.8 -20 L2.5 0Z" fill="' + trunk + '"/>' +
      '<circle cx="0" cy="-30" r="18" fill="' + c + '"/><circle cx="-12" cy="-21" r="12" fill="' + c + '"/>' +
      '<circle cx="12" cy="-22" r="12" fill="' + c2 + '"/><circle cx="5" cy="-17" r="10" fill="' + c2 + '"/>' +
      '<circle cx="-6" cy="-36" r="8" fill="' + hi + '" opacity=".7"/><circle cx="-13" cy="-25" r="4.5" fill="' + hi + '" opacity=".55"/></g>';
  }
  function cypress(x, y, s, c, hi, trunk) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<rect x="-1.6" y="-8" width="3.2" height="8" fill="' + trunk + '"/>' +
      '<path d="M0 -62 C 9 -48 11 -24 9 -12 C 7 -5 -7 -5 -9 -12 C -11 -24 -9 -48 0 -62Z" fill="' + c + '"/>' +
      '<path d="M-2 -54 C 2 -42 1 -26 -3 -14" stroke="' + hi + '" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/></g>';
  }
  function blossomTree(x, y, s, night) {
    var p = night ? '#8C6C88' : '#F4BCC8', p2 = night ? '#735A74' : '#EEA4B5', dot = night ? '#B496AE' : '#FFE3EA';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<path d="M-3 0 C-2 -12 -2 -18 -8 -26 M-2 -14 C2 -20 6 -22 10 -28 M-2.5 0 L-1 -20" stroke="#8A6A55" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="-10" cy="-32" r="15" fill="' + p + '"/><circle cx="9" cy="-33" r="14" fill="' + p2 + '"/>' +
      '<circle cx="0" cy="-43" r="14" fill="' + p + '"/><circle cx="-18" cy="-24" r="8" fill="' + p2 + '"/><circle cx="17" cy="-23" r="8" fill="' + p + '"/>' +
      '<g fill="' + dot + '"><circle cx="-6" cy="-44" r="1.6"/><circle cx="5" cy="-38" r="1.4"/><circle cx="-14" cy="-30" r="1.5"/><circle cx="12" cy="-28" r="1.3"/><circle cx="0" cy="-30" r="1.2"/><circle cx="-2" cy="-50" r="1.1"/></g>' +
      '<g class="petal-fall" fill="' + p2 + '"><ellipse cx="22" cy="-8" rx="1.8" ry="1.1"/><ellipse cx="-24" cy="-4" rx="1.6" ry="1"/></g></g>';
  }
  function bush(x, y, s, c, hi) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><ellipse cx="0" cy="-6" rx="16" ry="9" fill="' + c + '"/>' +
      '<ellipse cx="-8" cy="-9" rx="9" ry="7" fill="' + c + '"/><ellipse cx="7" cy="-11" rx="8" ry="7" fill="' + c + '"/><ellipse cx="-4" cy="-12" rx="4" ry="2.5" fill="' + hi + '" opacity=".6"/></g>';
  }
  // a five-petal blossom on a stem; used in the meadow and on habit tiles
  Art.flowerSVG = function (x, y, color, s, cls, center) {
    center = center || '#F6CF62';
    var petals = '';
    for (var i = 0; i < 5; i++) {
      var a = (i * 72 - 90) * Math.PI / 180;
      petals += '<ellipse cx="' + (Math.cos(a) * 5.2).toFixed(2) + '" cy="' + (Math.sin(a) * 5.2).toFixed(2) + '" rx="4.4" ry="3.6" transform="rotate(' + (i * 72) + ' ' + (Math.cos(a) * 5.2).toFixed(2) + ' ' + (Math.sin(a) * 5.2).toFixed(2) + ')" fill="' + color + '"/>';
    }
    return '<g class="' + (cls || '') + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<g class="sway"><path class="stem" d="M0 0 C -1 -8 2 -16 0 -26" stroke="#5E9461" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<path class="leaf" d="M0.5 -9 C 5 -13 10 -12 11 -9 C 7 -7 3 -7 0.5 -9Z" fill="#78AE73"/>' +
      '<path class="leaf" d="M-0.5 -15 C -5 -19 -9 -18 -10 -15 C -7 -13 -3 -13 -0.5 -15Z" fill="#6FA56B"/>' +
      '<g class="head" transform="translate(0 -27)">' + petals + '<circle r="3" fill="' + center + '"/></g></g></g>';
  };
  function daisy(x, y, s, night) {
    var c = night ? '#9AA6C4' : '#FFFFFF';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0 0 V-8" stroke="' + (night ? '#2E4A52' : '#6FA06C') + '" stroke-width="1.2"/>' +
      '<g transform="translate(0 -9)" fill="' + c + '"><circle cx="0" cy="-2.6" r="1.8"/><circle cx="2.5" cy="-.8" r="1.8"/><circle cx="1.6" cy="2.1" r="1.8"/><circle cx="-1.6" cy="2.1" r="1.8"/><circle cx="-2.5" cy="-.8" r="1.8"/>' +
      '<circle r="1.3" fill="' + (night ? '#C9B26B' : '#F2C24E') + '"/></g></g>';
  }
  function tuft(x, y, c) {
    return '<path d="M' + x + ' ' + y + ' q-2 -7 -5 -9 M' + x + ' ' + y + ' q0 -8 1 -11 M' + x + ' ' + y + ' q3 -6 6 -8" stroke="' + c + '" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
  }

  // patches of lavender and poppies on the near hill
  function wild(night) {
    var out = '', lav = night ? '#5E5C8A' : '#B8A4E3', pop = night ? '#7A4A5A' : '#F08A7E', yel = night ? '#8A8660' : '#F6D36B';
    var spots = [[90, 452], [130, 446], [170, 450], [360, 430], [395, 436], [540, 440], [575, 446], [610, 442], [1110, 418], [1150, 424], [1190, 416], [1240, 420], [700, 452], [1420, 414]];
    spots.forEach(function (p, i) {
      var x = p[0], y = p[1], k = i % 3;
      if (k === 0) out += '<g><path d="M' + x + ' ' + y + ' v-12" stroke="' + (night ? '#2B4B57' : '#6FA06C') + '" stroke-width="1.3"/><ellipse cx="' + x + '" cy="' + (y - 13) + '" rx="2.2" ry="4.2" fill="' + lav + '"/><ellipse cx="' + x + '" cy="' + (y - 19) + '" rx="1.8" ry="3.4" fill="' + lav + '"/><path d="M' + (x + 5) + ' ' + y + ' v-9" stroke="' + (night ? '#2B4B57' : '#6FA06C') + '" stroke-width="1.3"/><ellipse cx="' + (x + 5) + '" cy="' + (y - 11) + '" rx="2" ry="3.8" fill="' + lav + '"/></g>';
      else if (k === 1) out += '<g><path d="M' + x + ' ' + y + ' q1 -6 0 -11" stroke="' + (night ? '#2B4B57' : '#6FA06C') + '" stroke-width="1.3" fill="none"/><circle cx="' + x + '" cy="' + (y - 12) + '" r="3.6" fill="' + pop + '"/><circle cx="' + x + '" cy="' + (y - 12) + '" r="1.1" fill="#3E2E2E"/></g>';
      else out += '<g fill="' + yel + '"><circle cx="' + x + '" cy="' + (y - 6) + '" r="2.4"/><circle cx="' + (x + 6) + '" cy="' + (y - 4) + '" r="2"/><circle cx="' + (x - 5) + '" cy="' + (y - 3) + '" r="1.8"/></g>';
    });
    return out;
  }

  // slots where habit flowers are planted, in the foreground meadow (x, y, scale)
  var SLOTS = [[640, 500, 2.1], [735, 512, 2.3], [560, 514, 1.9], [830, 502, 2.0], [1350, 496, 2.2], [1415, 510, 1.9],
    [1265, 512, 2.1], [910, 514, 2.2], [480, 508, 1.8], [1180, 515, 2.0], [990, 506, 1.9], [400, 514, 1.7]];
  Art.flowerSlots = SLOTS;

  Art.heroFlowers = function (flowers) {
    var out = '';
    (flowers || []).forEach(function (f, i) {
      var s = SLOTS[i % SLOTS.length];
      if (f.done) out += Art.flowerSVG(s[0], s[1], f.color, s[2], 'hf' + (f.fresh ? ' grow' : ''));
      else out += '<g transform="translate(' + s[0] + ' ' + s[1] + ') scale(' + s[2] + ')" class="hf-bud"><path d="M0 0 C -1 -4 1 -7 0 -10" stroke="#6FA06C" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M0 -6 C 3 -9 6 -8 6.5 -6.5 C 4 -5 2 -5 0 -6Z" fill="#7FB37A"/></g>';
    });
    return out;
  };

  Art.meadow = function (o) {
    var phase = o.phase || 'day', c = PH[phase], night = phase === 'night', id = uid('m');
    var s = [];
    s.push('<svg class="scene meadow-scene phase-' + phase + '" viewBox="0 0 1440 520" preserveAspectRatio="xMaxYMax slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="An illustrated meadow with a little house, trees and a hot-air balloon">');
    s.push('<defs>' +
      '<linearGradient id="' + id + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.sky[0] + '"/><stop offset=".55" stop-color="' + c.sky[1] + '"/><stop offset="1" stop-color="' + c.sky[2] + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'glow"><stop offset="0" stop-color="' + (night ? '#FFF6DA' : '#FFF8E6') + '" stop-opacity=".9"/><stop offset=".35" stop-color="' + (night ? '#C9D2F0' : '#FFE9B8') + '" stop-opacity=".35"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + 'near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.hi + '"/><stop offset=".25" stop-color="' + c.near + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.near + '"/><stop offset=".3" stop-color="' + c.fg + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.haze + '" stop-opacity="0"/><stop offset="1" stop-color="' + c.haze + '" stop-opacity=".75"/></linearGradient>' +
      '<pattern id="' + id + 'rows" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><rect width="9" height="9" fill="' + c.mid + '"/><rect width="4" height="9" fill="' + c.hi + '" opacity=".45"/></pattern>' +
      '<radialGradient id="' + id + 'win"><stop offset="0" stop-color="#FFD786" stop-opacity=".45"/><stop offset="1" stop-color="#FFD786" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + id + 'env"><path d="M0 -62 C 40 -62 54 -30 46 -4 C 38 22 15 34 8 44 L -8 44 C -15 34 -38 22 -46 -4 C -54 -30 -40 -62 0 -62Z"/></clipPath>' +
      '</defs>');
    s.push('<rect width="1440" height="520" fill="url(#' + id + 'sky)"/>');

    // stars and moon, or the sun
    if (night) {
      var st = '';
      var pts = [[90, 40], [210, 90], [330, 30], [470, 70], [560, 25], [650, 110], [760, 50], [840, 120], [930, 35], [1010, 90], [1090, 30], [1290, 60], [1380, 120], [1330, 190], [1050, 170], [720, 160], [400, 140], [140, 150], [260, 200], [880, 200], [1180, 210], [590, 190]];
      pts.forEach(function (p, i) { st += '<circle class="twinkle" style="animation-delay:' + (-i * 0.73).toFixed(2) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 === 0 ? 1.8 : 1.1) + '" fill="#FFF7E0"/>'; });
      s.push('<g>' + st + '</g>');
      s.push('<circle cx="1180" cy="105" r="120" fill="url(#' + id + 'glow)"/>');
      s.push('<g transform="translate(1180 105)"><circle r="36" fill="#FBF3DC"/><circle cx="-10" cy="-6" r="6" fill="#EDE3C6"/><circle cx="9" cy="10" r="4.5" fill="#EDE3C6"/><circle cx="12" cy="-12" r="3" fill="#EDE3C6"/></g>');
    } else {
      var sun = { dawn: [1260, 262, 40, '#FFD9B8'], day: [1185, 108, 40, '#FFF1C9'], golden: [1110, 240, 52, '#FFC98A'] }[phase];
      if (o.compact && phase === 'day') sun = [1240, 236, 30, '#FFF1C9'];
      s.push('<circle cx="' + sun[0] + '" cy="' + sun[1] + '" r="' + (sun[2] * 4.2) + '" fill="url(#' + id + 'glow)"/>');
      s.push('<circle class="sun" cx="' + sun[0] + '" cy="' + sun[1] + '" r="' + sun[2] + '" fill="' + sun[3] + '"/>');
    }

    // clouds drift across the whole sky
    var cl = [[0, 90, 1, -20], [0, 160, .7, -80], [0, 60, .55, -140], [0, 210, .85, -190]];
    cl.forEach(function (k, i) {
      s.push('<g class="cloud" style="animation-duration:' + (170 + i * 40) + 's;animation-delay:' + k[3] * (1 + i * .5) + 's">' + cloud(0, k[1], k[2], c.cloud, night ? .35 : .9) + '</g>');
    });

    // birds
    if (!night) s.push('<g class="birds" stroke="' + (phase === 'golden' ? '#6E5A49' : '#55657A') + '" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"><path d="M760 120 q6 -6 12 0 q6 -6 12 0"/><path d="M800 100 q4 -4 8 0 q4 -4 8 0"/><path d="M735 96 q3 -3 6 0 q3 -3 6 0"/></g>');

    // far hills with haze
    s.push('<path d="M0 312 C 160 262 330 262 520 292 C 700 318 820 250 1010 262 C 1180 272 1300 240 1440 258 L1440 520 L0 520Z" fill="' + c.far2 + '"/>');
    s.push('<path d="M0 330 C 200 300 360 296 560 318 C 760 340 900 290 1120 300 C 1260 306 1360 296 1440 300 L1440 520 L0 520Z" fill="' + c.far + '"/>');
    s.push('<rect y="250" width="1440" height="120" fill="url(#' + id + 'haze)"/>');

    // balloon, floating above the far hills
    var bal = '<g class="balloon"><g transform="' + (o.compact ? 'translate(1350 205) scale(.62)' : 'translate(915 150) scale(.92)') + '">' +
      '<path d="M0 -62 C 40 -62 54 -30 46 -4 C 38 22 15 34 8 44 L -8 44 C -15 34 -38 22 -46 -4 C -54 -30 -40 -62 0 -62Z" fill="' + (night ? '#8E6A86' : '#F29E8E') + '"/>' +
      '<g clip-path="url(#' + id + 'env)"><path d="M0 -62 C -18 -40 -18 20 -6 44 L 6 44 C 18 20 18 -40 0 -62Z" fill="' + (night ? '#B9A7B8' : '#FFF0DC') + '"/>' +
      '<path d="M-30 -60 C -46 -30 -40 10 -16 44 L -26 44 C -54 10 -56 -40 -30 -60Z" fill="' + (night ? '#7A7FA8' : '#C6B6EA') + '"/>' +
      '<path d="M30 -60 C 46 -30 40 10 16 44 L 26 44 C 54 10 56 -40 30 -60Z" fill="' + (night ? '#7A7FA8' : '#C6B6EA') + '"/>' +
      '<ellipse cx="-16" cy="-34" rx="7" ry="16" fill="#FFFFFF" opacity=".25" transform="rotate(18 -16 -34)"/></g>' +
      '<path d="M-8 44 L-7 58 M8 44 L7 58 M-2 45 L-2 58 M2 45 L2 58" stroke="' + (night ? '#6A6060' : '#8E6E58') + '" stroke-width="1.1"/>' +
      '<rect x="-8.5" y="57" width="17" height="11" rx="2.5" fill="' + (night ? '#5D4A40' : '#B98059') + '"/><path d="M-8.5 61 H8.5" stroke="' + (night ? '#4A3B33' : '#9C6846') + '" stroke-width="1"/></g></g>';
    s.push(bal);

    // mid hill with fields, trees and the house
    s.push('<path d="M0 372 C 160 330 330 336 500 360 C 650 380 760 336 930 328 C 1060 322 1160 340 1260 334 C 1340 330 1400 322 1440 318 L1440 520 L0 520Z" fill="' + c.mid + '"/>');
    s.push('<path d="M150 352 C 230 340 300 340 370 352 L 340 372 C 280 364 220 364 170 372Z" fill="url(#' + id + 'rows)" opacity=".8"/>');
    s.push('<path d="M1210 338 C 1270 332 1330 328 1400 322 L 1410 340 C 1340 346 1280 350 1225 354Z" fill="url(#' + id + 'rows)" opacity=".7"/>');
    s.push(cypress(860, 336, .62, c.tree2, c.hi, c.trunk) + cypress(878, 336, .5, c.tree, c.hi, c.trunk));
    s.push(roundTree(1180, 340, .62, c.tree, c.tree2, c.hi, c.trunk) + roundTree(1215, 338, .5, c.tree2, c.tree, c.hi, c.trunk));
    s.push(roundTree(420, 362, .55, c.tree, c.tree2, c.hi, c.trunk) + cypress(445, 360, .45, c.tree2, c.hi, c.trunk) + roundTree(80, 360, .6, c.tree2, c.tree, c.hi, c.trunk));

    // house
    var win = c.win;
    s.push('<g transform="translate(1012 290)">' +
      (night ? '<circle cx="34" cy="20" r="56" fill="url(#' + id + 'win)"/>' : '') +
      '<g class="smoke" fill="' + (night ? '#8A93B5' : '#FFFFFF') + '" opacity=".75"><circle cx="54" cy="-34" r="4"/><circle cx="58" cy="-44" r="5"/><circle cx="55" cy="-56" r="6"/></g>' +
      '<rect x="50" y="-26" width="9" height="16" fill="' + c.roofD + '"/>' +
      '<rect x="0" y="0" width="68" height="42" rx="2" fill="' + c.wall + '"/>' +
      '<rect x="0" y="0" width="68" height="5" fill="#000" opacity=".06"/>' +
      '<path d="M-7 3 L34 -28 L75 3 Z" fill="' + c.roof + '"/><path d="M34 -28 L75 3 L68 3 L34 -22Z" fill="' + c.roofD + '" opacity=".55"/>' +
      '<rect x="28" y="19" width="13" height="23" rx="6.5" fill="' + c.door + '"/><circle cx="38" cy="31" r="1" fill="#F6D98E"/>' +
      '<rect x="8" y="13" width="13" height="12" rx="2" fill="' + win + '"/><path d="M14.5 13 V25 M8 19 H21" stroke="' + c.wall + '" stroke-width="1.4"/>' +
      '<rect x="48" y="13" width="13" height="12" rx="2" fill="' + win + '"/><path d="M54.5 13 V25 M48 19 H61" stroke="' + c.wall + '" stroke-width="1.4"/>' +
      '<path d="M27 -6 a7 7 0 0 1 14 0 v4 h-14z" fill="' + win + '"/>' +
      '</g>');
    // fence
    var fence = '<g stroke="' + (night ? '#56656F' : '#F3E6D2') + '" stroke-width="2.2" stroke-linecap="round">';
    for (var fx = 940; fx <= 1004; fx += 9) fence += '<path d="M' + fx + ' 334 V' + (322 + (fx % 2)) + '"/>';
    fence += '<path d="M938 326 H1006 M938 331 H1006" stroke-width="1.4"/></g>';
    s.push(fence);
    s.push(blossomTree(1104, 336, .85, night));
    s.push(bush(1000, 337, .7, c.tree, c.hi) + bush(1088, 338, .6, c.tree2, c.hi));

    // near hill and path
    s.push('<path d="M0 432 C 180 396 360 392 560 414 C 760 436 900 402 1060 392 C 1220 384 1340 396 1440 384 L1440 520 L0 520Z" fill="url(#' + id + 'near)"/>');
    s.push('<path d="M760 520 C 860 470 960 440 1010 400 C 1030 384 1040 360 1044 332 L1050 332 C 1052 360 1050 388 1036 408 C 1000 456 930 492 880 520Z" fill="' + c.path + '" opacity=".95"/>');
    s.push(roundTree(250, 424, .95, c.tree, c.tree2, c.hi, c.trunk) + roundTree(300, 420, .7, c.tree2, c.tree, c.hi, c.trunk) + cypress(1300, 400, .9, c.tree2, c.hi, c.trunk) + cypress(1322, 402, .7, c.tree, c.hi, c.trunk));
    s.push(bush(150, 440, 1, c.tree2, c.hi) + bush(1380, 404, .9, c.tree, c.hi));
    s.push(wild(night));

    // foreground
    s.push('<path d="M0 486 C 220 462 420 468 640 482 C 820 494 1020 470 1220 468 C 1320 467 1400 472 1440 476 L1440 520 L0 520Z" fill="url(#' + id + 'fg)"/>');
    var tufts = '', ds = '';
    for (var i = 0; i < 46; i++) {
      var tx = (i * 97.3) % 1440, ty = 490 + ((i * 37) % 26);
      tufts += tuft(tx.toFixed(0), ty, night ? '#2B4B57' : c.hi);
      if (i % 3 === 0) ds += daisy(((i * 151.7) % 1440).toFixed(0), 496 + ((i * 13) % 20), .9 + (i % 4) * .1, night);
    }
    s.push(tufts + ds);
    s.push('<g class="hero-flowers">' + Art.heroFlowers(o.flowers) + '</g>');

    // fireflies at night, a butterfly by day
    if (night) {
      var ff = '';
      [[300, 440], [520, 470], [760, 430], [1120, 450], [1260, 420], [640, 400], [980, 470], [180, 470]].forEach(function (p, i) {
        ff += '<circle class="firefly" style="animation-delay:' + (-i * 1.3) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="#FFE9A3"/>';
      });
      s.push(ff);
    } else {
      s.push('<g class="butterfly"><g transform="translate(700 440)"><path d="M0 0 C -6 -8 -12 -6 -10 0 C -12 6 -5 6 0 0 C 5 6 12 6 10 0 C 12 -6 6 -8 0 0Z" fill="#F7C3CF"/><path d="M0 -4 V4" stroke="#6E5A62" stroke-width="1.2"/></g></g>');
    }
    s.push('</svg>');
    return s.join('');
  };

  // ---------- small vision-board scenes (300x230) ----------
  var SC = {};
  SC.sea = function (id) {
    return '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7C9B5"/><stop offset="1" stop-color="#FCE8D2"/></linearGradient><linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FB4C9"/><stop offset="1" stop-color="#4F8FAE"/></linearGradient></defs>' +
      '<rect width="300" height="230" fill="url(#' + id + 'a)"/><circle cx="200" cy="120" r="34" fill="#FFE2B0"/>' +
      '<rect y="128" width="300" height="102" fill="url(#' + id + 'b)"/><path d="M160 140 h80 M175 150 h50 M185 160 h30" stroke="#FFE2B0" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M0 200 C 60 180 140 186 300 172 V230 H0Z" fill="#F2DDBA"/><path d="M78 126 L78 86 L100 124Z" fill="#FFFFFF"/><path d="M76 92 L76 124 L60 124Z" fill="#F4E4D0"/><path d="M58 126 H104 L98 134 H64Z" fill="#B76E5A"/>' +
      '<path d="M30 60 q6 -6 12 0 q6 -6 12 0" stroke="#9A7466" stroke-width="2" fill="none" stroke-linecap="round"/>';
  };
  SC.mountains = function (id) {
    return '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD7EE"/><stop offset="1" stop-color="#EEF3F3"/></linearGradient></defs>' +
      '<rect width="300" height="230" fill="url(#' + id + 'a)"/>' + cloud(70, 50, .45, '#FFFFFF', .9) +
      '<path d="M-10 170 L80 60 L130 120 L180 50 L310 170Z" fill="#8FA7C7"/><path d="M80 60 L98 82 L86 80 L74 90 L66 78Z M180 50 L204 80 L190 76 L176 88 L164 72Z" fill="#FFFFFF"/>' +
      '<path d="M-10 190 C 60 160 120 170 180 160 C 230 152 270 160 310 150 V230 H-10Z" fill="#7FB07E"/><path d="M0 200 H300 V230 H0Z" fill="#7DB2C9"/><path d="M40 212 h60 M150 216 h80" stroke="#BFE0EA" stroke-width="2.5" stroke-linecap="round"/>' +
      cypress(240, 190, .5, '#4E8A58', '#86BC80', '#7A5A46') + cypress(256, 192, .4, '#5F9C66', '#86BC80', '#7A5A46');
  };
  SC.city = function (id) {
    var w = '', b = [[20, 120, 40], [64, 90, 36], [104, 130, 30], [138, 70, 44], [186, 110, 34], [224, 84, 40], [268, 126, 30]];
    var s = '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#36406E"/><stop offset=".6" stop-color="#B57A9A"/><stop offset="1" stop-color="#F4B69A"/></linearGradient></defs><rect width="300" height="230" fill="url(#' + id + 'a)"/><circle cx="230" cy="60" r="14" fill="#FDF1D8"/>';
    b.forEach(function (k, i) {
      s += '<rect x="' + k[0] + '" y="' + k[1] + '" width="' + k[2] + '" height="' + (230 - k[1]) + '" fill="' + (i % 2 ? '#2D3458' : '#3A4170') + '"/>';
      for (var y = k[1] + 10; y < 200; y += 14) for (var x = k[0] + 6; x < k[0] + k[2] - 6; x += 10) if ((x * 7 + y * 3 + i) % 5 < 2) w += '<rect x="' + x + '" y="' + y + '" width="5" height="6" fill="#FFD786" opacity=".9"/>';
    });
    return s + w + '<path d="M0 214 H300 V230 H0Z" fill="#232944"/>';
  };
  SC.garden = function (id) {
    var f = '';
    var cols = ['#F29E8E', '#C6B6EA', '#F7C3CF', '#FFD98A', '#9CC8E8', '#F29E8E', '#C6B6EA'];
    for (var i = 0; i < 9; i++) f += Art.flowerSVG(24 + i * 32, 200 - (i % 2) * 8, cols[i % cols.length], 1.6 + (i % 3) * .2, '');
    return '<rect width="300" height="230" fill="#DCEBF2"/><circle cx="240" cy="54" r="24" fill="#FFF1C9"/>' + cloud(90, 60, .4, '#FFFFFF', 1) +
      '<path d="M0 160 C 80 140 200 150 300 136 V230 H0Z" fill="#A6CC9F"/><path d="M0 190 C 100 176 200 186 300 178 V230 H0Z" fill="#86B880"/>' + f;
  };
  SC.books = function (id) {
    return '<rect width="300" height="230" fill="#F3E6D6"/><rect x="0" y="176" width="300" height="54" fill="#C99A72"/><rect x="0" y="176" width="300" height="5" fill="#B5845C"/>' +
      '<rect x="40" y="150" width="130" height="26" rx="3" fill="#7D9BC4"/><rect x="50" y="126" width="116" height="24" rx="3" fill="#E8A3B1"/><rect x="36" y="104" width="124" height="22" rx="3" fill="#9CBF91"/><rect x="56" y="84" width="100" height="20" rx="3" fill="#E9C77B"/>' +
      '<path d="M48 160 h90 M60 136 h70 M48 114 h80" stroke="#FFFFFF" stroke-width="2" opacity=".55"/>' +
      '<path d="M200 128 h46 v34 a16 16 0 0 1 -16 14 h-14 a16 16 0 0 1 -16 -14z" fill="#FFFFFF"/><path d="M246 136 h8 a9 9 0 0 1 0 18 h-8" stroke="#FFFFFF" stroke-width="5" fill="none"/>' +
      '<path d="M214 116 c-4 -6 4 -10 0 -18 M230 116 c-4 -6 4 -10 0 -18" stroke="#C7AFA0" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M250 40 L250 80 M236 56 C 246 54 250 60 250 66 M264 50 C 256 50 250 56 250 62" stroke="#6E9C72" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="238" y="80" width="24" height="22" rx="4" fill="#C77B62"/>';
  };
  SC.path = function (id) {
    return '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCE3C8"/><stop offset="1" stop-color="#F8EEDC"/></linearGradient></defs>' +
      '<rect width="300" height="230" fill="url(#' + id + 'a)"/><circle cx="150" cy="96" r="30" fill="#FFD3A0"/>' +
      '<path d="M0 120 C 80 100 200 110 300 100 V230 H0Z" fill="#B9C98E"/><path d="M0 150 C 90 130 200 140 300 128 V230 H0Z" fill="#9DBA78"/>' +
      '<path d="M120 230 C 130 190 150 150 148 116 L152 116 C 158 150 190 190 210 230Z" fill="#F5DDB4"/>' +
      roundTree(60, 150, 1.1, '#6F9A58', '#5C8549', '#A9C27A', '#7C5C45') + roundTree(250, 146, 1.2, '#5C8549', '#6F9A58', '#A9C27A', '#7C5C45') + cypress(96, 140, .8, '#5C8549', '#A9C27A', '#7C5C45');
  };
  SC.home = function (id) {
    return '<rect width="300" height="230" fill="#E9E1F3"/><circle cx="60" cy="60" r="22" fill="#FFF1D8"/>' + cloud(210, 60, .5, '#FFFFFF', .9) +
      '<path d="M0 170 C 100 150 200 160 300 150 V230 H0Z" fill="#A9C79F"/>' +
      '<g transform="translate(112 100)"><rect x="0" y="0" width="80" height="60" rx="2" fill="#FCF5E8"/><path d="M-10 4 L40 -36 L90 4Z" fill="#D45F4E"/><rect x="62" y="-34" width="10" height="20" fill="#AE4A3F"/><rect x="32" y="28" width="16" height="32" rx="8" fill="#8D5E4A"/><rect x="8" y="18" width="16" height="14" rx="2" fill="#FFD786"/><rect x="56" y="18" width="16" height="14" rx="2" fill="#FFD786"/></g>' +
      '<g fill="#FFFFFF" opacity=".8"><circle cx="178" cy="50" r="5"/><circle cx="183" cy="38" r="6"/><circle cx="180" cy="24" r="7"/></g>' + blossomTree(240, 172, 1, false) + bush(80, 170, 1.3, '#6FA56B', '#9CCB91');
  };
  SC.flight = function (id) {
    return '<rect width="300" height="230" fill="#E2E6EE"/><rect x="60" y="20" width="180" height="190" rx="80" fill="#C9CFDA"/>' +
      '<defs><clipPath id="' + id + 'w"><rect x="76" y="36" width="148" height="158" rx="70"/></clipPath><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FB8E3"/><stop offset="1" stop-color="#F8D9C4"/></linearGradient></defs>' +
      '<g clip-path="url(#' + id + 'w)"><rect x="70" y="30" width="160" height="170" fill="url(#' + id + 'a)"/>' + cloud(120, 150, .6, '#FFFFFF', 1) + cloud(200, 170, .7, '#FFFFFF', .95) + cloud(150, 110, .35, '#FFFFFF', .8) +
      '<path d="M224 120 L120 146 L118 152 L224 140Z" fill="#F4F4F6"/><path d="M130 146 l-8 -10 h6 l10 9z" fill="#D45F4E"/></g>';
  };
  SC.plant = function (id) {
    return '<rect width="300" height="230" fill="#F4EBDD"/><rect x="0" y="0" width="300" height="150" fill="#EFE3D0"/><path d="M200 0 V150" stroke="#E5D6BE" stroke-width="40"/>' +
      '<path d="M150 170 C 150 120 140 90 110 60 M150 140 C 160 100 190 80 220 70 M150 160 C 130 130 100 120 76 120 M150 150 C 170 130 196 126 214 130" stroke="#5E8C63" stroke-width="3" fill="none"/>' +
      '<path d="M110 60 C 80 50 70 70 86 86 C 100 96 114 80 110 60Z M220 70 C 236 48 260 60 250 80 C 240 96 222 88 220 70Z M76 120 C 50 110 44 136 64 144 C 80 148 86 132 76 120Z M214 130 C 234 116 254 134 240 148 C 226 158 210 146 214 130Z" fill="#7FB37A"/>' +
      '<path d="M120 168 h60 l-8 46 h-44z" fill="#D98C6E"/><rect x="114" y="162" width="72" height="12" rx="3" fill="#C77B62"/><rect x="0" y="214" width="300" height="16" fill="#C99A72"/>';
  };
  SC.moon = function (id) {
    var st = '';
    [[30, 30], [80, 60], [140, 20], [250, 40], [270, 90], [190, 70], [40, 100], [110, 96]].forEach(function (p) { st += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.4" fill="#FFF7E0"/>'; });
    return '<rect width="300" height="230" fill="#26305A"/>' + st + '<circle cx="200" cy="80" r="28" fill="#FBF3DC"/><circle cx="190" cy="74" r="5" fill="#EDE3C6"/>' +
      '<path d="M0 150 C 80 136 160 146 300 132 V230 H0Z" fill="#2E3B66"/><rect y="160" width="300" height="70" fill="#1E2748"/><path d="M180 172 h40 M190 184 h22 M196 196 h12" stroke="#FBF3DC" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>';
  };
  SC.cafe = function (id) {
    return '<rect width="300" height="230" fill="#F6DDD3"/><rect x="0" y="150" width="300" height="80" fill="#B98059"/><rect x="0" y="150" width="300" height="6" fill="#A46B47"/>' +
      '<path d="M110 100 h70 v40 a24 24 0 0 1 -24 22 h-22 a24 24 0 0 1 -24 -22z" fill="#FFFFFF"/><path d="M180 112 h10 a12 12 0 0 1 0 24 h-10" stroke="#FFFFFF" stroke-width="7" fill="none"/>' +
      '<ellipse cx="145" cy="104" rx="30" ry="5" fill="#8A5A3E"/><path d="M136 104 c4 -3 14 -3 18 0" stroke="#F3E0C8" stroke-width="2" fill="none"/><ellipse cx="148" cy="166" rx="58" ry="8" fill="#FFFFFF" opacity=".9"/>' +
      '<path d="M130 86 c-6 -8 6 -12 0 -22 M150 86 c-6 -8 6 -12 0 -22 M170 86 c-6 -8 6 -12 0 -22" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>' +
      '<rect x="220" y="120" width="40" height="30" rx="3" fill="#E8A3B1"/><rect x="224" y="112" width="34" height="8" rx="2" fill="#9CBF91"/>';
  };
  SC.run = function (id) {
    return '<rect width="300" height="230" fill="#DDEBF2"/><circle cx="60" cy="56" r="22" fill="#FFF1C9"/>' + cloud(200, 50, .5, '#FFFFFF', 1) +
      '<path d="M0 140 C 100 120 200 130 300 116 V230 H0Z" fill="#A6CC9F"/><path d="M-20 230 C 60 180 180 170 320 150 L320 170 C 190 186 90 200 40 230Z" fill="#E7B796"/>' +
      '<path d="M40 222 C 100 192 200 178 300 166" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="8 10" fill="none"/>' +
      roundTree(240, 130, .9, '#5F9C66', '#4E8A58', '#8FC38A', '#8A6A55') + roundTree(40, 142, .8, '#4E8A58', '#5F9C66', '#8FC38A', '#8A6A55') +
      '<path d="M120 150 l70 -10" stroke="#D45F4E" stroke-width="3"/><path d="M120 128 V160 M190 118 V150" stroke="#8A6A55" stroke-width="3"/>';
  };
  SC.desert = function (id) {
    return '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6C9A6"/><stop offset="1" stop-color="#FBE7CB"/></linearGradient></defs>' +
      '<rect width="300" height="230" fill="url(#' + id + 'a)"/><circle cx="90" cy="96" r="30" fill="#FFF0CF"/>' +
      '<path d="M-10 150 C 60 120 120 130 170 146 C 220 126 270 124 310 140 V230 H-10Z" fill="#E9B385"/><path d="M-10 180 C 80 156 180 170 310 160 V230 H-10Z" fill="#DE9E6E"/>' +
      '<path d="M-10 206 C 100 192 200 200 310 194 V230 H-10Z" fill="#CF8A5C"/>' +
      '<g fill="#7E9A5A"><rect x="226" y="140" width="9" height="44" rx="4.5"/><path d="M226 160 h-10 a5 5 0 0 1 -5 -5 v-12 a4 4 0 0 1 8 0 v9 h7z"/><path d="M235 152 h9 v-10 a4 4 0 0 1 8 0 v13 a5 5 0 0 1 -5 5 h-12z"/></g>' +
      '<path d="M40 70 q5 -5 10 0 q5 -5 10 0" stroke="#9A7466" stroke-width="2" fill="none" stroke-linecap="round"/>';
  };
  SC.snow = function (id) {
    var fl = ''; [[30, 40], [80, 70], [140, 30], [200, 60], [260, 34], [110, 110], [230, 104], [50, 120]].forEach(function (p) { fl += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2" fill="#FFFFFF" opacity=".9"/>'; });
    return '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9DB6D8"/><stop offset="1" stop-color="#E4ECF5"/></linearGradient></defs>' +
      '<rect width="300" height="230" fill="url(#' + id + 'a)"/>' + fl +
      '<path d="M-10 160 L70 70 L120 120 L170 60 L310 170Z" fill="#F4F7FB"/><path d="M70 70 L90 94 L60 120Z M170 60 L196 92 L150 126Z" fill="#D5E0EE"/>' +
      '<path d="M-10 180 C 80 160 200 170 310 160 V230 H-10Z" fill="#FFFFFF"/>' +
      cypress(60, 196, .7, '#4E7A6A', '#7FA79A', '#6B5446') + cypress(80, 200, .55, '#5E8A78', '#7FA79A', '#6B5446') + cypress(250, 190, .75, '#4E7A6A', '#7FA79A', '#6B5446') +
      '<g transform="translate(150 168)"><rect x="0" y="0" width="40" height="28" fill="#B9775A"/><path d="M-6 2 L20 -18 L46 2Z" fill="#FFFFFF"/><rect x="15" y="12" width="10" height="16" fill="#6E4636"/><rect x="4" y="8" width="8" height="7" fill="#FFD786"/><rect x="29" y="8" width="8" height="7" fill="#FFD786"/></g>';
  };
  Art.sceneNames = Object.keys(SC);
  Art.scene = function (name) {
    var f = SC[name] || SC.garden, id = uid('s');
    return '<svg class="vscene" viewBox="0 0 300 230" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + f(id) + '</svg>';
  };

  // ---------- small objects ----------
  Art.glass = function () {
    var id = uid('g');
    return '<svg class="glass" viewBox="0 0 90 150" aria-hidden="true">' +
      '<defs><clipPath id="' + id + 'c"><path d="M14 12 L76 12 L68 138 Q67 144 61 144 L29 144 Q23 144 22 138Z"/></clipPath>' +
      '<linearGradient id="' + id + 'w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--water-top, #A7D3EE)"/><stop offset="1" stop-color="var(--water-bottom, #6EAED8)"/></linearGradient></defs>' +
      '<g clip-path="url(#' + id + 'c)"><g class="water-level" style="transform: translateY(var(--level-y, 130px))">' +
      '<path class="wave" d="M-60 4 Q -45 -2 -30 4 T 0 4 T 30 4 T 60 4 T 90 4 T 120 4 T 150 4 V160 H-60Z" fill="url(#' + id + 'w)"/>' +
      '<g class="bubbles" fill="#FFFFFF" opacity=".55"><circle cx="34" cy="30" r="1.8"/><circle cx="52" cy="50" r="1.4"/><circle cx="42" cy="74" r="2"/></g></g></g>' +
      '<path d="M14 12 L76 12 L68 138 Q67 144 61 144 L29 144 Q23 144 22 138Z" fill="none" stroke="var(--glass-line, #9FB7C6)" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M22 22 L28 124" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity=".7"/></svg>';
  };
  Art.jar = function () {
    var id = uid('j'), coins = '';
    for (var r = 0; r < 9; r++) for (var c = 0; c < 4; c++) {
      var x = 34 + c * 20 + (r % 2) * 10, y = 186 - r * 13;
      coins += '<ellipse cx="' + x + '" cy="' + y + '" rx="10" ry="5" fill="' + ((r + c) % 3 ? '#F1C66A' : '#E7B556') + '" stroke="#C99A3E" stroke-width="1"/>';
    }
    return '<svg class="jar" viewBox="0 0 140 210" aria-hidden="true"><defs><clipPath id="' + id + 'c"><path d="M30 44 Q22 56 22 76 V180 Q22 198 40 198 H100 Q118 198 118 180 V76 Q118 56 110 44Z"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + 'c)"><g class="jar-fill" style="transform: translateY(var(--jar-y, 160px))">' + '<g transform="translate(0 -0)">' + coins + '</g></g></g>' +
      '<path d="M30 44 Q22 56 22 76 V180 Q22 198 40 198 H100 Q118 198 118 180 V76 Q118 56 110 44Z" fill="rgba(255,255,255,.18)" stroke="var(--jar-line, #9DB4B8)" stroke-width="3"/>' +
      '<rect x="34" y="24" width="72" height="22" rx="6" fill="var(--jar-lid, #C9A27A)"/><path d="M38 31 H102 M38 38 H102" stroke="#FFFFFF" stroke-width="1.5" opacity=".4"/>' +
      '<path d="M32 80 V170" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>';
  };
  // mood faces 1..5
  Art.face = function (n) {
    var mouths = ['M9 17 Q12 13.6 15 17', 'M9 16.2 Q12 14.8 15 16.2', 'M9 15.6 H15', 'M8.8 14.6 Q12 17.6 15.2 14.6', 'M8.4 13.8 Q12 19 15.6 13.8 Z'];
    var brows = n === 1 ? '<path d="M7.8 9.2 Q9 8.2 10.4 8.6 M16.2 9.2 Q15 8.2 13.6 8.6" />' : '';
    var cheeks = n >= 4 ? '<circle cx="7.4" cy="13.6" r="1.3" fill="var(--cheek,#F3A8B5)" stroke="none" opacity=".7"/><circle cx="16.6" cy="13.6" r="1.3" fill="var(--cheek,#F3A8B5)" stroke="none" opacity=".7"/>' : '';
    var eyes = n === 5 ? '<path d="M8.4 11 Q9.6 9.6 10.8 11 M13.2 11 Q14.4 9.6 15.6 11"/>' : '<circle cx="9.6" cy="11" r=".95" fill="currentColor"/><circle cx="14.4" cy="11" r=".95" fill="currentColor"/>';
    return '<svg class="face" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9.4" fill="var(--face-fill)" />' + brows + eyes + cheeks + '<path d="' + mouths[n - 1] + '"' + (n === 5 ? ' fill="currentColor" fill-opacity=".15"' : '') + '/></svg>';
  };
  // a flower that grows on a habit tile (stages via CSS)
  Art.tileFlower = function (color) {
    return '<svg class="tile-flower" viewBox="-20 -44 40 48" aria-hidden="true">' + Art.flowerSVG(0, 0, color, 1.25, 'tf') +
      '<g class="tf-sprout"><path d="M0 0 C -1 -4 1 -7 0 -10" stroke="#6FA06C" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M0 -6 C 4 -10 8 -9 8.5 -7 C 5 -5 2 -5 0 -6Z" fill="#7FB37A"/><path d="M0 -7 C -3.5 -10 -7 -9.5 -7.5 -8 C -5 -6 -2 -6 0 -7Z" fill="#8DBF86"/></g></svg>';
  };
  // ink doodles for the paper notebook theme
  Art.inkSprig = function () {
    return '<svg class="ink-sprig" viewBox="0 0 120 160" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">' +
      '<path d="M60 156 C 58 120 62 80 56 30"/><path d="M58 120 C 40 112 30 100 28 86 C 44 88 56 100 58 120Z"/><path d="M59 96 C 78 90 88 76 90 62 C 74 66 62 78 59 96Z"/>' +
      '<path d="M57 70 C 44 62 38 50 38 40 C 50 44 56 54 57 70Z"/><path d="M57 44 C 66 36 70 26 70 18 C 62 22 58 32 57 44Z"/>' +
      '<circle cx="56" cy="24" r="5"/><path d="M56 19 C 54 12 58 8 62 10 C 66 13 62 18 58 20 M61 23 C 68 22 70 27 67 30 C 63 32 60 28 60 26 M52 27 C 46 30 43 26 45 23 C 47 20 52 21 53 22"/></svg>';
  };
  Art.inkSun = function (night) {
    if (night) return '<svg class="ink-sun" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M33 31 A12 12 0 0 1 19 13 A13 13 0 1 0 33 31Z"/><path d="M36 10 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z M40 24 l.6 1.6 1.6.6 -1.6.6 -.6 1.6 -.6 -1.6 -1.6 -.6 1.6 -.6z"/></svg>';
    return '<svg class="ink-sun" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M11 37l4-4M33 15l4-4"/></svg>';
  };
  window.YearPlannerArt = Art;
})();
