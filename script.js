const systemTimeEl = document.getElementById("systemTime");
const timeDisplay = document.getElementById("timeDisplay");
const timeMainEl = document.getElementById("timeMain");
const timeSubEl = document.getElementById("timeSub");
const modeButtons = document.querySelectorAll(".pill-switch-item");
const countdownConfig = document.getElementById("countdownConfig");
const minutesInput = document.getElementById("minutesInput");
const secondsInput = document.getElementById("secondsInput");
const applyCountdownBtn = document.getElementById("applyCountdown");
const startPauseBtn = document.getElementById("startPauseBtn");
const resetBtn = document.getElementById("resetBtn");
const lapBtn = document.getElementById("lapBtn");
const lapsBody = document.getElementById("lapsBody");

const MODE = {
  STOPWATCH: "stopwatch",
  COUNTDOWN: "countdown",
};

let mode = MODE.STOPWATCH;
let running = false;
let timerId = null;

// stopwatch
let elapsedMs = 0;

// countdown
let countdownTotalMs = 30 * 1000;
let countdownRemainingMs = countdownTotalMs;

// shared
let lastTick = null;
let laps = [];

const formatClockTime = (date) => {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

const formatTimer = (ms) => {
  const totalMs = Math.max(0, ms);
  const totalSeconds = Math.floor(totalMs / 1000);
  const centiseconds = Math.floor((totalMs % 1000) / 10);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  const cs = String(centiseconds).padStart(2, "0");
  return `${mm}:${ss}.${cs}`;
};

const updateSystemTime = () => {
  if (!systemTimeEl) return;
  systemTimeEl.textContent = formatClockTime(new Date());
};

updateSystemTime();
setInterval(updateSystemTime, 60_000);

const renderLaps = () => {
  lapsBody.innerHTML =
    laps.length === 0
      ? '<div class="laps-empty">还没有分隔记录。点击“分隔”即可记录当前用时。</div>'
      : "";

  laps.forEach((lap, index) => {
    const row = document.createElement("div");
    row.className = "laps-row";
    const diffLabel =
      index === 0 ? formatTimer(lap.totalMs) : formatTimer(lap.totalMs - laps[index - 1].totalMs);
    row.innerHTML = `
      <span>#${laps.length - index}</span>
      <span>${diffLabel}</span>
      <span>${formatTimer(lap.totalMs)}</span>
    `;
    lapsBody.prepend(row);
  });
};

const setMode = (nextMode) => {
  if (mode === nextMode) return;

  mode = nextMode;
  modeButtons.forEach((btn) => {
    const isActive = btn.dataset.mode === mode;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });

  // reset timers when switching mode for clarity
  running = false;
  clearInterval(timerId);
  timerId = null;
  lastTick = null;
  elapsedMs = 0;
  countdownRemainingMs = countdownTotalMs;
  laps = [];
  renderLaps();

  if (mode === MODE.STOPWATCH) {
    countdownConfig.classList.remove("is-visible");
    timeMainEl.textContent = formatTimer(elapsedMs);
    timeSubEl.textContent = "轻按开始正计时";
  } else {
    countdownConfig.classList.add("is-visible");
    timeMainEl.textContent = formatTimer(countdownRemainingMs);
    timeSubEl.textContent = "设置好时长后开始倒计时";
  }

  startPauseBtn.textContent = "开始";
  resetBtn.disabled = true;
  lapBtn.disabled = true;
};

const syncCountdownFromInputs = () => {
  const minutes = Math.max(0, Math.min(599, Number(minutesInput.value) || 0));
  const seconds = Math.max(0, Math.min(59, Number(secondsInput.value) || 0));
  minutesInput.value = minutes;
  secondsInput.value = seconds;

  const totalMs = (minutes * 60 + seconds) * 1000;
  if (totalMs <= 0) return;
  countdownTotalMs = totalMs;
  countdownRemainingMs = totalMs;
  timeMainEl.textContent = formatTimer(countdownRemainingMs);
  timeSubEl.textContent = "倒计时就绪";
  resetBtn.disabled = false;
};

const startTimer = () => {
  if (running) return;
  running = true;
  startPauseBtn.textContent = "暂停";
  resetBtn.disabled = false;
  lapBtn.disabled = false;
  timeSubEl.textContent = mode === MODE.STOPWATCH ? "正在正计时…" : "倒计时进行中…";

  lastTick = performance.now();

  timerId = setInterval(() => {
    const now = performance.now();
    const delta = now - lastTick;
    lastTick = now;

    if (mode === MODE.STOPWATCH) {
      elapsedMs += delta;
      timeMainEl.textContent = formatTimer(elapsedMs);
    } else {
      countdownRemainingMs -= delta;
      if (countdownRemainingMs <= 0) {
        countdownRemainingMs = 0;
        timeMainEl.textContent = formatTimer(countdownRemainingMs);
        stopTimer(false);
        timeSubEl.textContent = "时间到 🎧";
        return;
      }
      timeMainEl.textContent = formatTimer(countdownRemainingMs);
    }
  }, 30);
};

const stopTimer = (updateSub = true) => {
  running = false;
  clearInterval(timerId);
  timerId = null;
  startPauseBtn.textContent = "继续";
  if (updateSub) {
    timeSubEl.textContent = "已暂停";
  }
};

const resetTimer = () => {
  running = false;
  clearInterval(timerId);
  timerId = null;
  elapsedMs = 0;
  countdownRemainingMs = countdownTotalMs;
  laps = [];
  renderLaps();

  if (mode === MODE.STOPWATCH) {
    timeMainEl.textContent = formatTimer(elapsedMs);
    timeSubEl.textContent = "已重置，轻按开始";
  } else {
    timeMainEl.textContent = formatTimer(countdownRemainingMs);
    timeSubEl.textContent = "倒计时就绪";
  }

  startPauseBtn.textContent = "开始";
  resetBtn.disabled = true;
  lapBtn.disabled = true;
};

const addLap = () => {
  if (!running) return;
  const totalMs = mode === MODE.STOPWATCH ? elapsedMs : countdownTotalMs - countdownRemainingMs;
  laps.push({ totalMs });
  renderLaps();
};

// Mode switching
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextMode = btn.dataset.mode;
    if (!nextMode) return;
    setMode(nextMode);
  });
});

// Controls
startPauseBtn.addEventListener("click", () => {
  if (mode === MODE.COUNTDOWN && countdownTotalMs <= 0) {
    syncCountdownFromInputs();
    if (countdownTotalMs <= 0) return;
  }
  if (running) {
    stopTimer();
  } else {
    startTimer();
  }
});

timeDisplay.addEventListener("click", () => {
  startPauseBtn.click();
});

resetBtn.addEventListener("click", () => {
  resetTimer();
});

lapBtn.addEventListener("click", () => {
  addLap();
});

applyCountdownBtn.addEventListener("click", () => {
  const wasRunning = running;
  if (wasRunning) {
    stopTimer();
  }
  syncCountdownFromInputs();
  if (wasRunning && countdownTotalMs > 0) {
    startTimer();
  }
});

minutesInput.addEventListener("change", syncCountdownFromInputs);
secondsInput.addEventListener("change", syncCountdownFromInputs);

// Initial render
renderLaps();
timeMainEl.textContent = formatTimer(elapsedMs);
timeSubEl.textContent = "轻按开始正计时";
