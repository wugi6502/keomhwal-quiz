function $(id) {
  return document.getElementById(id);
}

const startScreen = $("start-screen");
const quizScreen = $("quiz-screen");
const resultScreen = $("result-screen");
const mockScreen = $("mock-screen");
const mockResultScreen = $("mock-result-screen");
const wrongListScreen = $("wrong-list-screen");
const errorScreen = $("error-screen");
const allScreens = [
  startScreen,
  quizScreen,
  resultScreen,
  mockScreen,
  mockResultScreen,
  wrongListScreen,
  errorScreen,
];

const startBtn = $("start-btn");
const nextBtn = $("next-btn");
const retryBtn = $("retry-btn");
const homeBtn = $("home-btn");
const quizQuitBtn = $("quiz-quit-btn");
const choicesEl = $("choices");
const feedbackEl = $("feedback");
const resultLabelEl = $("result-label");
const explanationEl = $("explanation");
const questionTextEl = $("question-text");
const modeBadgeEl = $("mode-badge");
const subjectBadgeEl = $("subject-badge");
const partBadgeEl = $("part-badge");
const progressTextEl = $("progress-text");
const progressFillEl = $("progress-fill");
const scoreLiveEl = $("score-live");
const resultKickerEl = $("result-kicker");
const finalTitleEl = $("final-title");
const finalScoreEl = $("final-score");
const finalDetailEl = $("final-detail");
const errorMessageEl = $("error-message");
const bankCountEl = $("bank-count");
const historyPanel = $("history-panel");
const historySummaryEl = $("history-summary");
const historySubjectsEl = $("history-subjects");
const historyPartsEl = $("history-parts");
const sessionSubjectsEl = $("session-subjects");
const sessionPartsEl = $("session-parts");

const wrongSummaryEl = $("wrong-summary");
const wrongStartBtn = $("wrong-start-btn");
const wrongListBtn = $("wrong-list-btn");
const wrongListSummaryEl = $("wrong-list-summary");
const wrongListEl = $("wrong-list");
const wrongListStartBtn = $("wrong-list-start-btn");
const wrongListHomeBtn = $("wrong-list-home-btn");

const mockStartBtn = $("mock-start-btn");
const mockResumeBtn = $("mock-resume-btn");
const mockResumeMetaEl = $("mock-resume-meta");
const mockHistoryWrap = $("mock-history-wrap");
const mockHistoryEl = $("mock-history");
const mockTimerEl = $("mock-timer");
const mockAnsweredEl = $("mock-answered");
const mockProgressFillEl = $("mock-progress-fill");
const mockNumberEl = $("mock-number");
const mockSubjectBadgeEl = $("mock-subject-badge");
const mockPartBadgeEl = $("mock-part-badge");
const mockQuestionTextEl = $("mock-question-text");
const mockChoicesEl = $("mock-choices");
const mockPrevBtn = $("mock-prev-btn");
const mockNextBtn = $("mock-next-btn");
const mockGridWrap = $("mock-grid-wrap");
const mockGridEl = $("mock-grid");
const mockSubmitBtn = $("mock-submit-btn");
const mockQuitBtn = $("mock-quit-btn");
const mockFinalTitleEl = $("mock-final-title");
const mockFinalScoreEl = $("mock-final-score");
const mockFinalDetailEl = $("mock-final-detail");
const mockSubjectScoresEl = $("mock-subject-scores");
const mockWrongNoteEl = $("mock-wrong-note");
const mockWrongListEl = $("mock-wrong-list");
const mockAgainBtn = $("mock-again-btn");
const mockHomeBtn = $("mock-home-btn");

const labels = ["①", "②", "③", "④"];
// 기존 누적 정답률 기록. 키와 형식을 바꾸지 않아야 예전 기록이 유지됩니다.
const STORAGE_KEY = "keomhwal-quiz-stats-v1";
const WRONG_KEY = "keomhwal-quiz-wrong-v1";
const MOCK_KEY = "keomhwal-quiz-mock-progress-v1";
const MOCK_HISTORY_KEY = "keomhwal-quiz-mock-history-v1";
const PER_SUBJECT = 10;
const MOCK_PER_SUBJECT = 20;
const MOCK_MINUTES = 60;
const SUBJECTS = [
  "1과목 컴퓨터 일반",
  "2과목 스프레드시트 일반",
  "3과목 데이터베이스 일반",
];

