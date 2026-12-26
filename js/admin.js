/* 后台管理：地点增删改、上下架与排序、留言处理 */

initHeader("admin");
const adminUser = requireAdmin();

if (adminUser && adminUser.blocked) {
  document.getElementById("blocked").innerHTML = `
    <div class="card empty">${icon("admin", 36)}<h2>无权限访问后台</h2>
    <p>当前账号是普通用户，只有管理员可以进入后台。</p>
    <a class="btn btn-primary" href="index.html">返回首页</a></div>`;
} else if (adminUser) {
  document.getElementById("admin-content").hidden = false;
  initAdmin();
}

function initAdmin() {
  const catSelect = document.getElementById("f-category");
  catSelect.innerHTML = '<option value="">请选择类别</option>' + categoryOptions("");
  const form = document.getElementById("place-form");
  const errorBox = document.getElementById("form-error");

  document.querySelectorAll("[data-tab]").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll("[data-tab]").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-places").hidden = btn.dataset.tab !== "places";
      document.getElementById("tab-messages").hidden = btn.dataset.tab !== "messages";
    };
  });

  document.getElementById("reset-form").onclick = resetForm;

  form.onsubmit = e => {
    e.preventDefault();
    const name = document.getElementById("f-name").value.trim();
    const category = catSelect.value;
    const intro = document.getElementById("f-intro").value.trim();
    const lngRaw = document.getElementById("f-lng").value;
    const latRaw = document.getElementById("f-lat").value;
    const lng = Number(lngRaw), lat = Number(latRaw);
    const hot = Number(document.getElementById("f-hot").value);

    let msg = "";
    if (!name) msg = "名称不能为空";
    else if (!category) msg = "请选择类别";
    else if (!intro) msg = "一句简介不能为空";
    else if (lngRaw === "" || isNaN(lng) || lng < 115 || lng > 117) msg = "经度需在 115 到 117 之间（BD-09）";
    else if (latRaw === "" || isNaN(lat) || lat < 28 || lat > 29) msg = "纬度需在 28 到 29 之间（BD-09）";
    if (msg) { errorBox.textContent = msg; errorBox.hidden = false; return; }
    errorBox.hidden = true;

    const xy = bdToXy(lng, lat);
    const state = loadState();
    const editId = document.getElementById("f-id").value;
    const data = {
      name, category, intro, lng, lat, x: Number(xy.x.toFixed(2)), y: Number(xy.y.toFixed(2)),
      desc: document.getElementById("f-desc").value.trim() || intro,
      location: document.getElementById("f-location").value.trim() || "见校园地图",
      hours: document.getElementById("f-hours").value.trim() || "全天开放",
      hot: isNaN(hot) ? 50 : hot,
      image: document.getElementById("f-image").value
    };
    if (editId) {
      const idx = state.places.findIndex(p => p.id === editId);
      if (idx >= 0) state.places[idx] = Object.assign({}, state.places[idx], data);
    } else {
      state.places.push(Object.assign({ id: "p" + Date.now(), online: true }, data));
    }
    saveState(state);
    resetForm();
    renderPlaces();
    showToast(editId ? "地点已更新，刷新前台即生效" : "地点已新增，刷新前台即生效");
  };

  document.getElementById("place-rows").addEventListener("click", e => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const id = btn.dataset.id;
    const state = loadState();
    const idx = state.places.findIndex(p => p.id === id);
    if (idx < 0) return;
    const act = btn.dataset.act;
    if (act === "toggle") {
      state.places[idx].online = state.places[idx].online === false;
      saveState(state);
      showToast(state.places[idx].online ? "已上架" : "已下架");
    } else if (act === "up" || act === "down") {
      const to = act === "up" ? idx - 1 : idx + 1;
      if (to >= 0 && to < state.places.length) {
        [state.places[idx], state.places[to]] = [state.places[to], state.places[idx]];
        saveState(state);
      }
    } else if (act === "edit") {
      const p = state.places[idx];
      document.getElementById("f-id").value = p.id;
      document.getElementById("f-name").value = p.name;
      document.getElementById("f-category").value = p.category;
      document.getElementById("f-intro").value = p.intro;
      document.getElementById("f-desc").value = p.desc || "";
      document.getElementById("f-location").value = p.location || "";
      document.getElementById("f-hours").value = p.hours || "";
      document.getElementById("f-hot").value = p.hot || 50;
      const pt = placeToPoint(p);
      document.getElementById("f-lng").value = pt.lng.toFixed(6);
      document.getElementById("f-lat").value = pt.lat.toFixed(6);
      document.getElementById("f-image").value = p.image || getCategory(p.category).image;
      document.getElementById("form-title").textContent = "编辑地点：" + p.name;
      document.getElementById("f-name").focus();
      return;
    } else if (act === "delete") {
      if (!confirm("确定删除「" + state.places[idx].name + "」吗？")) return;
      state.places.splice(idx, 1);
      state.messages = state.messages.filter(m => m.placeId !== id);
      saveState(state);
      showToast("已删除地点");
    }
    renderPlaces();
  });

  document.getElementById("message-rows").addEventListener("click", e => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.act === "toggle") {
      const msg = loadState().messages.find(m => m.id === id);
      if (msg) setMessageStatus(id, msg.status === "done" ? "pending" : "done");
      showToast("留言状态已更新");
    } else if (btn.dataset.act === "delete") {
      if (!confirm("确定删除这条留言吗？")) return;
      deleteMessage(id);
      showToast("留言已删除");
    }
    renderMessages();
  });

  renderPlaces();
  renderMessages();
}

