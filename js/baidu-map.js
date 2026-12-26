/* 百度地图接入层：接口来源、密钥配置与坐标换算
 * ------------------------------------------------------------------
 * 首页直接使用校内《华东交通大学总平面图》（15 个点位、点击定位）。
 * 百度地图用于：卡片「百度地图打开」单点查看、路线页「查看真实路线」的步行路网，
 * 以及可选升级模式：配置个人 AK 后首页与路线页切换为 JavaScript API v3.0 多标点/内嵌路线。
 * 接口来源：百度地图开放平台 https://lbsyun.baidu.com/
 *   JS API v3.0：https://api.map.baidu.com/api?v=3.0&ak=<你的AK>
 *   点位 URI：https://map.baidu.com/@<BD-09MC X>,<BD-09MC Y>,17z?latlng=<纬度>,<经度>&title=...&content=...&autoOpen=true
 *   路线 URI：https://api.map.baidu.com/direction?origin=<纬度>,<经度>&destination=<纬度>,<经度>&mode=walking&output=html
 *   坐标系：BD-09（百度坐标），与 data/data.js 中的 lng/lat 对应
 * 密钥配置：把下面 BAIDU_MAP_AK 的占位符替换为你自己申请的 AK（浏览器端 + Referer 白名单）；
 *   未替换时首页与路线页仍使用校内总平面图，百度单点和步行路线走免密钥 URI 接口。详见报告第八节。
 * 安全提示：个人使用请在控制台配置 Referer 白名单；商用需后端代理，切勿上传真实 AK。
 * ------------------------------------------------------------------ */

const BAIDU_MAP_AK = "Please apply for your own key at the 百度地图开放平台 and replace this placeholder";
const BAIDU_CENTER = { lng: 115.87621, lat: 28.74709 };
const BAIDU_PLACEHOLDER = "Please apply for your own key";

const X_PI = Math.PI * 3000 / 180;

/* GCJ-02（公开地图常用坐标）转 BD-09（百度坐标），用于由公开 POI 锚点推算初始点位 */
function gcjToBd(lng, lat) {
  const z = Math.hypot(lng, lat) + 0.00002 * Math.sin(lat * X_PI);
  const theta = Math.atan2(lat, lng) + 0.000003 * Math.cos(lng * X_PI);
  return { lng: z * Math.cos(theta) + 0.0065, lat: z * Math.sin(theta) + 0.006 };
}

/* BD-09 转 GCJ-02，用于后台新增坐标反算总平面图百分比坐标 */
function bdToGcj(lng, lat) {
  const x = lng - 0.0065, y = lat - 0.006;
  const z = Math.hypot(x, y) - 0.00002 * Math.sin(y * X_PI);
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * X_PI);
  return { lng: z * Math.cos(theta), lat: z * Math.sin(theta) };
}

/* 总平面图百分比坐标 → BD-09；锚点：南区图书馆(28.8,68.93) */
function xyToBd(x, y) {
  const lat = 28.736742 + (68.93 - y) * 0.00027492;
  const lng = 115.86940 + (x - 28.6) * 0.0001718;
  return gcjToBd(lng, lat);
}

/* BD-09 → 总平面图百分比坐标，供备用底图使用 */
function bdToXy(lng, lat) {
  const g = bdToGcj(lng, lat);
  return {
    x: 28.6 + (g.lng - 115.86940) / 0.0001718,
    y: 68.93 - (g.lat - 28.736742) / 0.00027492
  };
}

/* 兼容旧数据：优先读 lng/lat，缺失时由 x/y 换算 */
function placeToPoint(place) {
  if (typeof place.lng === "number" && typeof place.lat === "number" &&
      isFinite(place.lng) && isFinite(place.lat)) {
    return { lng: place.lng, lat: place.lat };
  }
  return xyToBd(Number(place.x) || 50, Number(place.y) || 50);
}

function isBaiduConfigured() {
  return BAIDU_MAP_AK && BAIDU_MAP_AK.indexOf(BAIDU_PLACEHOLDER) < 0;
}