let bank = [];
let bankById = {};
// 연습/오답 회차: 각 항목은 { q, order } (order는 보기를 섞은 순서)
let sessionQuestions = [];
let currentIndex = 0;
let correctCount = 0;
let answered = false;
let sessionLog = [];
let sessionMode = "practice"; // "practice" 또는 "review"
let reviewCleared = 0;

let mock = null; // 진행 중인 모의고사
let mockTimerId = null;

function show(screen) {
  allScreens.forEach(function (el) {
    el.classList.add("hidden");
  });
  screen.classList.remove("hidden");
  window.scrollTo(0, 0);
}

function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

// 보기 순서를 섞습니다. 문제은행의 정답이 한 번호에 몰려 있어도
// 화면에서는 정답 위치가 고르게 나오도록 하기 위해서입니다.
function makeOrder(q) {
  const idx = q.choices.map(function (_, i) {
    return i;
  });
  return shuffle(idx);
}

function displayAnswer(q, order) {
  // 화면 번호(1~4)로 바꾼 정답
  return order.indexOf(q.answer - 1) + 1;
}

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // 저장 공간이 없거나 사생활 보호 모드일 때는 저장만 건너뜁니다.
  }
}

/* ---------- 누적 정답률 ---------- */

function loadStats() {
  const data = readJSON(STORAGE_KEY);
  if (!data || !Array.isArray(data.answers)) {
    return { sessions: 0, answers: [] };
  }
  if (typeof data.sessions !== "number") {
    data.sessions = 0;
  }
  return data;
}

function saveStats(stats) {
  writeJSON(STORAGE_KEY, stats);
}

function recordStats(log) {
  const stats = loadStats();
  stats.sessions += 1;
  stats.answers = stats.answers.concat(log);
  saveStats(stats);
}

function tally(answers) {
  const subjects = {};
  const parts = {};
  answers.forEach(function (item) {
    if (!subjects[item.subject]) {
      subjects[item.subject] = { correct: 0, total: 0 };
    }
    subjects[item.subject].total += 1;
    if (item.correct) {
      subjects[item.subject].correct += 1;
    }
    const key = item.subject + "||" + item.part;
    if (!parts[key]) {
      parts[key] = {
        subject: item.subject,
        part: item.part,
        correct: 0,
        total: 0,
      };
    }
    parts[key].total += 1;
    if (item.correct) {
      parts[key].correct += 1;
    }
  });
  return { subjects: subjects, parts: parts };
}

function pct(correct, total) {
  if (!total) {
    return 0;
  }
  return Math.round((correct / total) * 100);
}

function fillClass(percent) {
  if (percent < 40) {
    return "stat-fill low";
  }
  if (percent < 60) {
    return "stat-fill mid";
  }
  return "stat-fill";
}

function renderStatRows(container, rows) {
  container.innerHTML = "";
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "아직 기록이 없습니다.";
    container.appendChild(empty);
    return;
  }
  rows.forEach(function (row) {
    const wrap = document.createElement("div");
    wrap.className = "stat-row";
    const label = document.createElement("div");
    label.className = "stat-label";
    const name = document.createElement("strong");
    name.textContent = row.label;
    const meta = document.createElement("span");
    meta.className = "stat-meta";
    meta.textContent =
      row.meta ||
      row.correct + "/" + row.total + " · " + pct(row.correct, row.total) + "%";
    label.appendChild(name);
    label.appendChild(meta);
    const track = document.createElement("div");
    track.className = "stat-track";
    const fill = document.createElement("div");
    const percent =
      typeof row.percent === "number" ? row.percent : pct(row.correct, row.total);
    fill.className = fillClass(percent);
    fill.style.width = percent + "%";
    track.appendChild(fill);
    wrap.appendChild(label);
    wrap.appendChild(track);
    container.appendChild(wrap);
  });
}

function subjectRows(subjects) {
  return SUBJECTS.map(function (name) {
    const s = subjects[name] || { correct: 0, total: 0 };
    return { label: name, correct: s.correct, total: s.total };
  }).filter(function (row) {
    return row.total > 0;
  });
}

