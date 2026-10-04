const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const errorScreen = document.getElementById("error-screen");
const startBtn = document.getElementById("start-btn");
const nextBtn = document.getElementById("next-btn");
const retryBtn = document.getElementById("retry-btn");
const homeBtn = document.getElementById("home-btn");
const choicesEl = document.getElementById("choices");
const feedbackEl = document.getElementById("feedback");
const resultLabelEl = document.getElementById("result-label");
const explanationEl = document.getElementById("explanation");
const questionTextEl = document.getElementById("question-text");
const subjectBadgeEl = document.getElementById("subject-badge");
const partBadgeEl = document.getElementById("part-badge");
const progressTextEl = document.getElementById("progress-text");
const progressFillEl = document.getElementById("progress-fill");
const scoreLiveEl = document.getElementById("score-live");
const finalScoreEl = document.getElementById("final-score");
const finalDetailEl = document.getElementById("final-detail");
const errorMessageEl = document.getElementById("error-message");
const bankCountEl = document.getElementById("bank-count");
const historyPanel = document.getElementById("history-panel");
const historySummaryEl = document.getElementById("history-summary");
const historySubjectsEl = document.getElementById("history-subjects");
const historyPartsEl = document.getElementById("history-parts");
const sessionSubjectsEl = document.getElementById("session-subjects");
const sessionPartsEl = document.getElementById("session-parts");

const labels = ["①", "②", "③", "④"];
const STORAGE_KEY = "keomhwal-quiz-stats-v1";
const PER_SUBJECT = 10;
const SUBJECTS = [
  "1과목 컴퓨터 일반",
  "2과목 스프레드시트 일반",
  "3과목 데이터베이스 일반",
];

let bank = [];
let sessionQuestions = [];
let currentIndex = 0;
let correctCount = 0;
let answered = false;
let sessionLog = [];

function show(screen) {
  startScreen.classList.add("hidden");
  quizScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  errorScreen.classList.add("hidden");
  screen.classList.remove("hidden");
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

function loadStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { sessions: 0, answers: [] };
    }
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.answers)) {
      return { sessions: 0, answers: [] };
    }
    return data;
  } catch (err) {
    return { sessions: 0, answers: [] };
  }
}

function saveStats(stats) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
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
      row.correct + "/" + row.total + " · " + pct(row.correct, row.total) + "%";
    label.appendChild(name);
    label.appendChild(meta);
    const track = document.createElement("div");
    track.className = "stat-track";
    const fill = document.createElement("div");
    fill.className = fillClass(pct(row.correct, row.total));
    fill.style.width = pct(row.correct, row.total) + "%";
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

function startQuiz() {
  try {
    sessionQuestions = pickSession(bank);
  } catch (err) {
    errorMessageEl.textContent =
      "문제은행이 부족합니다. 과목마다 최소 10문항이 필요합니다.";
    show(errorScreen);
    return;
  }
  currentIndex = 0;
  correctCount = 0;
  answered = false;
  sessionLog = [];
  show(quizScreen);
  renderQuestion();
}

function renderQuestion() {
  const q = sessionQuestions[currentIndex];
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

  choicesEl.innerHTML = "";
  q.choices.forEach(function (text, index) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.dataset.number = String(index + 1);

    const num = document.createElement("span");
    num.className = "choice-num";
    num.textContent = labels[index];

    const body = document.createElement("span");
    body.className = "choice-text";
    body.textContent = text;

    button.appendChild(num);
    button.appendChild(body);
    button.addEventListener("click", function () {
      selectChoice(index + 1);
    });
    choicesEl.appendChild(button);
  });
}

function selectChoice(selected) {
  if (answered) {
    return;
  }
  answered = true;

  const q = sessionQuestions[currentIndex];
  const isCorrect = selected === q.answer;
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

  const buttons = choicesEl.querySelectorAll(".choice");
  buttons.forEach(function (button) {
    const number = Number(button.dataset.number);
    button.disabled = true;
    if (number === q.answer) {
      button.classList.add("correct");
    } else if (number === selected) {
      button.classList.add("wrong");
    }
  });

  resultLabelEl.textContent = isCorrect ? "정답입니다" : "오답입니다";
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

function showResult() {
  const total = sessionQuestions.length;
  finalScoreEl.textContent = correctCount + " / " + total;
  const avg = pct(correctCount, total);
  const t = tally(sessionLog);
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
  finalDetailEl.textContent =
    "전체 " +
    total +
    "문제 중 " +
    correctCount +
    "문제를 맞혔어요. " +
    passText;

  renderStatRows(sessionSubjectsEl, subjectRows(t.subjects));
  renderStatRows(sessionPartsEl, partRows(t.parts, true));

  const stats = loadStats();
  stats.sessions += 1;
  stats.answers = stats.answers.concat(sessionLog);
  saveStats(stats);
  renderHistory();
  show(resultScreen);
}

function goHome() {
  renderHistory();
  show(startScreen);
}

function showLoadError() {
  errorMessageEl.textContent =
    "questions.json을 읽지 못했습니다. index.html을 더블클릭하지 말고, 폴더에서 로컬 서버로 열어 주세요.";
  show(errorScreen);
}

startBtn.addEventListener("click", startQuiz);
nextBtn.addEventListener("click", goNext);
retryBtn.addEventListener("click", startQuiz);
homeBtn.addEventListener("click", goHome);

loadQuestions()
  .then(function (data) {
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("empty");
    }
    bank = data;
    bankCountEl.textContent = String(data.length);
    renderHistory();
    show(startScreen);
  })
  .catch(function () {
    showLoadError();
  });
