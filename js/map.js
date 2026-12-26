/* 首页地图：校内总平面图、分类图例、点位快捷条与「在地图中定位」 */

initHeader("map");

const params = new URLSearchParams(location.search);
const focusId = params.get("focus");
const state = {
  category: params.get("category") || "all",
  keyword: "",
  selected: focusId || null,
  cardClosed: false   /* 用户点 × 主动关闭后，不再自动弹出第一个点位卡片 */
};

const legendEl = document.getElementById("legend");
const stripEl = document.getElementById("point-strip");
const stageEl = document.getElementById("map-stage");
const slotEl = document.getElementById("card-slot");
const searchEl = document.getElementById("search");
let mapApi = null;

function currentList() {
  return filterPlaces(getPlaces(true), state.category, state.keyword);
}

function renderLegend() {
  const items = [{ id: "all", name: "全部" }, ...CATEGORIES];
  legendEl.innerHTML = items.map(c => `
    <button type="button" class="chip ${state.category === c.id ? "active" : ""}" data-cat="${c.id}">
      ${c.color ? `<span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${c.color};margin-right:6px"></span>` : ""}${escapeHtml(c.name)}
    </button>`).join("");
  legendEl.querySelectorAll(".chip").forEach(btn => {
    btn.onclick = () => {
      state.category = btn.dataset.cat;
      renderLegend();
      renderMarkers();
    };
  });
}

function renderStrip(list) {
  stripEl.innerHTML = list.map(p =>
    `<button type="button" class="chip point-chip ${p.id === state.selected ? "active" : ""}" data-id="${p.id}">${escapeHtml(p.name)}</button>`
  ).join("") || '<span class="hint">当前筛选下没有点位</span>';
  stripEl.querySelectorAll(".point-chip").forEach(btn => {
    btn.onclick = () => selectPlace(btn.dataset.id);
  });
}

function renderCard(place, located) {
  if (!place) { slotEl.innerHTML = ""; return; }
  slotEl.innerHTML = `
    <div class="map-card" role="dialog" aria-label="地点简介">
      <div class="map-card-head">
        ${categoryBadge(place.category)}
        <button type="button" class="icon-btn" id="close-card" aria-label="关闭卡片">${icon("close", 18)}</button>
      </div>
      ${located ? `<p class="located-tip">${icon("pin", 14)} 已定位到「${escapeHtml(place.name)}」，见地图上高亮圆点</p>` : ""}
      <h3>${escapeHtml(place.name)}</h3>
      <p class="intro">${escapeHtml(place.intro)}</p>
      <div class="map-card-actions">
        <a class="btn btn-primary btn-sm" href="detail.html?id=${encodeURIComponent(place.id)}">查看详情 ${icon("arrow", 15)}</a>
        <a class="btn btn-sm" href="${baiduPlaceUrl(place)}" target="_blank" rel="noopener">百度地图打开 ↗</a>
      </div>
    </div>`;
  document.getElementById("close-card").onclick = closeCard;
}

/* 把选中点位滚到视口中央并脉冲高亮，避免长地图下看不到定位结果 */
function scrollToMarker(place, smooth) {
  const marker = stageEl.querySelector('.marker[data-id="' + place.id + '"]');
  if (!marker) return;
  const rect = marker.getBoundingClientRect();
  const top = window.scrollY + rect.top - window.innerHeight / 2 + rect.height / 2;
  window.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });
  marker.classList.remove("located");
  void marker.offsetWidth;
  marker.classList.add("located");
  setTimeout(() => marker.classList.remove("located"), 3200);
}

function selectPlace(id) {
  const p = getPlace(id);
  if (!p) return;
  state.cardClosed = false;
  state.selected = p.id;
  renderStrip(currentList());
  renderMarkers();
}

function closeCard() {
  state.cardClosed = true;
  state.selected = null;
  slotEl.innerHTML = "";
  renderStrip(currentList());
  renderMarkers();
}

function renderMarkers() {
  const list = currentList();
  if (!state.cardClosed && !list.some(p => p.id === state.selected)) {
    state.selected = list.length ? list[0].id : null;
    renderStrip(list);
  }
  if (mapApi) mapApi.setMarkers(list, p => selectPlace(p.id), state.selected);
  const sel = !state.cardClosed && state.selected ? getPlace(state.selected) : null;
  if (!sel) { slotEl.innerHTML = ""; return; }
  renderCard(sel);
}

/* 初始化：直接用校内总平面图 */
renderLegend();
initCampusMap(stageEl, { mode: "static" }).then(api => {
  mapApi = api;
  renderMarkers();
  if (focusId) {
    const target = getPlace(focusId);
    if (target) {
      /* 若 focus 点位不在当前筛选类别里，自动恢复全部类别，确保能定位到 */
      if (state.category !== "all" && target.category !== state.category) {
        state.category = "all";
        renderLegend();
      }
      state.selected = target.id;
      renderMarkers();
      renderCard(target, true);
      scrollToMarker(target, false);
    }
  }
});
