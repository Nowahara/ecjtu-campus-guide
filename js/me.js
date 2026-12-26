/* “我的”页：按当前账号显示收藏与留言，刷新不丢 */

initHeader("me");
const user = requireLogin();
if (user) renderMe();

function renderMe() {
  const favIds = getFavoriteIds(user.username);
  const favs = favIds.map(id => getPlace(id)).filter(p => p && p.online !== false);
  const favGrid = document.getElementById("fav-grid");

  favGrid.innerHTML = favs.map(p => {
    const cat = getCategory(p.category);
    return `
      <article class="card place-card">
        <img src="${escapeHtml(p.image || cat.image)}" alt="${escapeHtml(p.name)}示意图">
        <div class="place-card-body">
          ${categoryBadge(p.category)}
          <h3>${escapeHtml(p.name)}</h3>
          <p class="intro">${escapeHtml(p.intro)}</p>
          <div class="card-foot">
            <a class="btn btn-sm" href="detail.html?id=${encodeURIComponent(p.id)}">看详情</a>
            <button type="button" class="btn btn-sm btn-danger" data-unfav="${p.id}">取消收藏</button>
          </div>
        </div>
      </article>`;
  }).join("");

  document.getElementById("fav-empty").innerHTML = favs.length ? "" :
    `<div class="card empty">${icon("heart", 32)}<p>还没有收藏地点，去详情页点“收藏地点”吧。</p></div>`;

  favGrid.querySelectorAll("[data-unfav]").forEach(btn => {
    btn.onclick = () => {
      toggleFavorite(user.username, btn.dataset.unfav);
      showToast("已取消收藏");
      renderMe();
    };
  });

  const msgs = loadState().messages.filter(m => m.username === user.username);
  const msgList = document.getElementById("msg-list");
  msgList.innerHTML = msgs.map(m => {
    const p = getPlace(m.placeId);
    return `
      <div class="message-item">
        <div class="message-meta">
          <a href="detail.html?id=${encodeURIComponent(m.placeId)}"><strong>${escapeHtml(p ? p.name : "已删除地点")}</strong></a>
          <span>${escapeHtml(m.time)}</span>
          <span class="${m.status === "done" ? "status" : ""}">${m.status === "done" ? "已处理" : "待处理"}</span>
        </div>
        <p>${escapeHtml(m.content)}</p>
        <button type="button" class="btn btn-sm btn-danger" data-delmsg="${m.id}">删除留言</button>
      </div>`;
  }).join("");

  document.getElementById("msg-empty").innerHTML = msgs.length ? "" :
    `<div class="card empty">${icon("chat", 32)}<p>还没有留言，去详情页写一条吧。</p></div>`;

  msgList.querySelectorAll("[data-delmsg]").forEach(btn => {
    btn.onclick = () => { deleteMessage(btn.dataset.delmsg); showToast("留言已删除"); renderMe(); };
  });
}
