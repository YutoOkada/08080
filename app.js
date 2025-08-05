(() => {
  const $ = (sel) => document.querySelector(sel);

  const display = $("#display");
  const startBtn = $("#startBtn");
  const pauseBtn = $("#pauseBtn");
  const lapBtn = $("#lapBtn");
  const resetBtn = $("#resetBtn");
  const lapsOl = $("#laps");

  // 円形プログレス
  const ring = $("#ringProgress");
  const R = 100;
  const CIRC = 2 * Math.PI * R;
  ring.style.strokeDasharray = `${CIRC} ${CIRC}`;
  ring.style.strokeDashoffset = `${CIRC}`;

  // ---- Stopwatch core ----
  class Stopwatch {
    constructor(onTick) {
      this.onTick = onTick;
      this.reset();
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.startAt = performance.now() - this.elapsed;
      const loop = (t) => {
        if (!this.running) return;
        this.elapsed = t - this.startAt;
        this.onTick(this.elapsed);
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    }
    pause() {
      if (!this.running) return;
      this.running = false;
      cancelAnimationFrame(this._raf);
      this.onTick(this.elapsed);
    }
    reset() {
      this.running = false;
      this.elapsed = 0;
      this.lastLapAt = 0;
      if (this._raf) cancelAnimationFrame(this._raf);
      this.onTick?.(this.elapsed);
    }
    lap() {
      const now = this.elapsed;
      const lapTime = now - this.lastLapAt;
      this.lastLapAt = now;
      return { total: now, lap: lapTime };
    }
  }

  // ---- helpers ----
  const pad2 = (n) => String(n).padStart(2, "0");
  const format = (ms) => {
    const totalMs = Math.floor(ms);
    const hundredths = Math.floor((totalMs % 1000) / 10); // 00-99
    const totalSec = Math.floor(totalMs / 1000);
    const s = totalSec % 60;
    const m = Math.floor(totalSec / 60) % 60;
    const h = Math.floor(totalSec / 3600);
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${pad2(hundredths)}`;
  };

  const sw = new Stopwatch((ms) => {
    // 表示
    display.textContent = format(ms);
    // 円形プログレス（60秒で一周）
    const progress = (ms % 60000) / 60000; // 0..1
    ring.style.strokeDashoffset = String(CIRC * (1 - progress));
  });

  // ---- UI state ----
  function setState({ running, elapsed }) {
    document.body.classList.toggle("is-running", running);
    startBtn.textContent = running ? "再開" : "開始";
    startBtn.disabled = running;
    pauseBtn.disabled = !running;
    lapBtn.disabled = !running;
    resetBtn.disabled = running && elapsed < 10;
    if (!running && elapsed === 0) resetBtn.disabled = true;
  }
  setState({ running: false, elapsed: 0 });

  // ---- events ----
  startBtn.addEventListener("click", () => {
    sw.start();
    setState({ running: true, elapsed: sw.elapsed });
  });

  pauseBtn.addEventListener("click", () => {
    sw.pause();
    setState({ running: false, elapsed: sw.elapsed });
  });

  resetBtn.addEventListener("click", () => {
    sw.reset();
    lapsOl.innerHTML = "";
    ring.style.strokeDashoffset = String(CIRC);
    setState({ running: false, elapsed: 0 });
  });

  lapBtn.addEventListener("click", () => {
    const { total, lap } = sw.lap();
    const li = document.createElement("li");
    li.className = "lap";
    const index = lapsOl.children.length + 1;
    li.innerHTML = `
      <span class="idx">#${String(index).padStart(2,"0")}</span>
      <span><small>Lap</small><br>${format(lap)}</span>
      <span><small>Total</small><br>${format(total)}</span>
    `;
    lapsOl.prepend(li);
  });

  // ---- keyboard shortcuts ----
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (e.code === "Space") {
      e.preventDefault();
      if (sw.running) {
        pauseBtn.click();
      } else {
        startBtn.click();
      }
    } else if (e.key.toLowerCase() === "l") {
      if (!lapBtn.disabled) lapBtn.click();
    } else if (e.key.toLowerCase() === "r") {
      resetBtn.click();
    }
  });
})();