/* BD-09 → 百度墨卡托 BD-09MC（用于 map.baidu.com/@x,y,z 分享式链接，免密钥可精确定位缩放） */
function bdToMercator(lng, lat) {
  const x = lng * 20037508.34 / 180 + 140.36;
  const y = Math.log(Math.tan((90 + lat) * Math.PI / 360)) / (Math.PI / 180) * 20037508.34 / 180 - 20734.66;
  return { x, y };
}

/* 百度地图精确定位链接：@BD-09MC 坐标 + 17z 保证精确落点与缩放，
 * 同时带 latlng/title/content/autoOpen 显示红色图钉与地点弹窗（免密钥）。
 * 只用 ?latlng 时部分网络下会延迟定位或退回全市视图，组合写法最稳定。 */
function baiduPlaceUrl(place, zoom) {
  const pt = placeToPoint(place);
  const mc = bdToMercator(pt.lng, pt.lat);
  return "https://map.baidu.com/@" + mc.x.toFixed(2) + "," + mc.y.toFixed(2) + "," + (zoom || 17) + "z" +
    "?latlng=" + pt.lat.toFixed(6) + "," + pt.lng.toFixed(6) +
    "&title=" + encodeURIComponent(place.name) +
    "&content=" + encodeURIComponent(place.intro || "") +
    "&autoOpen=true";
}

/* 百度地图内嵌视图（同样使用 @墨卡托坐标,缩放级别） */
function baiduEmbedUrl(place, zoom) {
  return baiduPlaceUrl(place, zoom);
}

/* 百度地图真实步行路线页（URI 接口，无需密钥，按真实道路规划） */
function baiduDirectionUrl(a, b) {
  const pa = placeToPoint(a), pb = placeToPoint(b);
  return "https://api.map.baidu.com/direction?origin=" + pa.lat.toFixed(6) + "," + pa.lng.toFixed(6) +
    "&destination=" + pb.lat.toFixed(6) + "," + pb.lng.toFixed(6) +
    "&mode=walking&region=" + encodeURIComponent("南昌") +
    "&output=html&src=webapp.baidu.openAPIdemo";
}

/* 动态加载百度地图 SDK；未配置密钥时直接返回 null，不发起请求 */
function loadBaiduSDK() {
  if (!isBaiduConfigured()) return Promise.resolve(null);
  if (window.BMap && window.BMap.Map) return Promise.resolve(window.BMap);
  return new Promise(resolve => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve(window.BMap && window.BMap.Map ? window.BMap : null);
    };
    window.__baiduMapReady = finish;
    const script = document.createElement("script");
    script.src = "https://api.map.baidu.com/api?v=3.0&ak=" +
      encodeURIComponent(BAIDU_MAP_AK) + "&callback=__baiduMapReady";
    script.onerror = finish;
    document.head.appendChild(script);
    setTimeout(finish, 8000);
  });
}

/* 彩色圆点图标：内联 SVG，无外部图片依赖 */
function baiduPinIcon(color, active) {
  const size = active ? 34 : 28;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size + 8}" viewBox="0 0 28 36">` +
    `<path d="M14 1C7.4 1 2 6.4 2 13c0 9 12 22 12 22s12-13 12-22C26 6.4 20.6 1 14 1z" fill="${color}" stroke="#fff" stroke-width="2"/>` +
    `<circle cx="14" cy="13" r="4.5" fill="#fff"/></svg>`;
  return new BMap.Icon("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
    new BMap.Size(size, size + 8), { anchor: new BMap.Size(size / 2, size + 7) });
}

