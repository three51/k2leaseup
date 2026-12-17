/* <k2-map> — live portfolio map for the K2 site locator.
   Leaflet + light street basemap, the full K2 site list (k2-sites.json) clustered
   with Leaflet.markercluster, in K2's pin vocabulary:
   - red teardrop, white dot ............ K2 site
   - red teardrop + black "+" badge ..... FieldSync data on file (request access)
   - doubled black pin, red dot ......... digital twin available
   Red count bubbles for clusters; a black ring marks a cluster holding FieldSync-data sites.
   Reports clicks through window.__k2Hooks.pick / .close. */
(function () {
  var LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';
  var CLUSTER = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/';
  var DATA_URL = 'k2-sites.json';
  var loading = null;

  function css(href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }
  function script(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function loadLibs() {
    if (loading) return loading;
    css(LEAFLET + 'leaflet.css');
    css(CLUSTER + 'MarkerCluster.css');
    loading = (window.L ? Promise.resolve() : script(LEAFLET + 'leaflet.js')).then(function () {
      return window.L.markerClusterGroup ? null : script(CLUSTER + 'leaflet.markercluster.js');
    });
    return loading;
  }
  function loadSites() {
    return fetch(DATA_URL).then(function (r) { return r.json(); }).then(function (list) {
      window.K2_ALL_SITES = list;
      return list;
    }).catch(function () { return window.K2_SITES || []; });
  }

  var RED = '#d62b2b';
  var INK = '#16181a';

  function pinDims(site) { return site.twin ? [62, 78] : [38, 42]; }

  function pinHtml(site, selected) {
    var k = site.twin ? 2 : 1;
    var fill = site.twin ? INK : RED;
    var dot = site.twin ? RED : '#fff';
    var scale = selected ? 1.18 : 1;
    var w = pinDims(site)[0];
    var pin = '<div style="position:absolute;left:' + (site.twin ? '50%' : '15.5px') + ';bottom:' + (2 * k) + 'px;width:' + (24 * k) + 'px;height:' + (24 * k) + 'px;' +
      'margin-left:' + (-12 * k) + 'px;background:' + fill + ';' +
      (site.twin ? 'border:4px solid #fff;' : 'border:1.5px solid rgba(255,255,255,.92);') +
      'border-radius:50% 50% 50% 0;transform:rotate(-45deg) scale(' + scale + ');transform-origin:50% 100%;' +
      'box-shadow:0 ' + k + 'px ' + (3 * k) + 'px rgba(0,0,0,.35);">' +
      '<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);' +
      'width:' + (8 * k) + 'px;height:' + (8 * k) + 'px;background:' + dot + ';' +
      'border-radius:50%;pointer-events:none;"></div></div>';
    var badge = site.data && !site.twin
      ? '<div style="position:absolute;left:20px;top:0;width:17px;height:17px;border-radius:50%;background:' + INK + ';' +
        'border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35);color:#fff;' +
        'font:800 13px/13px \'Open Sans\',system-ui,sans-serif;text-align:center;' +
        (selected ? 'transform:scale(1.12);' : '') + '">+</div>'
      : '';
    return '<div style="position:relative;width:' + w + 'px;height:' + pinDims(site)[1] + 'px;cursor:pointer;">' + pin + badge + '</div>';
  }

  function clusterIcon(cluster) {
    var n = cluster.getChildCount();
    var kids = cluster.getAllChildMarkers();
    var withData = 0;
    for (var i = 0; i < kids.length; i++) if (kids[i].options.k2data) withData++;
    var d = n < 10 ? 34 : n < 100 ? 40 : 48;
    var ring = withData ? 'box-shadow:0 0 0 3px ' + INK + ',0 2px 6px rgba(0,0,0,.35);' : 'box-shadow:0 1px 4px rgba(0,0,0,.3);';
    var html = '<div style="width:' + d + 'px;height:' + d + 'px;border-radius:50%;background:' + RED + ';' +
      'border:2px solid #fff;' + ring + 'color:#fff;font:700 ' + (n < 100 ? 14 : 13) + 'px/' + (d - 4) + 'px \'Open Sans\',system-ui,sans-serif;text-align:center;">' + n + '</div>';
    return window.L.divIcon({ className: '', html: html, iconSize: [d, d], iconAnchor: [d / 2, d / 2] });
  }

  var K2Map = /*@__PURE__*/ (function () {
    function K2Map() { return Reflect.construct(HTMLElement, [], K2Map); }
    K2Map.prototype = Object.create(HTMLElement.prototype);
    K2Map.prototype.constructor = K2Map;
    Object.setPrototypeOf(K2Map, HTMLElement);

    K2Map.prototype.connectedCallback = function () {
      if (this._booted) return;
      this._booted = true;
      var host = this;
      host.style.display = 'block';
      host.style.position = 'relative';
      host.style.height = host.getAttribute('height') || '100%';
      host.style.width = '100%';
      var el = document.createElement('div');
      el.style.cssText = 'position:absolute;inset:0;background:#eceff1;';
      host.appendChild(el);
      var note = document.createElement('div');
      note.textContent = 'Loading the K2 portfolio…';
      note.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:700 13px 'Open Sans',system-ui,sans-serif;color:#5e6163;";
      host.appendChild(note);

      Promise.all([loadLibs(), loadSites()]).then(function (r) {
        var sites = r[1];
        var L = window.L;
        note.remove();
        var map = L.map(el, {
          center: [38.5, -96.5],
          zoom: 4,
          zoomControl: true,
          scrollWheelZoom: false,
          attributionControl: true
        });

        /* Light street basemap with a fallback: Esri first, then OpenStreetMap. */
        var SOURCES = [
          { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
            opts: { attribution: 'Esri, © OpenStreetMap contributors', maxZoom: 17 } },
          { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            opts: { attribution: '© OpenStreetMap contributors', maxZoom: 18 } }
        ];
        var layer = null;
        function useSource(i) {
          if (layer) { map.removeLayer(layer); layer = null; }
          if (i >= SOURCES.length) return;
          var bad = 0;
          layer = L.tileLayer(SOURCES[i].url, SOURCES[i].opts).addTo(map);
          layer.on('tileerror', function () { if (++bad === 6) useSource(i + 1); });
        }
        useSource(0);

        var attr = el.querySelector('.leaflet-control-attribution');
        if (attr) {
          attr.style.font = "400 9px/1.4 'Open Sans',system-ui,sans-serif";
          attr.style.background = 'rgba(255,255,255,.85)';
        }

        var group = L.markerClusterGroup({
          iconCreateFunction: clusterIcon,
          showCoverageOnHover: false,
          maxClusterRadius: 52,
          spiderfyOnMaxZoom: true,
          disableClusteringAtZoom: 11
        });

        var selected = null;
        function icon(site, on) {
          var d = pinDims(site);
          return L.divIcon({ className: '', html: pinHtml(site, on), iconSize: d, iconAnchor: [site.twin ? d[0] / 2 : 15.5, d[1]] });
        }

        sites.forEach(function (site) {
          var m = L.marker([site.lat, site.lng], {
            icon: icon(site, false),
            title: site.name + ' · ' + site.id,
            zIndexOffset: site.twin ? 1000 : site.data ? 200 : 0,
            k2data: !!site.data
          });
          m.on('click', function (ev) {
            if (selected && selected.m !== m) selected.m.setIcon(icon(selected.site, false));
            m.setIcon(icon(site, true));
            selected = { m: m, site: site };
            var box = el.getBoundingClientRect();
            var pt = map.latLngToContainerPoint(m.getLatLng());
            var hooks = window.__k2Hooks || {};
            if (hooks.pick) hooks.pick(site, pt.x, pt.y, box.width, box.height);
          });
          group.addLayer(m);
        });
        map.addLayer(group);

        function close() {
          if (selected) { selected.m.setIcon(icon(selected.site, false)); selected = null; }
          var hooks = window.__k2Hooks || {};
          if (hooks.close) hooks.close();
        }
        map.on('movestart zoomstart', close);
        map.on('click', close);

        /* Open on the lower 48; Alaska and Hawaii are a pan away. */
        var LOWER48 = L.latLngBounds([24.4, -124.9], [49.2, -66.9]);
        var framed = false;
        function frame() {
          map.fitBounds(LOWER48, { padding: [16, 16], animate: false });
        }
        function remeasure() {
          map.invalidateSize();
          if (!framed) frame();
        }
        requestAnimationFrame(function () {
          remeasure();
          requestAnimationFrame(remeasure);
        });
        [60, 250, 800].forEach(function (t) { setTimeout(remeasure, t); });
        setTimeout(function () { framed = true; }, 900);
        new ResizeObserver(function () { map.invalidateSize(); }).observe(el);

        /* Let the page fly the map to a site (search box). */
        window.__k2Fly = function (target) {
          if (Array.isArray(target)) {
            if (target.length === 1) target = target[0];
            else {
              map.flyToBounds(L.latLngBounds(target.map(function (s) { return [s.lat, s.lng]; })),
                { padding: [30, 30], duration: 0.8, maxZoom: 10 });
              return;
            }
          }
          map.flyTo([target.lat, target.lng], 12, { duration: 0.8 });
        };
      });
    };
    return K2Map;
  })();

  if (!window.customElements.get('k2-map')) {
    window.customElements.define('k2-map', K2Map);
  }
})();