function partRows(parts, weakestFirst) {
  const rows = Object.keys(parts).map(function (key) {
    const p = parts[key];
    return {
      label: p.part + " (" + p.subject + ")",
      correct: p.correct,
      total: p.total,
      rate: pct(p.correct, p.total),
    };
  });
  rows.sort(function (a, b) {
    if (weakestFirst) {
      if (a.rate !== b.rate) {
        return a.rate - b.rate;
      }
    } else if (a.rate !== b.rate) {
      return b.rate - a.rate;
    }
    return a.label.localeCompare(b.label, "ko");
  });
  return rows;
}

function renderHistory() {
  const stats = loadStats();
  if (!stats.answers.length) {
    historyPanel.classList.add("hidden");
    return;
  }
  const t = tally(stats.answers);
  historyPanel.classList.remove("hidden");
  historySummaryEl.textContent =
    "지금까지 " +
    stats.sessions +
    "회차, " +
    stats.answers.length +
    "문항을 풀었습니다.";
  renderStatRows(historySubjectsEl, subjectRows(t.subjects));
  renderStatRows(historyPartsEl, partRows(t.parts, true).slice(0, 8));
}

/* ---------- 오답 노트 ---------- */

function loadWrong() {
  const data = readJSON(WRONG_KEY);
  if (!data || typeof data.items !== "object" || data.items === null) {
    return { items: {} };
  }
  return data;
}

function saveWrong(data) {
  writeJSON(WRONG_KEY, data);
}

// 틀리면 오답 노트에 넣고, 맞히면 오답 노트에서 뺍니다.
// 오답 노트에서 빠졌으면 true를 돌려줍니다.
function updateWrong(id, isCorrect) {
  const data = loadWrong();
  const key = String(id);
  let removed = false;
  if (isCorrect) {
    if (data.items[key]) {
      delete data.items[key];
      removed = true;
    }
  } else {
    const prev = data.items[key] || { count: 0 };
    data.items[key] = { count: prev.count + 1, last: Date.now() };
  }
  saveWrong(data);
  return removed;
}

function wrongEntries() {
  const items = loadWrong().items;
  return Object.keys(items)
    .filter(function (key) {
      return bankById[key];
    })
    .map(function (key) {
      return {
        q: bankById[key],
        count: items[key].count || 1,
        last: items[key].last || 0,
      };
    });
}

function renderWrongPanel() {
  const n = wrongEntries().length;
  if (n === 0) {
    wrongSummaryEl.textContent =
      "아직 틀린 문제가 없어요. 연습이나 모의고사에서 틀린 문제가 여기에 모입니다.";
    wrongStartBtn.disabled = true;
    wrongListBtn.disabled = true;
  } else {
    wrongSummaryEl.textContent =
      "다시 볼 문제 " +
      n +
      "문항이 있어요. 다시 풀어서 맞히면 오답 노트에서 빠집니다.";
    wrongStartBtn.disabled = false;
    wrongListBtn.disabled = false;
  }
  wrongStartBtn.textContent = n ? "오답만 다시 풀기 (" + n + "문항)" : "오답만 다시 풀기";
}

// 문제, 정답, (내 답), 해설을 카드로 보여 줍니다.
function renderReviewItems(container, items) {
  container.innerHTML = "";
  items.forEach(function (item, i) {
    const q = item.q;
    const box = document.createElement("div");
    box.className = "review-item";

    const head = document.createElement("p");
    head.className = "review-head";
    head.textContent =
      (item.title || i + 1 + ".") + " " + q.subject + " · " + q.part;
    box.appendChild(head);

    const question = document.createElement("p");
    question.className = "review-question";
    question.textContent = q.question;
    box.appendChild(question);

    const order = item.order || q.choices.map(function (_, k) {
      return k;
    });
    const list = document.createElement("ol");
    list.className = "review-choices";
    order.forEach(function (orig, pos) {
      const li = document.createElement("li");
      li.textContent = labels[pos] + " " + q.choices[orig];
      if (orig === q.answer - 1) {
        li.className = "is-answer";
      } else if (item.picked === orig + 1) {
        li.className = "is-picked";
      }
      list.appendChild(li);
    });
    box.appendChild(list);

    const mine = document.createElement("p");
    mine.className = "review-mine";
    if (item.showPicked) {
      mine.textContent = item.picked
        ? "내 답: " + labels[order.indexOf(item.picked - 1)] + " · 정답: " +
          labels[order.indexOf(q.answer - 1)]
        : "안 푼 문항 · 정답: " + labels[order.indexOf(q.answer - 1)];
    } else {
      mine.textContent =
        "정답: " +
        labels[order.indexOf(q.answer - 1)] +
        (item.count ? " · 틀린 횟수 " + item.count + "번" : "");
    }
    box.appendChild(mine);

    const exp = document.createElement("p");
    exp.className = "review-exp";
    exp.textContent = q.explanation;
    box.appendChild(exp);

    container.appendChild(box);
  });
}