/* 统一地图适配器：mode = "static"（默认） | "baidu-sdk"（配置 AK 后可选） */
function initCampusMap(container, options) {
  const opts = options || {};

  /* 默认模式：校内总平面图 + 百分比坐标点位 */
  if (!opts.mode || opts.mode === "static") {
    container.innerHTML = '<img src="img/campus-map.jpg" alt="华东交通大学总平面图">';
    return Promise.resolve({
      mode: "static",
      setMarkers(places, onSelect, selectedId) {
        container.querySelectorAll(".marker").forEach(el => el.remove());
        places.forEach(p => {
          const cat = getCategory(p.category);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "marker" + (p.id === selectedId ? " active" : "") +
            (p.x < 20 ? " edge-left" : p.x > 75 ? " edge-right" : "");
          btn.dataset.id = p.id;
          btn.style.left = p.x + "%";
          btn.style.top = p.y + "%";
          btn.style.setProperty("--mark", cat.color);
          btn.title = p.name;
          btn.setAttribute("aria-label", p.name);
          btn.innerHTML = icon("pin", 16) + `<span class="marker-label">${escapeHtml(p.name)}</span>`;
          btn.onclick = () => onSelect(p);
          container.appendChild(btn);
        });
      },
      clearRoute() {},
      focus() {},
      drawRoute(a, b, done) { done(null); }
    });
  }

  /* 可选升级模式：配置 AK 后使用百度地图 JavaScript API v3.0 */
  return loadBaiduSDK().then(BMap => {
    if (!BMap) return initCampusMap(container, { mode: "static" });
    container.innerHTML = "";
    const map = new BMap.Map(container, { enableMapClick: false });
    const c = opts.center || BAIDU_CENTER;
    map.centerAndZoom(new BMap.Point(c.lng, c.lat), opts.zoom || 16);
    map.enableScrollWheelZoom(true);
    map.addControl(new BMap.NavigationControl({ anchor: BMAP_ANCHOR_TOP_RIGHT, type: BMAP_NAVIGATION_CONTROL_SMALL }));
    map.addControl(new BMap.ScaleControl({ anchor: BMAP_ANCHOR_BOTTOM_LEFT }));

    return {
      mode: "baidu-sdk", map, markers: [], overlay: null,
      setMarkers(places, onSelect, selectedId) {
        this.markers.forEach(m => map.removeOverlay(m));
        this.markers = [];
        places.forEach(p => {
          const cat = getCategory(p.category);
          const pt = placeToPoint(p);
          const active = p.id === selectedId;
          const marker = new BMap.Marker(new BMap.Point(pt.lng, pt.lat),
            { icon: baiduPinIcon(cat.color, active), title: p.name });
          const label = new BMap.Label(p.name, { offset: new BMap.Size(14, -6) });
          label.setStyle({ color: "#1F2A27", fontSize: "11px", border: "none",
            background: "rgba(255,255,255,.9)", borderRadius: "4px", padding: "1px 4px" });
          marker.setLabel(label);
          marker.addEventListener("click", () => onSelect(p));
          map.addOverlay(marker);
          this.markers.push(marker);
        });
      },
      clearRoute() { if (this.overlay) { map.removeOverlay(this.overlay); this.overlay = null; } },
      focus(place) { const pt = placeToPoint(place); map.panTo(new BMap.Point(pt.lng, pt.lat)); },
      drawRoute(a, b, done) {
        this.clearRoute();
        const pa = placeToPoint(a), pb = placeToPoint(b);
        let finished = false;
        const finish = res => { if (!finished) { finished = true; done(res); } };
        const p1 = new BMap.Point(pa.lng, pa.lat), p2 = new BMap.Point(pb.lng, pb.lat);
        const walking = new BMap.WalkingRoute(map, { renderOptions: { map, autoViewport: true } });
        walking.addEventListener("searchComplete", result => {
          const plan = result && result.getPlan(0);
          const route = plan && plan.getRoute(0);
          if (!route) { finish(null); return; }
          this.overlay = route;
          finish({ meters: Math.round(plan.getDistance(true)),
            minutes: Math.max(1, Math.round(plan.getDuration(true) / 60)), real: true });
        });
        walking.search(p1, p2);
        setTimeout(() => finish(null), 4000);
      }
    };
  });
}
