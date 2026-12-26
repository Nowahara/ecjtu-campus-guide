/* 详情页：展示地点信息、收藏与留言（未登录先跳登录）、相关推荐 */

initHeader("detail");

const id = new URLSearchParams(location.search).get("id");
const place = getPlace(id);
const root = document.getElementById("detail-root");
const locateLink = document.getElementById("locate-link");

if (!place || place.online === false) {
  locateLink.hidden = true;
  root.innerHTML = `<div class="card empty">${icon("pin", 36)}<p>没有找到这个地点，它可能已下架。</p><a class="btn" href="list.html">去列表看看</a></div>`;
} else {
  locateLink.href = "index.html?focus=" + encodeURIComponent(place.id);
  renderDetail();
}

function favText() {
  const user = getCurrentUser();
  return user && isFavorite(user.username, place.id) ? "已收藏" : "收藏地点";
}

function renderMessages() {
  const list = getMessages(place.id);
  const box = document.getElementById("msg-list");
  if (!box) return;
  box.innerHTML = list.length ? list.map(m => `
    <div class="message-item">
      <div class="message-meta">
        <strong>${escapeHtml(m.username)}</strong>
        <span>${escapeHtml(m.time)}</span>
        <span class="${m.status === "done" ? "status" : ""}">${m.status === "done" ? "已处理" : "待处理"}</span>
      </div>
      <p>${escapeHtml(m.content)}</p>
    </div>`).join("") : `<p class="hint">还没有留言，来写第一条吧。</p>`;
}

function renderDetail() {
  const cat = getCategory(place.category);
  const related = getPlaces(true).filter(p => p.category === place.category && p.id !== place.id).slice(0, 2);
  root.innerHTML = `
    <div class="detail-grid">
      <div>
        <img class="detail-photo" src="${escapeHtml(place.image || cat.image)}" alt="${escapeHtml(place.name)}示意图">
        <h2 class="section-title">同类推荐</h2>
        <div class="card-grid">
          ${related.map(p => `<a class="card place-card" href="detail.html?id=${encodeURIComponent(p.id)}">
            <img src="${escapeHtml(p.image || getCategory(p.category).image)}" alt="${escapeHtml(p.name)}示意图">
            <div class="place-card-body"><h3>${escapeHtml(p.name)}</h3><p class="intro">${escapeHtml(p.intro)}</p></div>
          </a>`).join("") || '<p class="hint">暂无同类地点</p>'}
        </div>
      </div>
      <article class="card detail-info">
        ${categoryBadge(place.category)}
        <h1>${escapeHtml(place.name)}</h1>
        <p class="subtitle" style="margin-bottom:14px">${escapeHtml(place.intro)}</p>
        <div class="meta">${icon("pin", 16)} 位置：${escapeHtml(place.location || "见校园地图")}</div>
        <div class="meta">${icon("clock", 16)} 开放：${escapeHtml(place.hours || "全天开放")}</div>
        <div class="meta">${icon("flag", 16)} 人气：${escapeHtml(place.hot || 0)}</div>
        <div class="actions">
          <button type="button" class="btn btn-accent" id="fav-btn">${icon("heart", 16)} <span id="fav-text">${favText()}</span></button>
          <button type="button" class="btn" id="msg-toggle">${icon("chat", 16)} 写留言</button>
        </div>
        <form id="msg-form" hidden>
          <div class="field">
            <label for="msg-content">留言内容</label>
            <textarea class="textarea" id="msg-content" placeholder="分享你的到访体验或实用提示"></textarea>
            <div class="error" id="msg-error" hidden></div>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">提交留言</button>
        </form>
        <h2 class="section-title">${icon("chat", 18)} 到访留言</h2>
        <div class="message-list" id="msg-list"></div>
      </article>
    </div>`;

  document.getElementById("fav-btn").onclick = () => {
    const user = requireLogin();
    if (!user) return;
    if (isFavorite(user.username, place.id)) {
      showToast("已收藏，请勿重复收藏；可在“我的”里取消");
      return;
    }
    const res = toggleFavorite(user.username, place.id);
    showToast(res.message);
    document.getElementById("fav-text").textContent = favText();
  };

  const form = document.getElementById("msg-form");
  document.getElementById("msg-toggle").onclick = () => {
    const user = requireLogin();
    if (!user) return;
    form.hidden = !form.hidden;
    if (!form.hidden) document.getElementById("msg-content").focus();
  };

  form.onsubmit = e => {
    e.preventDefault();
    const user = requireLogin();
    if (!user) return;
    const content = document.getElementById("msg-content");
    const err = document.getElementById("msg-error");
    if (!content.value.trim()) {
      err.textContent = "留言内容不能为空";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    addMessage(place.id, user.username, content.value);
    content.value = "";
    form.hidden = true;
    renderMessages();
    showToast("留言已提交");
  };

  renderMessages();
}
