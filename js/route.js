/* 路线规划页（自行设计扩展）：百度真实步行路线 + 总平面图沿道路连线兜底 */

initHeader("route");

const places = getPlaces(true);
const stageEl = document.getElementById("map-stage");
const startEl = document.getElementById("start");
const endEl = document.getElementById("end");
const summary = document.getElementById("summary");
const linkEl = document.getElementById("baidu-route");
const options = places.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join("");
startEl.innerHTML = options;
endEl.innerHTML = options;
if (places.length > 1) endEl.value = places[1].id;

let mapApi = null;

/* 总平面图上的校园主要道路节点（x/y 百分比），用于无密钥兜底时沿真实道路连线 */
const ROAD_NODES = [
  [21, 18], [21, 28], [21, 34], [21, 40], [21, 44],   /* 0-4 天佑路 */
  [10, 34], [10, 44], [28, 34], [38, 34], [38, 26],   /* 5-9 北区西路、礼堂前、北区东路 */
  [39, 40], [39, 44],                                 /* 10-11 北区东路南段 */
  [10, 47.5], [21, 47.5], [39, 47.5],                 /* 12-14 双港东大街 */
  [10, 50], [21, 50], [37, 50], [48, 50],             /* 15-18 南区正门东西路 */
  [21, 57], [37, 57], [21, 62], [37, 62],             /* 19-22 南区教25/教14前 */
  [21, 70], [37, 70], [21, 78], [37, 78],             /* 23-26 图书馆南、南二田径场北 */
  [21, 85], [37, 85], [21, 93], [48, 70], [55, 78]    /* 27-31 南二田径场南、南门、孔目湖方向 */
];
const ROAD_EDGES = [
  [0,1],[1,2],[2,3],[3,4],[5,2],[2,7],[7,8],[5,6],[6,4],
  [8,9],[8,10],[10,11],[4,11],[6,12],[4,13],[11,14],[12,13],[13,14],
  [12,15],[13,16],[14,17],[17,18],[15,16],[16,17],
  [16,19],[17,20],[19,20],[19,21],[20,22],[21,22],
  [21,23],[22,24],[23,24],[23,25],[24,26],[25,26],
  [25,27],[26,28],[27,28],[27,29],[24,30],[26,30],[30,31]
];
const neighbours = ROAD_NODES.map(() => []);
ROAD_EDGES.forEach(([a, b]) => { neighbours[a].push(b); neighbours[b].push(a); });

/* 按总平面图比例换算：1% 横距≈16.7 米，1% 纵距≈30.5 米 */
function xyMeters(a, b) {
  return Math.hypot((a[0] - b[0]) * 16.7, (a[1] - b[1]) * 30.5);
}

function nearestRoadNode(place) {
  let best = 0, min = Infinity;
  ROAD_NODES.forEach((n, i) => {
    const d = xyMeters([place.x, place.y], n);
    if (d < min) { min = d; best = i; }
  });
  return best;
}

/* Dijkstra 求道路节点间最短路径 */
function roadPath(from, to) {
  const dist = ROAD_NODES.map(() => Infinity), prev = ROAD_NODES.map(() => -1);
  const seen = ROAD_NODES.map(() => false);
  dist[from] = 0;
  for (let k = 0; k < ROAD_NODES.length; k++) {
    let u = -1;
    for (let i = 0; i < ROAD_NODES.length; i++) {
      if (!seen[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || u === to) break;
    seen[u] = true;
    neighbours[u].forEach(v => {
      const d = dist[u] + xyMeters(ROAD_NODES[u], ROAD_NODES[v]);
      if (d < dist[v]) { dist[v] = d; prev[v] = u; }
    });
  }
  const path = [];
  for (let u = to; u !== -1; u = prev[u]) path.unshift(ROAD_NODES[u]);
  return path;
}

function showSummary(a, b, meters, minutes, real) {
  summary.innerHTML = `
    <div><span class="hint">路线</span><strong>${escapeHtml(a.name)} → ${escapeHtml(b.name)}</strong></div>
    <div><span class="hint">${real ? "步行导航距离" : "沿校园道路估算"}</span><strong>${meters} 米</strong></div>
    <div><span class="hint">预计用时</span><strong>约 ${minutes} 分钟</strong></div>
    <p class="hint" style="width:100%">${real
      ? "由百度地图步行路线接口按真实路网绘制，实际通行请以现场道路为准。"
      : "下方为沿校园主要道路节点连线的示意图；点击上方「在百度地图查看真实路线」可查看百度真实路网与逐段步行指引。"}</p>`;
}

/* 兜底视图：沿校园主要道路绘制折线，而不是直线 */
function drawRoadMap(a, b) {
  stageEl.querySelectorAll("#route-overlay").forEach(el => el.remove());
  const path = [[a.x, a.y], ...roadPath(nearestRoadNode(a), nearestRoadNode(b)), [b.x, b.y]];
  let meters = 0;
  for (let i = 1; i < path.length; i++) meters += xyMeters(path[i - 1], path[i]);
  meters = Math.round(meters * 1.1);
  const points = path.map(p => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ");
  const ends = [["起", a, "#1F6B5C"], ["终", b, "#C97845"]].map(([label, p, color]) => `
    <div style="position:absolute;left:${p.x}%;top:${p.y}%;transform:translate(-50%,-50%);
      width:28px;height:28px;border-radius:50%;background:${color};color:#fff;border:2px solid #fff;
      display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;
      box-shadow:0 2px 8px rgba(0,0,0,.2)">${label}</div>`).join("");
  const overlay = document.createElement("div");
  overlay.id = "route-overlay";
  overlay.innerHTML = `
    <svg class="route-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline points="${points}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      <polyline points="${points}" fill="none" stroke="#C97845" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    </svg>` + ends;
  stageEl.appendChild(overlay);
  showSummary(a, b, meters, Math.max(1, Math.round(meters / 70)), false);
}

function drawRoute() {
  const a = getPlace(startEl.value), b = getPlace(endEl.value);
  if (!a || !b) return;
  linkEl.href = baiduDirectionUrl(a, b);
  stageEl.querySelectorAll("#route-overlay").forEach(el => el.remove());
  if (a.id === b.id) {
    if (mapApi && mapApi.clearRoute) mapApi.clearRoute();
    summary.innerHTML = '<p class="hint">起点和终点相同，请选择两个不同的地点。</p>';
    return;
  }
  if (mapApi && mapApi.mode === "baidu-sdk") {
    mapApi.drawRoute(a, b, res => {
      if (res) showSummary(a, b, res.meters, res.minutes, true);
      else drawRoadMap(a, b);
    });
  } else {
    drawRoadMap(a, b);
  }
}

document.getElementById("draw-btn").onclick = drawRoute;
startEl.onchange = drawRoute;
endEl.onchange = drawRoute;
drawRoute();
initCampusMap(stageEl, { mode: isBaiduConfigured() ? "baidu-sdk" : "static", zoom: 16 }).then(api => {
  mapApi = api;
  drawRoute();
});
