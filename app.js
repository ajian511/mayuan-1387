"use strict";

const app = document.querySelector("#app");
const dialog = document.querySelector("#dialog");
const toast = document.querySelector("#toast");
const KEY = "mayuan.1387.v1";
const ids = questions.map(q => q.id);
const total = ids.length;
const examSize = 50;
const duration = 60 * 60 * 1000;
const levels = ["入门", "普通", "进阶", "精通"];
const thresholds = [0, 25, 60, 90];
const modes = { random: "随机刷题", order: "顺序刷题", wrong: "错题重做", exam: "模拟考试" };
const letters = "ABCDEF";
let state = { results: {}, exams: [], sessions: {} };
let storageError = false;
try {
  const stored = JSON.parse(localStorage.getItem(KEY));
  if (stored) state = stored;
} catch { storageError = true; }
let page, session, summary, toastTimeout;
const icons = {
  history: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.2q-2 1.2-2 2.8m0 3v.1"/>',
  close: '<path d="M6 6l12 12M6 18L18 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  home: '<path d="M3 10l9-7 9 7v10H15v-7H9v7H3z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M5 12l4 4 10-10"/>',
  restart: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  flag: '<path d="M5 21V4q4-2 8 0t7 0v10q-4 2-7 0t-8 0"/>',
  award: '<path d="M8 13L5 21l5-2 2 2 2-2 5 2-3-8"/><circle cx="12" cy="9" r="6.5"/>',
};
function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</svg>`;
}
function esc(str) {
  return str.replaceAll("&", "&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}
function notify(message) {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toastTimeout = setTimeout(() => toast.textContent = "", 3200);
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { storageError = true; notify("浏览器存储不可用，记录仅在本页有效"); }
}
function shuffle(input) {
  const list = input.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function stats() {
  const done = Object.keys(state.results).length;
  const wrong = ids.filter(id => state.results[id] === false);
  const right = done - wrong.length;
  const level = thresholds.filter(p => right * 100 >= total * p).length - 1;
  return { done, right, wrong, level, accuracy: done ? Math.round(right/done*100) + "%" : "—" };
}
function time(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(sec / 60), sec % 60].map(n => String(n).padStart(2,"0")).join(":");
}
function btn(action, label, style="plain", attrs="") {
  return `<button class="${style}" data-action="${action}" ${attrs}>${label}</button>`;
}
function modal(title, content, wide=false) {
  dialog.className = wide ? "wide" : "";
  dialog.innerHTML = `<div class="modal-title"><h2>${title}</h2>${btn("close",icon("close"),"icon-btn",'aria-label="关闭"')}</div>${content}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function nav(name, actions) {
  return `<header><div class="wrap nav">${name ? btn("home",icon("home")+"<b>"+name+"</b>","nav-title",'aria-label="返回首页"') :
    '<div class="brand"><img src="book.svg" width="37" height="37" alt="">马原刷题</div>'}
    <div class="actions">${actions}</div></div></header>`;
}
function home() {
  const { done, right, wrong, level, accuracy } = stats();
  const pct = Math.floor(done * 10000 / total)/100;
  const descriptions = { random:"打乱全部题目", order:"按原题号练习", wrong: wrong.length+" 道待巩固", exam:"50 题 · 60 分钟" };
  const active = state.sessions.exam;
  app.innerHTML = nav("",btn("history",icon("history")+"学习记录")+'<i class="divider"></i>'+btn("help",icon("help"),"icon-btn",'aria-label="使用帮助"'))+
    `<main class="wrap home">
      ${storageError ? '<p>浏览器存储不可用，记录仅在本页有效。</p>' : ''}
      <section class="hero">
        <div class="hero-content">
          <h1>马克思主义基本原理</h1>
          <div class="progress-row"><div><span class="big">${done}</span><span class="out-of"> / ${total} 题</span></div>
            <span class="percent">已完成 ${pct}%</span></div>
          <div class="track"><div style="width:${done*100/total}%"></div></div>
          <div class="stats"><span>答对 <b>${right}</b></span><span>答错 <b>${wrong.length}</b></span><span>正确率 <b>${accuracy}</b></span></div>
        </div>
      </section>
      <section class="mastery panel">
        <div class="master-title">${btn("levels","掌握程度 "+icon("help"))}<span>${levels[level]}</span></div>
        <div class="steps">${levels.map((v,i)=>`<div class="step ${i<=level?"lit":""}"><i>${i<level?icon("check"):i===level?'★':''}</i>${v}</div>`).join("")}</div>
      </section>
      <h2 class="heading">刷题模式</h2>
      <div class="cards">${Object.keys(modes).map((mode,i)=>{
        const s = state.sessions[mode];
        const resume = s && mode !== "wrong" && Object.keys(s.answers).length < s.ids.length;
        const desc = mode === "exam" && active ? '剩余 <span data-clock></span>' : resume ? "继续第 "+(s.index+1)+" 题" : descriptions[mode];
        return btn("start:"+mode,`<span class="art" style="background-position:${i*100/3}% center"></span><strong>${modes[mode]}</strong><span class="desc">${desc}</span>`,"panel card "+mode);
      }).join("")}</div>
      <p class="foot">学习记录自动保存在当前浏览器</p>
    </main>`;
}
function historyPage() {
  const { done, right, wrong, accuracy } = stats();
  app.innerHTML = nav("学习记录",btn("home","首页"))+`<main class="wrap narrow">
    <h2 class="heading">累计练习</h2>
    <section class="panel metrics">${["已做题数","答对","答错","正确率"].map((k,i)=>`<span><strong>${[done,right,wrong.length,accuracy][i]}</strong>${k}</span>`).join("")}</section>
    <h2 class="heading">考试记录</h2><section class="panel records">
    ${state.exams.map((e,i)=>btn("result:"+i,`<span>${new Date(e.end).toLocaleString("zh-CN")}<small>用时 ${time(e.end-e.start)} · ${e.auto?'到时交卷':'主动交卷'}</small></span><b>${score(e)*2} 分</b>`,"record")).join("") || '<p>暂无考试记录</p>'}</section>
    <p class="foot">仅保存当前浏览器最近 20 次考试，可点开查看答卷</p></main>`;
}
function go(target) {
  if (dialog.open) dialog.close();
  if (target === "home") target = "";
  if (location.hash.slice(1) === target) route();
  else location.hash = target;
}
function route() {
  if (dialog.open) dialog.close();
  const [target, index] = location.hash.slice(1).split("/");
  page = target || "home";
  session = state.sessions[page];
  summary = state.exams[Number(index)];
  if (page === "history") historyPage();
  else if (page === "result" && summary) resultPage(summary);
  else if (page === "review" && summary) {
    session = { ...summary, index: 0 };
    showQuestion();
  } else if (Object.keys(modes).includes(page) && session) showQuestion();
  else {
    page = "home";
    history.replaceState(null,"", location.pathname + location.search);
    home();
  }
  window.scrollTo(0,0);
  tick();
}
function start(mode, fresh=false) {
  const wrong = stats().wrong;
  if (mode==="wrong" && !wrong.length) {
    modal("暂无错题",'<p>练习或考试中答错的题会自动加入这里。重新答对后，题目就会移出错题本。</p>'+btn("close","知道了","primary block"));
    return;
  }
  if (mode==="exam" && !fresh && !state.sessions.exam) {
    modal("模拟考试",`<div class="exam-intro"><span>50 题</span><span>60 分钟</span><span>100 分</span></div>
      <p>从题库随机抽取 50 题，每题 2 分。多选题需全部选对才得分。</p>
      <p>考试中可修改答案、提前交卷。离开页面仍会计时，到时自动交卷，未答题不得分。</p>${btn("fresh:exam","开始考试","primary block")}`);
    return;
  }
  if (fresh || mode==="wrong" || !state.sessions[mode]) {
    const list = mode==="wrong" ? wrong : mode==="order" ? ids : shuffle(ids);
    const s = { ids:mode==="exam"?list.slice(0,examSize):list, answers:{}, drafts:{}, index:0 };
    if (mode==="exam") s.start = Date.now();
    state.sessions[mode] = s;
    save();
  }
  go(mode);
}
function showQuestion() {
  const { index, ids:list, answers, drafts } = session;
  const id = list[index];
  const q = questions[id-1];
  const exam = page==="exam", review = page==="review";
  const multi = q.answer.length > 1;
  const selected = answers[id] || drafts[id] || "";
  const locked = review || (!exam && !!answers[id]);
  const correct = selected === q.answer;
  const count = Object.keys(answers).length;
  const last = index===list.length-1;
  const current = review ? "答卷回顾" : modes[page];
  const actions = exam ? `<span class="timer">${icon("clock")}<span data-clock></span></span>${btn("submit","交卷","primary compact")}` :
    review ? btn("report","成绩单") : btn("home","保存退出");
  let next = btn("next","下一题","primary");
  if (multi && !locked && !exam) next = btn("confirm","确认答案","primary",selected?"":"disabled");
  else if (last) next = exam ? btn("submit","交卷","primary") : review ? btn("report","成绩单","primary") :
    count===list.length ? btn("finish","完成练习","primary") : btn("missing","继续未答","primary");
  app.innerHTML = nav(current, actions)+`<main class="wrap narrow quiz">
    <div class="qbar"><span>第 <b>${index+1}</b> / ${list.length} 题</span>
    ${btn("grid",icon("grid")+"答题卡")}</div>
    <div class="track"><div style="width:${100*count/list.length}%"></div></div>
    <section class="panel paper">
      <div class="meta"><span class="tag">${multi?"多选题":"单选题"}</span> 原题号 ${id}</div>
      <h1>${esc(q.text)}</h1>
      <div class="options">${q.options.map((opt,i)=>{
        const key = letters[i], picked = selected.includes(key);
        const color = locked ? q.answer.includes(key) ? "yes" : picked ? "no" : "" : picked ? "picked" : "";
        return btn("select:"+key,`<b>${key}</b><span>${esc(opt)}</span>${color==="yes"?icon("check"):color==="no"?icon("close"):""}`,"option "+color+(multi?" multi":""),`aria-pressed="${picked}" ${locked?"disabled":""}`);
      }).join("")}</div>
      ${locked ? `<div role="status" class="feedback ${correct?'good':'bad'}"><b>${!selected?"未作答":correct?"回答正确":"回答错误"}</b>正确答案 <strong>${q.answer}</strong>${!correct && selected ? "你的答案 "+selected : ""}</div>` :
        exam ? '<p class="tip">选择后自动保存，交卷前可修改答案</p>' : multi ? '<p class="tip">可选多个答案，选完请确认</p>' : ''}
    </section>
    <div class="controls">${btn("prev","上一题","secondary",index===0?"disabled":"")}
      ${multi && !locked && !exam && list.length>1?btn(last?"missing":"next","跳过"):""}
      ${next}</div>
    </main>`;
  if (exam) displayClock();
}
function record(id, choice) {
  state.results[id] = questions[id-1].answer === choice;
}
function select(key) {
  const id = session.ids[session.index];
  if (page==="review" || (page!=="exam" && session.answers[id])) return;
  const multi = questions[id-1].answer.length>1;
  const map = page==="exam" ? session.answers : session.drafts;
  const before = map[id] || "";
  const choice = !multi ? key : before.includes(key) ? before.replace(key,"") : [...before,key].sort().join("");
  if (choice) map[id] = choice;
  else delete map[id];
  if (!multi && page!=="exam") confirmAnswer();
  else { save(); showQuestion(); }
}
function confirmAnswer() {
  const id = session.ids[session.index];
  const choice = session.drafts[id];
  if (!choice) return;
  session.answers[id] = choice;
  delete session.drafts[id];
  record(id, choice);
  save();
  showQuestion();
  const feedback = document.querySelector(".feedback");
  if (feedback.getBoundingClientRect().bottom > document.querySelector(".controls").getBoundingClientRect().top)
    feedback.scrollIntoView({block:"center"});
}
function jump(index) {
  if (index < 0 || index >= session.ids.length) return;
  if (dialog.open) dialog.close();
  session.index = index;
  if (page!=="review") save();
  showQuestion();
  window.scrollTo(0,0);
}
function grid() {
  const { answers, ids:list, index } = session;
  const graded = page!=="exam";
  const reset = page==="order" || page==="random";
  modal("答题卡",`<div class="legend">已答 ${Object.keys(answers).length} / ${list.length}
    ${graded ? '<span class="green">答对</span><span class="red">答错</span>' : ''} <span>未答</span></div>
    <div class="numbers">${list.map((id,i)=>{
      const choice = answers[id];
      const color = !choice?"":!graded?"chosen":choice===questions[id-1].answer?"yes":"no";
      return btn("jump:"+i, i+1,"num "+color+(index===i?" current":""));
    }).join("")}</div>
    <div class="modal-bottom">${reset ? btn("restart",icon("restart")+(page==="random"?"重新打乱":"重新开始")) : ""}
      ${page==="exam"?btn("submit","交卷","primary compact"):btn("close","返回答题","primary compact")}</div>`,true);
  dialog.querySelector(".current").scrollIntoView({block:"center"});
}
function score(s) {
  return s.ids.filter(id=>questions[id-1].answer===s.answers[id]).length;
}
function submitExam(auto) {
  const exam = state.sessions.exam;
  if (!exam) return;
  exam.end = Math.min(Date.now(),exam.start + duration);
  exam.auto = auto;
  for (const [id,choice] of Object.entries(exam.answers)) record(id,choice);
  state.exams.unshift(exam);
  state.exams.length = Math.min(20, state.exams.length);
  delete state.sessions.exam;
  save();
  if (page==="exam") go("result/0");
  else {
    route();
    modal("考试已到时","<p>已自动交卷，成绩为 "+score(exam)*2+" 分。</p>"+btn("result:0","查看成绩","primary block"));
  }
}
function resultPage(e) {
  const right=score(e), count=Object.keys(e.answers).length;
  app.innerHTML = nav("考试成绩",btn("home","首页"))+`<main class="wrap narrow">
    <section class="panel report"><div class="big">${right*2} <small>分</small></div>
      <p>${e.auto?"到时自动交卷":"已交卷"} · 用时 ${time(e.end-e.start)}</p>
      <div class="metrics"><span><strong>${right}</strong>答对</span><span><strong>${count-right}</strong>答错</span><span><strong>${examSize-count}</strong>未答</span></div>
      <div class="row">${btn("review","查看答卷","secondary")}${btn("home","返回首页","primary")}</div>
    </section></main>`;
}
function displayClock() {
  const clock = document.querySelector("[data-clock]");
  if (clock && state.sessions.exam) clock.textContent = time(state.sessions.exam.start+duration-Date.now());
}
function tick() {
  const exam = state.sessions.exam;
  if (!exam) return false;
  if (Date.now() >= exam.start + duration) {
    submitExam(true);
    return true;
  }
  displayClock();
  return false;
}
document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button || tick()) return;
  const [action,value] = button.dataset.action.split(":");
  switch (action) {
    case "home": case "history": go(action); break;
    case "close": dialog.close(); break;
    case "help":
      modal("使用帮助",`<p>随机刷题会打乱全部 ${total} 题，每轮题号不重复。顺序刷题按附件题号排列。两种模式各自保存进度，可在答题卡中跳题或重新开始。</p>
      <p>单选直接判分，多选确认后判分。做题数按题号去重，答对、答错按最近一次提交统计。错题重做答对后自动移出。</p>
      <p>模拟考试交卷后计入练习统计。未作答的题不得分，也不计入错题。</p><p>进度仅保存在当前设备的浏览器中，清除网站数据会删除记录。</p>${btn("levels","查看掌握规则","primary block")}`); break;
    case "levels":
      modal("掌握程度",`<p>最近一次答对的题数占全部题目的比例决定等级。你已答对 ${stats().right} / ${total} 题。</p>
        ${levels.map((name,i)=>`<div class="rule ${i===stats().level?"active":""}"><b>${name}</b><span>${thresholds[i]}% 起</span><span>至少 ${Math.ceil(total*thresholds[i]/100)} 题</span></div>`).join("")}`); break;
    case "start": start(value); break;
    case "fresh": start(value,true); break;
    case "restart": modal("重新开始本轮？","<p>将清空本轮答题卡，累计做题数和错题仍会保留。</p>"+btn("fresh:"+page,"重新开始","primary block")); break;
    case "select": select(value); break;
    case "confirm": confirmAnswer(); break;
    case "next": jump(session.index+1); break;
    case "prev": jump(session.index-1); break;
    case "jump": jump(Number(value)); break;
    case "missing": jump(session.ids.findIndex(id=>!session.answers[id])); break;
    case "grid": grid(); break;
    case "finish":
      modal("本轮练习完成",`<p>共 ${session.ids.length} 题，答对 ${score(session)} 题。</p><div class="row">${btn("home","返回首页","secondary")}${page!=="wrong"||stats().wrong.length ? btn("fresh:"+page,"再练一轮","primary"):""}</div>`); break;
    case "submit": {
      const left = examSize - Object.keys(state.sessions.exam.answers).length;
      modal("确认交卷？",`<p>${left ? "还有 "+left+" 题未答，未答题不得分。" : "已完成全部 50 题。"}交卷后无法修改答案。</p><div class="row">${btn("close","继续答题","secondary")}${btn("send","确认交卷","primary")}</div>`); break;
    }
    case "send": submitExam(false); break;
    case "result": go("result/"+value); break;
    case "review": go("review/"+state.exams.indexOf(summary)); break;
    case "report": go("result/"+state.exams.indexOf(summary)); break;
  }
});
window.addEventListener("hashchange",route);
window.addEventListener("storage",e=>{
  if (e.key===KEY && e.newValue) {
    state=JSON.parse(e.newValue);
    route();
  }
});
document.addEventListener("visibilitychange",tick);
window.addEventListener("pageshow",tick);
route();
setInterval(tick,500);
