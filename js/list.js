/* 列表页：数据渲染 + 类别/关键词叠加筛选 + 排序与加载更多（扩展） */

initHeader("list");

const PAGE_SIZE = 6;
const state = { category: "all", keyword: "", sort: "default", visible: PAGE_SIZE };

const legendEl = document.getElementById("legend");
const searchEl = document.getElementById("search");
const sortEl = document.getElementById("sort");
const gridEl = document.getElementById("grid");
const emptyEl = document.getElementById("empty");
const moreBtn = document.getElementById("more-btn");

function renderLegend() {
  const items = [{ id: "all", name: "全部" }, ...CATEGORIES];
  legendEl.innerHTML = items.map(c => `
    <button type="button" class="chip ${state.category === c.id ? "active" : ""}" data-cat="${c.id}">${escapeHtml(c.name)}</button>`).join("");
  legendEl.querySelectorAll(".chip").forEach(btn => {
    btn.onclick = () => { state.category = btn.dataset.cat; state.visible = PAGE_SIZE; renderLegend(); renderList(); };
  });
}

function renderList() {
  let list = filterPlaces(getPlaces(true), state.category, state.keyword);
  if (state.sort === "hot") list.sort((a, b) => (b.hot || 0) - (a.hot || 0));
  if (state.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));

  const shown = list.slice(0, state.visible);
  gridEl.innerHTML = shown.map(p => {
    const cat = getCategory(p.category);
    return `
      <article class="card place-card">
        <img src="${escapeHtml(p.image || cat.image)}" alt="${escapeHtml(p.name)}示意图">
        <div class="place-card-body">
          ${categoryBadge(p.category)}
          <h3>${escapeHtml(p.name)}</h3>
          <p class="intro clamp" title="${escapeHtml(p.intro)}">${escapeHtml(p.intro)}</p>
          ${p.intro.length > 40 ? '<button type="button" class="link-btn" data-expand>展开简介</button>' : ""}
          <div class="card-foot">
            <span class="hint">人气 ${p.hot || 0}</span>
            <a class="btn btn-sm" href="detail.html?id=${encodeURIComponent(p.id)}">查看详情 ${icon("arrow", 14)}</a>
          </div>
        </div>
      </article>`;
  }).join("");

  gridEl.querySelectorAll("[data-expand]").forEach(btn => {
    btn.onclick = () => {
      const p = btn.previousElementSibling;
      const open = p.classList.toggle("clamp") === false;
      btn.textContent = open ? "收起简介" : "展开简介";
    };
  });

  emptyEl.innerHTML = list.length ? "" : `
    <div class="card empty">${icon("search", 36)}<p>没有找到符合条件的地点，换个类别或关键词试试。</p></div>`;
  moreBtn.hidden = list.length <= state.visible;
}

searchEl.addEventListener("input", () => { state.keyword = searchEl.value; state.visible = PAGE_SIZE; renderList(); });
sortEl.addEventListener("change", () => { state.sort = sortEl.value; renderList(); });
moreBtn.addEventListener("click", () => { state.visible += PAGE_SIZE; renderList(); });

renderLegend();
renderList();
