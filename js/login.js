/* 登录页：账号密码格式校验、角色判断、登录后跳回原页面 */

initHeader("login");

const params = new URLSearchParams(location.search);
const redirect = params.get("redirect") || "";
const needAdmin = params.get("need") === "admin";

if (needAdmin && getCurrentUser() && getCurrentUser().role !== "admin") {
  const box = document.getElementById("login-error");
  box.textContent = "后台需要管理员账号，请用 admin 登录";
  box.hidden = false;
}

const form = document.getElementById("login-form");
const usernameEl = document.getElementById("username");
const passwordEl = document.getElementById("password");
const userErr = document.getElementById("user-error");
const passErr = document.getElementById("pass-error");
const loginErr = document.getElementById("login-error");

form.onsubmit = e => {
  e.preventDefault();
  const u = usernameEl.value.trim();
  const p = passwordEl.value;
  userErr.hidden = true;
  passErr.hidden = true;
  loginErr.hidden = true;

  let ok = true;
  if (!/^[A-Za-z0-9_]{3,16}$/.test(u)) {
    userErr.textContent = "账号需为 3-16 位字母、数字或下划线";
    userErr.hidden = false;
    ok = false;
  }
  if (p.length < 6 || p.length > 20) {
    passErr.textContent = "密码长度需为 6-20 位";
    passErr.hidden = false;
    ok = false;
  }
  if (!ok) return;

  const res = doLogin(u, p, document.getElementById("remember").checked);
  if (!res.ok) {
    loginErr.textContent = res.message;
    loginErr.hidden = false;
    return;
  }
  if (needAdmin && res.user.role !== "admin") {
    loginErr.textContent = "该账号不是管理员，无法进入后台";
    loginErr.hidden = false;
    return;
  }

  /* 只跳本站页面，避免跳转到外部地址 */
  const safe = /^[A-Za-z0-9_.-]+\.html(\?[^#]*)?$/.test(redirect) ? redirect :
    (res.user.role === "admin" ? "admin.html" : "index.html");
  location.href = safe;
};