function resetForm() {
  document.getElementById("place-form").reset();
  document.getElementById("f-id").value = "";
  document.getElementById("f-hot").value = "50";
  document.getElementById("form-title").textContent = "新增地点";
  document.getElementById("form-error").hidden = true;
}

function renderPlaces() {
  const list = loadState().places;
  document.getElementById("place-rows").innerHTML = list.map((p, idx) => `
    <tr>
      <td data-label="名称"><strong>${escapeHtml(p.name)}</strong></td>
      <td data-label="类别">${escapeHtml(getCategory(p.category).name)}</td>
      <td data-label="坐标">${placeToPoint(p).lng.toFixed(5)}, ${placeToPoint(p).lat.toFixed(5)}</td>
      <td data-label="状态">${p.online === false ? "已下架" : "已上架"}</td>
      <td data-label="操作">
        <div class="row-actions">
          <button type="button" class="btn btn-sm" data-act="toggle" data-id="${p.id}">${p.online === false ? "上架" : "下架"}</button>
          <button type="button" class="btn btn-sm" data-act="up" data-id="${p.id}" ${idx === 0 ? "disabled" : ""}>上移</button>
          <button type="button" class="btn btn-sm" data-act="down" data-id="${p.id}" ${idx === list.length - 1 ? "disabled" : ""}>下移</button>
          <button type="button" class="btn btn-sm" data-act="edit" data-id="${p.id}">编辑</button>
          <button type="button" class="btn btn-sm btn-danger" data-act="delete" data-id="${p.id}">删除</button>
        </div>
      </td>
    </tr>`).join("");
}

function renderMessages() {
  const list = loadState().messages;
  document.getElementById("message-rows").innerHTML = list.length ? list.map(m => {
    const p = getPlace(m.placeId);
    return `
      <tr>
        <td data-label="地点">${escapeHtml(p ? p.name : "已删除地点")}</td>
        <td data-label="用户">${escapeHtml(m.username)}</td>
        <td data-label="内容">${escapeHtml(m.content)}</td>
        <td data-label="时间">${escapeHtml(m.time)}</td>
        <td data-label="状态">${m.status === "done" ? "已处理" : "待处理"}</td>
        <td data-label="操作">
          <div class="row-actions">
            <button type="button" class="btn btn-sm" data-act="toggle" data-id="${m.id}">${m.status === "done" ? "设为待处理" : "标记已处理"}</button>
            <button type="button" class="btn btn-sm btn-danger" data-act="delete" data-id="${m.id}">删除</button>
          </div>
        </td>
      </tr>`;
  }).join("") : '<tr><td colspan="6" class="empty">暂无留言</td></tr>';
}