function showWrongList() {
  const entries = wrongEntries();
  entries.sort(function (a, b) {
    const sa = SUBJECTS.indexOf(a.q.subject);
    const sb = SUBJECTS.indexOf(b.q.subject);
    if (sa !== sb) {
      return sa - sb;
    }
    return a.q.id - b.q.id;
  });
  wrongListSummaryEl.textContent = entries.length
    ? "모두 " + entries.length + "문항입니다. 초록색이 정답이에요."
    : "오답 노트가 비어 있어요.";
  renderReviewItems(wrongListEl, entries);
  wrongListStartBtn.disabled = entries.length === 0;
  show(wrongListScreen);
}

/* ---------- 연습 회차와 오답 다시 풀기 ---------- */

function pickSession(all) {
  const picked = [];
  for (let i = 0; i < SUBJECTS.length; i += 1) {
    const subject = SUBJECTS[i];
    const pool = all.filter(function (q) {
      return q.subject === subject;
    });
    if (pool.length < PER_SUBJECT) {
      throw new Error("not-enough:" + subject);
    }
    picked.push.apply(picked, shuffle(pool).slice(0, PER_SUBJECT));
  }
  return picked;
}

function loadQuestions() {
  return fetch("questions.json").then(function (response) {
    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }
    return response.json();
  });
}

function beginSession(questions, mode) {
  sessionQuestions = questions.map(function (q) {
    return { q: q, order: makeOrder(q) };
  });
  sessionMode = mode;
  currentIndex = 0;
  correctCount = 0;
  answered = false;
  sessionLog = [];
  reviewCleared = 0;
  modeBadgeEl.classList.toggle("hidden", mode !== "review");
  show(quizScreen);
  renderQuestion();
}

function startQuiz() {
  let picked;
  try {
    picked = pickSession(bank);
  } catch (err) {
    errorMessageEl.textContent =
      "문제은행이 부족합니다. 과목마다 최소 10문항이 필요합니다.";
    show(errorScreen);
    return;
  }
  beginSession(picked, "practice");
}

function startReview() {
  const entries = wrongEntries();
  if (!entries.length) {
    goHome();
    return;
  }
  beginSession(
    shuffle(
      entries.map(function (e) {
        return e.q;
      })
    ),
    "review"
  );
}

function buildChoiceButtons(container, q, order, onPick) {
  container.innerHTML = "";
  order.forEach(function (orig, pos) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.dataset.number = String(pos + 1);

    const num = document.createElement("span");
    num.className = "choice-num";
    num.textContent = labels[pos];

    const body = document.createElement("span");
    body.className = "choice-text";
    body.textContent = q.choices[orig];

    button.appendChild(num);
    button.appendChild(body);
    button.addEventListener("click", function () {
      onPick(pos + 1);
    });
    container.appendChild(button);
  });
}

function renderQuestion() {
  const item = sessionQuestions[currentIndex];
  const q = item.q;
  answered = false;
  feedbackEl.classList.add("hidden");
  nextBtn.textContent =
    currentIndex === sessionQuestions.length - 1 ? "결과 보기" : "다음";

  progressTextEl.textContent =
    currentIndex + 1 + " / " + sessionQuestions.length;
  scoreLiveEl.textContent = "맞힌 수 " + correctCount;
  progressFillEl.style.width =
    ((currentIndex + 1) / sessionQuestions.length) * 100 + "%";

  subjectBadgeEl.textContent = q.subject;
  partBadgeEl.textContent = q.part;
  questionTextEl.textContent = q.question;

  buildChoiceButtons(choicesEl, q, item.order, selectChoice);
  window.scrollTo(0, 0);
}

