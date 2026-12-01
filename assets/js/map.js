/* CELASA — stylised map of the Cali-Baja / Arizona region, drawn from approximate coordinates. */
(function () {
  var LON0 = -119.1, LON1 = -111.3, LAT0 = 30.85, LAT1 = 35.12, W = 1000, H = 650;
  function P(lon, lat) {
    return [((lon - LON0) / (LON1 - LON0)) * W, ((LAT1 - lat) / (LAT1 - LAT0)) * H];
  }
  function pts(list) { return list.map(function (p) { return P(p[0], p[1]); }); }
  function f(n) { return Math.round(n * 10) / 10; }
  // Catmull-Rom -> cubic bezier for smooth organic lines
  function smooth(ps, closed) {
    if (ps.length < 3) return 'M' + ps.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join('L');
    var d = 'M' + f(ps[0][0]) + ',' + f(ps[0][1]);
    var n = ps.length;
    for (var i = 0; i < (closed ? n : n - 1); i++) {
      var p0 = ps[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)];
      var p1 = ps[i];
      var p2 = ps[closed ? (i + 1) % n : i + 1];
      var p3 = ps[closed ? (i + 2) % n : Math.min(i + 2, n - 1)];
      var t = 0.18;
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) * t) + ',' + f(p1[1] + (p2[1] - p0[1]) * t) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) * t) + ',' + f(p2[1] - (p3[1] - p1[1]) * t) + ' ' + f(p2[0]) + ',' + f(p2[1]);
    }
    return d + (closed ? 'Z' : '');
  }

  var coast = [[-120.66, 35.2], [-120.62, 34.9], [-120.6, 34.6], [-120.47, 34.45], [-120.0, 34.46], [-119.7, 34.4], [-119.3, 34.27], [-119.0, 34.08], [-118.8, 34.02], [-118.52, 34.03], [-118.42, 33.9], [-118.4, 33.78], [-118.3, 33.71], [-118.2, 33.76], [-118.0, 33.66], [-117.88, 33.6], [-117.7, 33.46], [-117.5, 33.33], [-117.33, 33.15], [-117.27, 32.95], [-117.25, 32.84], [-117.22, 32.72], [-117.12, 32.53], [-117.05, 32.35], [-116.95, 32.15], [-116.75, 32.0], [-116.62, 31.86], [-116.7, 31.72], [-116.6, 31.5], [-116.4, 31.2], [-116.3, 30.95], [-116.05, 30.55], [-115.95, 30.3], [-115.9, 30.1]];
  var pacific = coast.concat([[-120.8, 30.1]]);
  var gulf = [[-114.75, 31.82], [-114.9, 31.6], [-114.85, 31.2], [-114.83, 31.0], [-114.65, 30.6], [-114.55, 30.1], [-112.8, 30.1], [-113.1, 30.6], [-113.4, 31.0], [-113.55, 31.3], [-113.9, 31.55], [-114.2, 31.55], [-114.5, 31.7]];
  var islands = [
    [[-119.95, 34.05], [-119.55, 34.05], [-119.52, 33.98], [-119.9, 33.96]],
    [[-120.4, 34.04], [-120.05, 34.05], [-120.0, 33.95], [-120.35, 33.93]],
    [[-118.6, 33.48], [-118.35, 33.42], [-118.3, 33.32], [-118.55, 33.38]],
    [[-118.6, 33.02], [-118.45, 32.95], [-118.35, 32.8], [-118.5, 32.85]]
  ];
  var border = [[-117.12, 32.53], [-116.1, 32.62], [-115.5, 32.67], [-114.72, 32.72], [-114.81, 32.49], [-111.07, 31.33], [-110.3, 31.33]];
  var caAz = [[-114.72, 32.72], [-114.47, 32.84], [-114.53, 33.03], [-114.7, 33.4], [-114.52, 33.7], [-114.43, 34.1], [-114.14, 34.27], [-114.44, 34.7], [-114.63, 35.0]];
  var caNv = [[-114.63, 35.0], [-116.77, 36.6]];
  var nvAz = [[-114.63, 35.0], [-114.57, 35.6], [-114.75, 36.05], [-114.3, 36.1], [-114.05, 36.2], [-114.05, 36.7]];

  var MXL = [-115.45, 32.62];
  var routes = {
    la: [MXL, [-115.53, 32.75], [-115.6, 32.95], [-115.95, 33.25], [-116.2, 33.7], [-116.55, 33.9], [-117.0, 33.98], [-117.4, 34.06], [-117.8, 34.06], [-118.24, 34.05]],
    sd: [MXL, [-115.9, 32.72], [-116.3, 32.72], [-116.6, 32.82], [-116.97, 32.8], [-117.16, 32.72]],
    phx: [MXL, [-115.0, 32.72], [-114.62, 32.69], [-114.1, 32.78], [-113.6, 32.9], [-112.72, 32.95], [-112.35, 33.18], [-112.07, 33.45]],
    ens: [MXL, [-116.0, 32.58], [-116.62, 32.57], [-116.7, 32.3], [-116.62, 32.05], [-116.6, 31.87]]
  };
  var times = { la: '4 h', sd: '2 h', phx: '4 h', ens: '3 h' };
  var cities = [
    { n: 'Los Angeles', c: [-118.24, 34.05], dx: -12, dy: -14, a: 'end', r: 'la' },
    { n: 'San Diego', c: [-117.16, 32.72], dx: -12, dy: -10, a: 'end', r: 'sd' },
    { n: 'Tijuana', c: [-117.02, 32.51], dx: -10, dy: 20, a: 'end' },
    { n: 'Ensenada', c: [-116.6, 31.87], dx: 12, dy: 5, a: 'start', r: 'ens' },
    { n: 'Phoenix', c: [-112.07, 33.45], dx: 12, dy: -10, a: 'start', r: 'phx' },
    { n: 'Yuma', c: [-114.62, 32.69], dx: 4, dy: -16, a: 'start' },
    { n: 'Palm Springs', c: [-116.55, 33.83], dx: 12, dy: 24, a: 'start' }
  ];
  var states = [
    { n: 'CALIFORNIA', c: [-116.9, 34.75] }, { n: 'ARIZONA', c: [-112.6, 34.4] },
    { n: 'BAJA CALIFORNIA', c: [-115.55, 31.45] }, { n: 'SONORA', c: [-112.3, 31.2] }, { n: 'PACIFIC OCEAN', c: [-118.4, 31.75], sea: 1 }, { n: 'GULF OF CALIFORNIA', c: [-113.95, 31.0], sea: 1, small: 1 }
  ];

  function build(svg) {
    var m = P(MXL[0], MXL[1]);
    var s = '';
    s += '<defs>' +
      '<pattern id="mapGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" class="map-grid"/></pattern>' +
      '<radialGradient id="mapGlow"><stop offset="0" stop-color="#F2A01E" stop-opacity=".35"/><stop offset="1" stop-color="#F2A01E" stop-opacity="0"/></radialGradient>' +
      '<pattern id="seaLines" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V8" class="map-sea-line"/></pattern>' +
      '</defs>';
    s += '<rect width="1000" height="650" class="map-land"/>';
    s += '<rect width="1000" height="650" fill="url(#mapGrid)"/>';
    s += '<path class="map-sea" d="' + smooth(pts(pacific), true) + '"/>';
    s += '<path class="map-sea-hatch" d="' + smooth(pts(pacific), true) + '"/>';
    s += '<path class="map-sea" d="' + smooth(pts(gulf), true) + '"/>';
    s += '<path class="map-sea-hatch" d="' + smooth(pts(gulf), true) + '"/>';
    islands.forEach(function (i) { s += '<path class="map-sea-isle" d="' + smooth(pts(i), true) + '"/>'; });
    s += '<path class="map-coast" d="' + smooth(pts(coast), false) + '"/>';
    // Salton Sea
    var ss = P(-115.83, 33.3);
    s += '<ellipse class="map-lake" cx="' + f(ss[0]) + '" cy="' + f(ss[1]) + '" rx="30" ry="11" transform="rotate(-38 ' + f(ss[0]) + ' ' + f(ss[1]) + ')"/>';
    s += '<path class="map-state" d="' + smooth(pts(caAz), false) + '"/>';
    s += '<path class="map-state" d="M' + pts(caNv).map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join('L') + '"/>';
    s += '<path class="map-state" d="' + smooth(pts(nvAz), false) + '"/>';
    s += '<path class="map-border" d="M' + pts(border).map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join('L') + '"/>';
    var bl = P(-113.6, 32.18);
    s += '<text class="map-border-label" x="' + f(bl[0]) + '" y="' + f(bl[1]) + '" transform="rotate(16.5 ' + f(bl[0]) + ' ' + f(bl[1]) + ')" data-i18n="mapBorder">U.S. – Mexico border</text>';
    states.forEach(function (st) {
      var p = P(st.c[0], st.c[1]);
      s += '<text class="map-statename' + (st.sea ? ' is-sea' : '') + (st.small ? ' is-small' : '') + '" x="' + f(p[0]) + '" y="' + f(p[1]) + '">' + st.n + '</text>';
    });
    // reach rings
    s += '<circle class="map-glow" cx="' + f(m[0]) + '" cy="' + f(m[1]) + '" r="220" fill="url(#mapGlow)"/>';
    [1, 2, 3].forEach(function (k) { s += '<circle class="map-ring" cx="' + f(m[0]) + '" cy="' + f(m[1]) + '" r="' + (k * 150) + '"/>'; });
    // routes
    Object.keys(routes).forEach(function (k) {
      var d = smooth(pts(routes[k]), false);
      s += '<g class="map-route" data-route="' + k + '">' +
        '<path class="map-route__base" d="' + d + '"/>' +
        '<path class="map-route__line" d="' + d + '"/>' +
        '<circle class="map-route__truck" r="7"/>' +
        '</g>';
    });
    // cities
    cities.forEach(function (c) {
      var p = P(c.c[0], c.c[1]);
      s += '<g class="map-city' + (c.r ? ' is-dest' : '') + '"' + (c.r ? ' data-route="' + c.r + '"' : '') + '>' +
        '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + (c.r ? 5.5 : 3.5) + '"/>' +
        '<text x="' + f(p[0] + c.dx) + '" y="' + f(p[1] + c.dy) + '" text-anchor="' + c.a + '">' + c.n + '</text>';
      if (c.r) {
        var tx = p[0] + c.dx + (c.a === 'end' ? -64 : 0), ty = p[1] + c.dy + 10;
        if (c.r === 'ens') { tx = p[0] + c.dx; ty = p[1] + c.dy + 10; }
        s += '<g class="map-time" transform="translate(' + f(tx) + ' ' + f(ty) + ')"><rect width="64" height="30" rx="15"/><text x="32" y="21" text-anchor="middle">' + times[c.r] + '</text></g>';
      }
      s += '</g>';
    });
    // Mexicali marker
    s += '<g class="map-hq" transform="translate(' + f(m[0]) + ' ' + f(m[1]) + ')">' +
      '<circle class="map-hq__pulse" r="10"/><circle class="map-hq__pulse map-hq__pulse--2" r="10"/>' +
      '<circle class="map-hq__dot" r="9"/><circle class="map-hq__core" r="3.5"/>' +
      '<text class="map-hq__name" x="18" y="40">Mexicali</text>' +
      '<text class="map-hq__sub" x="20" y="60" data-i18n="mapPlant">CELASA plant</text>' +
      '<text class="map-hq__cal" x="-10" y="-20" text-anchor="end">Calexico, CA</text>' +
      '</g>';
    svg.innerHTML = s;
  }

  window.CELASA_MAP = { build: build };
})();
