// 마감노트 DueNote — MVP R01~R10 (설계: docs/06_design.md)
(function () {
  "use strict";

  const STORAGE_KEY = "duenote.items.v1";
  const BACKUP_KEY = "duenote.items.backup";
  const URGENT_MS = 72 * 60 * 60 * 1000; // R04: 72시간
  const DAY_MS = 24 * 60 * 60 * 1000;
  const TYPES = ["과제", "시험", "발표", "기타"];

  // ---------- 날짜 계산 (R03, R04) ----------
  // "YYYY-MM-DDTHH:mm" → 현지 시각 Date
  function parseDue(due) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(due || "");
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  // 달력 날짜 차이(일). Math.round로 서머타임 등 23/25시간 날을 흡수
  function dayDiff(dueDate, now) {
    return Math.round((startOfDay(dueDate) - startOfDay(now)) / DAY_MS);
  }
  function ddayLabel(dueDate, now) {
    const n = dayDiff(dueDate, now);
    if (n === 0) return "D-Day";
    return n > 0 ? "D-" + n : "D+" + (-n);
  }
  // "overdue" | "urgent" | "normal"
  function status(item, now) {
    if (item.done) return "normal";
    const left = parseDue(item.due) - now;
    if (left < 0) return "overdue";
    if (left <= URGENT_MS) return "urgent";
    return "normal";
  }
  function formatDue(d) {
    const w = "일월화수목금토"[d.getDay()];
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}(${w}) ${hh}:${mm}`;
  }

  // ---------- 저장 (R05) ----------
  let storageOk = true;
  function warn(msg) {
    const el = document.getElementById("storageWarning");
    el.textContent = msg;
    el.hidden = false;
  }
  function isValidItem(x) {
    return x && typeof x.id === "string" && typeof x.subject === "string" && typeof x.title === "string"
      && TYPES.includes(x.type) && parseDue(x.due) !== null && typeof x.done === "boolean";
  }
  function load() {
    let raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      storageOk = false;
      warn("이 브라우저에서는 저장소를 쓸 수 없어 기록이 저장되지 않아요. (사생활 보호 모드인지 확인해 주세요)");
      return [];
    }
    if (!raw) return [];
    try {
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) throw new Error("not array");
      return data.filter(isValidItem);
    } catch (e) {
      try { localStorage.setItem(BACKUP_KEY, raw); } catch (_) { /* ignore */ }
      warn("저장된 기록을 읽을 수 없어 빈 목록으로 시작해요. 원본은 백업해 두었어요.");
      return [];
    }
  }
  function save() {
    if (!storageOk) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      storageOk = false;
      warn("기록을 저장하지 못했어요. 새로고침하면 최근 변경이 사라질 수 있어요.");
    }
  }

  // ---------- 상태 ----------
  let items = load();
  let editingId = null;
  let filterSubject = "";

  const $ = id => document.getElementById(id);
  const form = $("itemForm"), fSubject = $("fSubject"), fTitle = $("fTitle"), fType = $("fType"),
    fDate = $("fDate"), fTime = $("fTime"), formError = $("formError"), submitBtn = $("submitBtn"),
    cancelBtn = $("cancelBtn"), formTitle = $("formTitle"), subjectFilter = $("subjectFilter");

  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  // ---------- 입력 검증 (R01, R07) ----------
  function readForm() {
    [fSubject, fTitle, fDate].forEach(el => el.classList.remove("invalid"));
    const subject = fSubject.value.trim();
    const title = fTitle.value.trim();
    const date = fDate.value;
    const time = fTime.value || "23:59";
    const checks = [[subject, fSubject, "과목을"], [title, fTitle, "제목을"], [date, fDate, "마감일을"]];
    for (const [val, el, name] of checks) {
      if (!val) {
        el.classList.add("invalid");
        el.focus();
        formError.textContent = name + " 입력해 주세요.";
        return null;
      }
    }
    const due = `${date}T${time}`;
    if (!parseDue(due)) {
      fDate.classList.add("invalid");
      formError.textContent = "마감일 형식이 올바르지 않아요.";
      return null;
    }
    formError.textContent = "";
    return { subject: subject.slice(0, 30), title: title.slice(0, 60), type: TYPES.includes(fType.value) ? fType.value : "과제", due };
  }

  function resetForm(keepSubject) {
    const subj = fSubject.value;
    form.reset();
    if (keepSubject) fSubject.value = subj;
    [fSubject, fTitle, fDate].forEach(el => el.classList.remove("invalid"));
    formError.textContent = "";
  }

  function exitEdit() {
    editingId = null;
    submitBtn.textContent = "추가";
    cancelBtn.hidden = true;
    formTitle.textContent = "마감 추가하기";
    form.closest(".card").classList.remove("editing");
  }

  form.addEventListener("submit", e => {
    e.preventDefault();
    const data = readForm();
    if (!data) return;
    if (editingId) { // R07
      const it = items.find(x => x.id === editingId);
      if (it) Object.assign(it, data);
      exitEdit();
      resetForm(false);
    } else { // R01
      items.push({ id: newId(), ...data, done: false });
      resetForm(true);
      fTitle.focus();
    }
    save();
    render();
  });

  cancelBtn.addEventListener("click", () => { exitEdit(); resetForm(false); });

  function startEdit(id) {
    const it = items.find(x => x.id === id);
    if (!it) return;
    editingId = id;
    fSubject.value = it.subject;
    fTitle.value = it.title;
    fType.value = it.type;
    fDate.value = it.due.slice(0, 10);
    fTime.value = it.due.slice(11, 16);
    formError.textContent = "";
    submitBtn.textContent = "저장";
    cancelBtn.hidden = false;
    formTitle.textContent = "마감 수정하기";
    form.closest(".card").classList.add("editing");
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    fTitle.focus();
  }

  // ---------- 삭제 2단계 (R08) ----------
  function armDelete(btn, id) {
    if (btn.dataset.armed === "1") {
      items = items.filter(x => x.id !== id);
      if (editingId === id) { exitEdit(); resetForm(false); }
      save();
      render();
      return;
    }
    btn.dataset.armed = "1";
    btn.textContent = "정말 삭제";
    btn.classList.add("danger");
    btn._timer = setTimeout(() => {
      btn.dataset.armed = "";
      btn.textContent = "삭제";
      btn.classList.remove("danger");
    }, 3000);
  }

  // ---------- 렌더링 ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text; // 항상 텍스트로 표시 (HTML 해석 안 함)
    return e;
  }

  function renderItem(it, now) {
    const d = parseDue(it.due);
    const st = status(it, now);
    const li = el("li", "item" + (st !== "normal" ? " " + st : ""));
    li.dataset.id = it.id;

    const cb = el("input");
    cb.type = "checkbox";
    cb.checked = it.done;
    cb.setAttribute("aria-label", (it.done ? "완료 취소: " : "완료 처리: ") + it.title);
    cb.addEventListener("change", () => { it.done = cb.checked; save(); render(); }); // R06

    const main = el("div", "main");
    const line1 = el("div", "line1");
    line1.append(el("span", "tag", it.type), el("span", "subject", it.subject));
    if (st === "urgent") line1.append(el("span", "state urgent", "임박"));
    if (st === "overdue") line1.append(el("span", "state overdue", "지남"));
    main.append(line1, el("div", "title", it.title), el("div", "meta", "마감 " + formatDue(d)));

    const side = el("div", "side");
    side.append(el("span", "dday", ddayLabel(d, now)));
    const btns = el("div", "btns");
    const edit = el("button", "edit", "수정");
    edit.type = "button";
    edit.addEventListener("click", () => startEdit(it.id));
    const del = el("button", "del", "삭제");
    del.type = "button";
    del.addEventListener("click", () => armDelete(del, it.id));
    btns.append(edit, del);
    side.append(btns);

    li.append(cb, main, side);
    return li;
  }

  function byDue(a, b) { return parseDue(a.due) - parseDue(b.due); } // Array.sort는 안정 정렬 → 동률은 등록순

  function renderFilter() {
    const subjects = [...new Set(items.map(x => x.subject))].sort((a, b) => a.localeCompare(b, "ko"));
    if (filterSubject && !subjects.includes(filterSubject)) filterSubject = ""; // R09: 과목이 사라지면 전체로
    subjectFilter.replaceChildren(new Option("전체", ""));
    subjects.forEach(s => subjectFilter.append(new Option(s, s)));
    subjectFilter.value = filterSubject;
  }

  function render() {
    const now = new Date();
    renderFilter();
    const visible = items.filter(x => !filterSubject || x.subject === filterSubject);
    const pending = visible.filter(x => !x.done).sort(byDue);
    const done = visible.filter(x => x.done).sort(byDue);

    $("pendingList").replaceChildren(...pending.map(it => renderItem(it, now)));
    $("doneList").replaceChildren(...done.map(it => renderItem(it, now)));
    $("emptyPending").hidden = pending.length > 0;
    $("doneCount").textContent = `(${done.length})`;

    // R10
    $("statPending").textContent = pending.length;
    $("statUrgent").textContent = pending.filter(x => status(x, now) === "urgent").length;
    $("statOverdue").textContent = pending.filter(x => status(x, now) === "overdue").length;
  }

  subjectFilter.addEventListener("change", () => { filterSubject = subjectFilter.value; render(); });

  // 열어 둔 상태에서도 D-day·강조 갱신 (설계 5.3)
  setInterval(() => { if (!document.hidden) render(); }, 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });

  render();

  // 테스트용 순수 함수 노출 (화면 동작에는 영향 없음)
  window.DueNote = { parseDue, dayDiff, ddayLabel, status };
})();