function selectChoice(selected) {
  if (answered) {
    return;
  }
  answered = true;

  const item = sessionQuestions[currentIndex];
  const q = item.q;
  const answer = displayAnswer(q, item.order);
  const isCorrect = selected === answer;
  if (isCorrect) {
    correctCount += 1;
    scoreLiveEl.textContent = "맞힌 수 " + correctCount;
  }

  sessionLog.push({
    id: q.id,
    subject: q.subject,
    part: q.part,
    correct: isCorrect,
  });
  if (updateWrong(q.id, isCorrect)) {
    reviewCleared += 1;
  }

  const buttons = choicesEl.querySelectorAll(".choice");
  buttons.forEach(function (button) {
    const number = Number(button.dataset.number);
    button.disabled = true;
    if (number === answer) {
      button.classList.add("correct");
    } else if (number === selected) {
      button.classList.add("wrong");
    }
  });

  if (isCorrect) {
    resultLabelEl.textContent =
      sessionMode === "review"
        ? "정답입니다 · 오답 노트에서 뺐어요"
        : "정답입니다";
  } else {
    resultLabelEl.textContent = "오답입니다 · 오답 노트에 담았어요";
  }
  resultLabelEl.className =
    "result-label " + (isCorrect ? "is-correct" : "is-wrong");
  explanationEl.textContent = q.explanation;
  feedbackEl.classList.remove("hidden");
  nextBtn.focus();
}

function goNext() {
  if (!answered) {
    return;
  }
  if (currentIndex >= sessionQuestions.length - 1) {
    showResult();
    return;
  }
  currentIndex += 1;
  renderQuestion();
}

function quitQuiz() {
  if (sessionLog.length && !window.confirm("이 회차를 그만두고 처음으로 갈까요?")) {
    return;
  }
  goHome();
}

function showResult() {
  const total = sessionQuestions.length;
  finalScoreEl.textContent = correctCount + " / " + total;
  const avg = pct(correctCount, total);
  const t = tally(sessionLog);

  if (sessionMode === "review") {
    const left = wrongEntries().length;
    resultKickerEl.textContent = "오답 다시 풀기";
    finalTitleEl.textContent = left ? "한 번 더 볼까요?" : "오답을 모두 정리했어요!";
    finalDetailEl.textContent =
      total +
      "문항 중 " +
      reviewCleared +
      "문항을 맞혀서 오답 노트에서 뺐어요. 남은 오답은 " +
      left +
      "문항입니다.";
    retryBtn.textContent = "남은 오답 다시 풀기";
    retryBtn.classList.toggle("hidden", left === 0);
  } else {
    const subjectFail = SUBJECTS.filter(function (name) {
      const s = t.subjects[name];
      return s && pct(s.correct, s.total) < 40;
    });
    let passText = "연습 회차 기준 평균 " + avg + "%입니다.";
    if (avg >= 60 && subjectFail.length === 0) {
      passText = "연습 회차 기준으로 합격선(평균 60%, 과목 40%)을 넘었습니다.";
    } else if (subjectFail.length) {
      passText =
        "평균 " +
        avg +
        "%입니다. " +
        subjectFail.join(", ") +
        "이(가) 과목 과락(40% 미만)입니다.";
    }
    resultKickerEl.textContent = "이번 회차";
    finalTitleEl.textContent = "수고했어요!";
    finalDetailEl.textContent =
      "전체 " +
      total +
      "문제 중 " +
      correctCount +
      "문제를 맞혔어요. " +
      passText;
    retryBtn.textContent = "다른 문제로 다시 풀기";
    retryBtn.classList.remove("hidden");
    // 오답 다시 풀기는 같은 문제를 반복하므로 누적 정답률에는 넣지 않습니다.
    recordStats(sessionLog);
  }

  renderStatRows(sessionSubjectsEl, subjectRows(t.subjects));
  renderStatRows(sessionPartsEl, partRows(t.parts, true));
  renderHistory();
  show(resultScreen);
}

function retry() {
  if (sessionMode === "review") {
    startReview();
  } else {
    startQuiz();
  }
}

/* ---------- 실전 모의고사 ---------- */

function saveMock() {
  if (!mock) {
    localStorage.removeItem(MOCK_KEY);
    return;
  }
  writeJSON(MOCK_KEY, mock);
}

function loadMock() {
  const data = readJSON(MOCK_KEY);
  if (
    !data ||
    !Array.isArray(data.ids) ||
    !Array.isArray(data.orders) ||
    !Array.isArray(data.answers) ||
    typeof data.endsAt !== "number"
  ) {
    return null;
  }
  const ok = data.ids.every(function (id) {
    return bankById[String(id)];
  });
  if (!ok || data.ids.length !== data.orders.length) {
    return null;
  }
  if (typeof data.current !== "number") {
    data.current = 0;
  }
  return data;
}

