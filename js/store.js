/* 数据层：统一负责读取、筛选、保存本地数据，以及登录状态。
   页面只调用这里的函数，不直接操作 localStorage。 */

/* 数据版本 v2：换用最新内置点位与实景配图，并移除已删除的教35栋（p4）。
   旧版 v1 缓存仅在迁移时保留用户自定义点位、收藏与留言，不覆盖内置点位字段。 */
const DATA_KEY = "campus_guide_data_v2";
const LEGACY_DATA_KEY = "campus_guide_data_v1";
const REMOVED_IDS = new Set(["p4"]);
const USER_KEY = "campus_guide_user_v1";

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function nowText() {
  const d = new Date();
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function loadState() {
  const raw = localStorage.getItem(DATA_KEY);
  if (raw) {
    try {
      const saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.places)) {
        /* 移除已删除的内置点位，并补齐新加入的内置点位；保留后台新增点位、收藏与留言 */
        saved.places = saved.places.filter(p => !REMOVED_IDS.has(p.id));
        const ids = new Set(saved.places.map(p => p.id));
        BASE_PLACES.forEach(p => { if (!ids.has(p.id)) saved.places.push(clone(p)); });
        saved.messages = (saved.messages || []).filter(m => !REMOVED_IDS.has(m.placeId));
        saved.favorites = (saved.favorites || []).filter(f => !REMOVED_IDS.has(f.placeId));
        return saved;
      }
    } catch (e) { /* 数据损坏时退回默认数据 */ }
  }
  /* 从 v1 旧缓存迁移：内置点位全部以最新 BASE_PLACES 为准，仅保留用户自定义内容 */
  let legacy = null;
  try { legacy = JSON.parse(localStorage.getItem(LEGACY_DATA_KEY) || "null"); } catch (e) {}
  const builtinIds = new Set(BASE_PLACES.map(p => p.id));
  const customPlaces = legacy && Array.isArray(legacy.places)
    ? legacy.places.filter(p => p && p.id && !builtinIds.has(p.id) && !REMOVED_IDS.has(p.id))
    : [];
  const validPlaceIds = new Set(BASE_PLACES.map(p => p.id).concat(customPlaces.map(p => p.id)));
  const init = {
    places: clone(BASE_PLACES).concat(customPlaces),
    messages: legacy && Array.isArray(legacy.messages)
      ? legacy.messages.filter(m => m && validPlaceIds.has(m.placeId))
      : clone(DEFAULT_MESSAGES),
    favorites: legacy && Array.isArray(legacy.favorites)
      ? legacy.favorites.filter(f => f && validPlaceIds.has(f.placeId))
      : []
  };
  saveState(init);
  return init;
}

function saveState(state) {
  localStorage.setItem(DATA_KEY, JSON.stringify(state));
}

function getPlaces(onlyOnline) {
  const list = loadState().places;
  return onlyOnline ? list.filter(p => p.online !== false) : list;
}

function getPlace(id) {
  return loadState().places.find(p => p.id === id) || null;
}

function getCategory(id) {
  return CATEGORIES.find(c => c.id === id) || { id: "", name: "未分类", color: "#66746E", image: "img/teach.svg" };
}

/* 地图与列表共用的筛选方法：类别 + 关键词叠加 */
function filterPlaces(places, category, keyword) {
  const kw = (keyword || "").trim().toLowerCase();
  return places.filter(p => {
    if (category && category !== "all" && p.category !== category) return false;
    if (!kw) return true;
    const text = `${p.name} ${p.intro} ${p.location} ${getCategory(p.category).name}`.toLowerCase();
    return text.includes(kw);
  });
}

/* 留言 */
function getMessages(placeId) {
  const list = loadState().messages;
  return placeId ? list.filter(m => m.placeId === placeId) : list;
}

function addMessage(placeId, username, content) {
  const state = loadState();
  const msg = { id: "m" + Date.now(), placeId, username, content: content.trim(), time: nowText(), status: "pending" };
  state.messages.unshift(msg);
  saveState(state);
  return msg;
}

function setMessageStatus(id, status) {
  const state = loadState();
  const msg = state.messages.find(m => m.id === id);
  if (msg) { msg.status = status; saveState(state); }
}

function deleteMessage(id) {
  const state = loadState();
  state.messages = state.messages.filter(m => m.id !== id);
  saveState(state);
}

/* 收藏：按账号区分，重复收藏会被拦截 */
function getFavoriteIds(username) {
  const state = loadState();
  return state.favorites.filter(f => f.username === username).map(f => f.placeId);
}

function isFavorite(username, placeId) {
  return getFavoriteIds(username).includes(placeId);
}

function toggleFavorite(username, placeId) {
  const state = loadState();
  const idx = state.favorites.findIndex(f => f.username === username && f.placeId === placeId);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    saveState(state);
    return { ok: true, favorited: false, message: "已取消收藏" };
  }
  state.favorites.push({ username, placeId, time: nowText() });
  saveState(state);
  return { ok: true, favorited: true, message: "收藏成功" };
}

/* 登录状态：勾选“记住我”存 localStorage，否则存 sessionStorage */
function getCurrentUser() {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function doLogin(username, password, remember) {
  const acc = ACCOUNTS.find(a => a.username === username && a.password === password);
  if (!acc) return { ok: false, message: "账号或密码不正确" };
  const user = { username: acc.username, role: acc.role, name: acc.name };
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(USER_KEY);
  (remember ? localStorage : sessionStorage).setItem(USER_KEY, JSON.stringify(user));
  return { ok: true, user };
}

function doLogout() {
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(USER_KEY);
}

function goLogin(redirect, needAdmin) {
  const back = redirect || location.pathname.split("/").pop() + location.search;
  location.href = "login.html?redirect=" + encodeURIComponent(back) + (needAdmin ? "&need=admin" : "");
}

function requireLogin() {
  const user = getCurrentUser();
  if (!user) { goLogin(); return null; }
  return user;
}

/* 后台守卫：游客与普通用户都挡住 */
function requireAdmin() {
  const user = getCurrentUser();
  if (!user) { goLogin("admin.html", true); return null; }
  if (user.role !== "admin") return { blocked: true, user };
  return user;
}