function mockQuestion(i) {
  return bankById[String(mock.ids[i])];
}

function startMock() {
  const existing = loadMock();
  if (
    existing &&
    existing.endsAt > Date.now() &&
    !window.confirm("진행 중인 모의고사가 있어요. 버리고 새로 시작할까요?")
  ) {
    return;
  }
  const ids = [];
  for (let i = 0; i < SUBJECTS.length; i += 1) {
    const pool = bank.filter(function (q) {
      return q.subject === SUBJECTS[i];
    });
    if (pool.length < MOCK_PER_SUBJECT) {
      errorMessageEl.textContent =
        "문제은행이 부족합니다. 모의고사는 과목마다 최소 20문항이 필요합니다.";
      show(errorScreen);
      return;
    }
    shuffle(pool)
      .slice(0, MOCK_PER_SUBJECT)
      .forEach(function (q) {
        ids.push(q.id);
      });
  }
  const now = Date.now();
  mock = {
    ids: ids,
    orders: ids.map(function (id) {
      return makeOrder(bankById[String(id)]);
    }),
    answers: ids.map(function () {
      return null;
    }),
    startedAt: now,
    endsAt: now + MOCK_MINUTES * 60 * 1000,
    current: 0,
  };
  saveMock();
  openMock();
}

function resumeMock() {
  mock = loadMock();
  if (!mock) {
    goHome();
    return;
  }
  if (mock.endsAt <= Date.now()) {
    finishMock(true);
    return;
  }
  openMock();
}

function openMock() {
  mockGridWrap.open = false;
  show(mockScreen);
  renderMockQuestion();
  startTimer();
}

function startTimer() {
  stopTimer();
  tickTimer();
  mockTimerId = window.setInterval(tickTimer, 1000);
}

function stopTimer() {
  if (mockTimerId) {
    window.clearInterval(mockTimerId);
    mockTimerId = null;
  }
}

function formatTime(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

function tickTimer() {
  if (!mock) {
    stopTimer();
    return;
  }
  const left = mock.endsAt - Date.now();
  mockTimerEl.textContent = formatTime(left);
  mockTimerEl.classList.toggle("is-low", left <= 5 * 60 * 1000);
  if (left <= 0) {
    finishMock(true);
  }
}

function answeredCount() {
  return mock.answers.filter(function (a) {
    return a !== null;
  }).length;
}

function renderMockQuestion() {
  const i = mock.current;
  const q = mockQuestion(i);
  const order = mock.orders[i];
  const total = mock.ids.length;

  mockNumberEl.textContent = i + 1 + "번";
  mockSubjectBadgeEl.textContent = q.subject;
  mockPartBadgeEl.textContent = q.part;
  mockQuestionTextEl.textContent = q.question;

  buildChoiceButtons(mockChoicesEl, q, order, pickMockChoice);
  const picked = mock.answers[i];
  if (picked !== null) {
    const pos = order.indexOf(picked - 1) + 1;
    const btn = mockChoicesEl.querySelector('[data-number="' + pos + '"]');
    if (btn) {
      btn.classList.add("selected");
    }
  }

  mockPrevBtn.disabled = i === 0;
  mockNextBtn.textContent = i === total - 1 ? "마지막 문항" : "다음";
  mockNextBtn.disabled = i === total - 1;
  mockAnsweredEl.textContent = answeredCount() + " / " + total + " 답함";
  mockProgressFillEl.style.width = (answeredCount() / total) * 100 + "%";
  renderMockGrid();
}

function renderMockGrid() {
  mockGridEl.innerHTML = "";
  let lastSubject = "";
  mock.ids.forEach(function (id, i) {
    const q = mockQuestion(i);
    if (q.subject !== lastSubject) {
      lastSubject = q.subject;
      const title = document.createElement("p");
      title.className = "grid-title";
      title.textContent = q.subject;
      mockGridEl.appendChild(title);
    }
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "grid-cell";
    if (mock.answers[i] !== null) {
      cell.classList.add("done");
    }
    if (i === mock.current) {
      cell.classList.add("current");
    }
    cell.textContent = String(i + 1);
    cell.addEventListener("click", function () {
      mock.current = i;
      saveMock();
      mockGridWrap.open = false;
      renderMockQuestion();
      window.scrollTo(0, 0);
    });
    mockGridEl.appendChild(cell);
  });
}

function pickMockChoice(position) {
  if (!mock || mock.endsAt <= Date.now()) {
    return;
  }
  const i = mock.current;
  const orig = mock.orders[i][position - 1] + 1; // 문제은행 기준 번호
  mock.answers[i] = orig;
  saveMock();
  renderMockQuestion();
}

function moveMock(step) {
  const next = mock.current + step;
  if (next < 0 || next >= mock.ids.length) {
    return;
  }
  mock.current = next;
  saveMock();
  renderMockQuestion();
  window.scrollTo(0, 0);
}

function submitMock() {
  if (!mock) {
    return;
  }
  const left = mock.ids.length - answeredCount();
  const msg = left
    ? "안 푼 문항이 " + left + "개 있어요. 그래도 제출하고 채점할까요?"
    : "제출하고 채점할까요?";
  if (!window.confirm(msg)) {
    return;
  }
  finishMock(false);
}

function quitMock() {
  if (!window.confirm("지금까지 고른 답이 사라지고 채점도 하지 않아요. 그만둘까요?")) {
    return;
  }
  stopTimer();
  mock = null;
  saveMock();
  goHome();
}

function finishMock(timeUp) {
  if (!mock) {
    return;
  }
  stopTimer();
  const done = mock;
  mock = null;
  saveMock();

  const log = [];
  const per = {};
  SUBJECTS.forEach(function (s) {
    per[s] = { correct: 0, total: 0 };
  });
  const wrongItems = [];
  done.ids.forEach(function (id, i) {
    const q = bankById[String(id)];
    const picked = done.answers[i];
    const isCorrect = picked === q.answer;
    per[q.subject].total += 1;
    if (isCorrect) {
      per[q.subject].correct += 1;
    } else {
      wrongItems.push({
        q: q,
        order: done.orders[i],
        picked: picked,
        showPicked: true,
        title: i + 1 + "번",
      });
    }
    log.push({ id: q.id, subject: q.subject, part: q.part, correct: isCorrect });
    updateWrong(q.id, isCorrect);
  });

  const scores = SUBJECTS.map(function (s) {
    return pct(per[s].correct, per[s].total);
  });
  const avg =
    Math.round(
      (scores.reduce(function (a, b) {
        return a + b;
      }, 0) /
        scores.length) *
        10
    ) / 10;
  const failed = SUBJECTS.filter(function (s, k) {
    return scores[k] < 40;
  });
  const passed = failed.length === 0 && avg >= 60;
  const correctTotal = log.filter(function (x) {
    return x.correct;
  }).length;

  recordStats(log);
  const history = readJSON(MOCK_HISTORY_KEY);
  const list = Array.isArray(history) ? history : [];
  list.push({
    at: Date.now(),
    scores: scores,
    avg: avg,
    passed: passed,
    correct: correctTotal,
    total: log.length,
    timeUp: timeUp,
  });
  writeJSON(MOCK_HISTORY_KEY, list.slice(-20));

  mockFinalTitleEl.textContent = passed ? "합격입니다!" : "불합격입니다";
  mockFinalTitleEl.className = "final-title " + (passed ? "is-pass" : "is-fail");
  mockFinalScoreEl.textContent = "평균 " + avg + "점";
  let detail =
    log.length + "문항 중 " + correctTotal + "문항을 맞혔어요. ";
  if (passed) {
    detail += "세 과목 모두 40점 이상이고 평균이 60점 이상이에요.";
  } else if (failed.length) {
    detail +=
      failed.join(", ") +
      "이(가) 과락(40점 미만)이에요." +
      (avg < 60 ? " 평균도 60점에 못 미쳐요." : "");
  } else {
    detail += "과락은 없지만 평균이 60점에 못 미쳐요.";
  }
  if (timeUp) {
    detail = "시간이 끝나 자동으로 채점했어요. " + detail;
  }
  mockFinalDetailEl.textContent = detail;

  renderStatRows(
    mockSubjectScoresEl,
    SUBJECTS.map(function (s, k) {
      return {
        label: s,
        percent: scores[k],
        meta:
          scores[k] +
          "점 (" +
          per[s].correct +
          "/" +
          per[s].total +
          ")" +
          (scores[k] < 40 ? " · 과락" : ""),
      };
    })
  );

  mockWrongNoteEl.textContent = wrongItems.length
    ? "틀리거나 안 푼 " +
      wrongItems.length +
      "문항을 오답 노트에 담았어요. 초록색이 정답, 빨간색이 내가 고른 답이에요."
    : "모두 맞혔어요!";
  renderReviewItems(mockWrongListEl, wrongItems);
  renderHistory();
  show(mockResultScreen);
}

function renderMockStart() {
  const saved = loadMock();
  if (saved && saved.endsAt > Date.now()) {
    const answeredN = saved.answers.filter(function (a) {
      return a !== null;
    }).length;
    mockResumeBtn.classList.remove("hidden");
    mockResumeMetaEl.classList.remove("hidden");
    mockResumeMetaEl.textContent =
      "남은 시간 " +
      formatTime(saved.endsAt - Date.now()) +
      " · " +
      answeredN +
      " / " +
      saved.ids.length +
      " 답함. 앱을 닫아도 시간은 계속 흘러요.";
  } else {
    mockResumeBtn.classList.add("hidden");
    mockResumeMetaEl.classList.add("hidden");
  }

  const history = readJSON(MOCK_HISTORY_KEY);
  const list = Array.isArray(history) ? history.slice(-5).reverse() : [];
  mockHistoryEl.innerHTML = "";
  mockHistoryWrap.classList.toggle("hidden", list.length === 0);
  list.forEach(function (h) {
    const li = document.createElement("li");
    const d = new Date(h.at);
    const date =
      d.getMonth() + 1 + "/" + d.getDate() + " " +
      String(d.getHours()).padStart(2, "0") + ":" +
      String(d.getMinutes()).padStart(2, "0");
    const tag = document.createElement("span");
    tag.className = "tag " + (h.passed ? "tag-pass" : "tag-fail");
    tag.textContent = h.passed ? "합격" : "불합격";
    const text = document.createElement("span");
    text.textContent =
      date + " · 평균 " + h.avg + "점 (" + (h.scores || []).join(" / ") + ")";
    li.appendChild(tag);
    li.appendChild(text);
    mockHistoryEl.appendChild(li);
  });
}

/* ---------- 공통 ---------- */

function goHome() {
  stopTimer();
  renderHistory();
  renderWrongPanel();
  renderMockStart();
  show(startScreen);
}

function showLoadError() {
  errorMessageEl.textContent =
    "questions.json을 읽지 못했습니다. index.html을 더블클릭하지 말고, 폴더에서 로컬 서버로 열어 주세요.";
  show(errorScreen);
}

startBtn.addEventListener("click", startQuiz);
nextBtn.addEventListener("click", goNext);
retryBtn.addEventListener("click", retry);
homeBtn.addEventListener("click", goHome);
quizQuitBtn.addEventListener("click", quitQuiz);

wrongStartBtn.addEventListener("click", startReview);
wrongListBtn.addEventListener("click", showWrongList);
wrongListStartBtn.addEventListener("click", startReview);
wrongListHomeBtn.addEventListener("click", goHome);

mockStartBtn.addEventListener("click", startMock);
mockResumeBtn.addEventListener("click", resumeMock);
mockPrevBtn.addEventListener("click", function () {
  moveMock(-1);
});
mockNextBtn.addEventListener("click", function () {
  moveMock(1);
});
mockSubmitBtn.addEventListener("click", submitMock);
mockQuitBtn.addEventListener("click", quitMock);
mockAgainBtn.addEventListener("click", startMock);
mockHomeBtn.addEventListener("click", goHome);

// 휴대폰에서 다른 앱에 갔다 돌아오면 남은 시간을 바로 다시 계산합니다.
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && mock && !mockScreen.classList.contains("hidden")) {
    tickTimer();
  }
});

loadQuestions()
  .then(function (data) {
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("empty");
    }
    bank = data;
    bankById = {};
    data.forEach(function (q) {
      bankById[String(q.id)] = q;
    });
    bankCountEl.textContent = String(data.length);
    const saved = loadMock();
    if (saved && saved.endsAt <= Date.now()) {
      // 앱을 닫은 사이 시간이 끝난 모의고사는 바로 채점합니다.
      mock = saved;
      finishMock(true);
      return;
    }
    goHome();
  })
  .catch(function () {
    showLoadError();
  });
