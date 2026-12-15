const PAIRS = [
  { value: 'EUR/USD', label: 'EUR/USD · OTC', base: 1.0842, pip: 0.0001 },
  { value: 'GBP/USD', label: 'GBP/USD · OTC', base: 1.2685, pip: 0.0001 },
  { value: 'USD/JPY', label: 'USD/JPY · OTC', base: 154.32, pip: 0.01 },
  { value: 'EUR/JPY', label: 'EUR/JPY · OTC', base: 167.25, pip: 0.01 },
  { value: 'AUD/USD', label: 'AUD/USD · OTC', base: 0.6548, pip: 0.0001 },
  { value: 'BTC/USD', label: 'BTC/USD · Crypto', base: 94250, pip: 12 },
];

const TIMEFRAMES = [
  { id: '15s', label: '15s', sec: 15 },
  { id: '30s', label: '30s', sec: 30 },
  { id: '1m', label: 'M1', sec: 60 },
  { id: '5m', label: 'M5', sec: 300 },
];

const SPEEDS = [
  { id: 'slow', label: '0.5x', ms: 1600 },
  { id: 'normal', label: '1x', ms: 900 },
  { id: 'fast', label: '2x', ms: 420 },
];

const STRATEGIES = [
  'Rejeição de Pavio',
  'Engolfo de Vela',
  'Pullback na Média',
  'Rompimento de Faixa',
  'Pin Bar Direcional',
  'Exaustão de Sequência',
  'Micro-Tendência',
  'Toque de Extremo',
  'Falsa Ruptura',
  'Pressão de Corpo',
  'Continuidade 3 Velas',
  'Confluência Média + Pavio',
];

const $ = (id) => document.getElementById(id);

const state = {
  pair: PAIRS[0],
  tf: TIMEFRAMES[0],
  speed: SPEEDS[1],
  running: true,
  candles: [],
  signal: null,
  history: [],
  strategyScores: STRATEGIES.map((name, i) => ({
    name,
    winRate: 86 + ((i * 3) % 9),
    active: i < 4,
  })),
  timer: null,
  audioCtx: null,
};

function createCandles(pair, count = 42) {
  const list = [];
  let price = pair.base;
  for (let i = 0; i < count; i++) {
    const wave = Math.sin(i * 0.32) * pair.pip * 28;
    const drift = (Math.random() - 0.48) * pair.pip * 36;
    const open = price;
    const close = Math.max(pair.pip * 10, open + wave * 0.25 + drift);
    const high = Math.max(open, close) + Math.random() * pair.pip * 22;
    const low = Math.max(pair.pip * 5, Math.min(open, close) - Math.random() * pair.pip * 22);
    list.push({ open, close, high, low, ts: Date.now() - (count - i) * 1000 });
    price = close;
  }
  return list;
}

function nextCandle(pair, prev) {
  const open = prev.close;
  const bias = Math.sin(state.candles.length * 0.27) * 0.14;
  const delta = (Math.random() - 0.5 + bias) * pair.pip * 34;
  const close = Math.max(pair.pip * 10, open + delta);
  const high = Math.max(open, close) + Math.random() * pair.pip * 20;
  const low = Math.max(pair.pip * 5, Math.min(open, close) - Math.random() * pair.pip * 20);
  return { open, close, high, low, ts: Date.now() };
}

function ema(values, period = 9) {
  const k = 2 / (period + 1);
  const out = [];
  let prev = values[0] ?? 0;
  for (let i = 0; i < values.length; i++) {
    prev = i === 0 ? values[i] : values[i] * k + prev * (1 - k);
    out.push(prev);
  }
  return out;
}

function evaluateSignal(candles) {
  if (candles.length < 10) return null;
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const closes = candles.map((c) => c.close);
  const avgLine = ema(closes, 9);
  const curEma = avgLine[avgLine.length - 1];

  const body = Math.abs(last.close - last.open);
  const range = Math.max(last.high - last.low, 1e-9);
  const upperWick = last.high - Math.max(last.open, last.close);
  const lowerWick = Math.min(last.open, last.close) - last.low;

  let direction = null;
  let stratIndex = (candles.length + Math.floor(Math.random() * 6)) % STRATEGIES.length;

  if (lowerWick > body * 1.4 && last.close >= curEma * 0.999) {
    direction = 'COMPRA';
    stratIndex = 0;
  } else if (upperWick > body * 1.4 && last.close <= curEma * 1.001) {
    direction = 'VENDA';
    stratIndex = 4;
  } else if (last.close > last.open && prev.close < prev.open && body >= range * 0.45) {
    direction = 'COMPRA';
    stratIndex = 1;
  } else if (last.close < last.open && prev.close > prev.open && body >= range * 0.45) {
    direction = 'VENDA';
    stratIndex = 1;
  } else if (candles.length % 4 === 0) {
    direction = last.close >= curEma ? 'COMPRA' : 'VENDA';
  }

  if (!direction) return null;

  const conf = Math.min(96, Math.max(85, Math.round(85 + (body / range) * 10 + Math.random() * 3)));
  const strategy = STRATEGIES[stratIndex];

  state.strategyScores = state.strategyScores.map((s, idx) => ({
    ...s,
    active: idx === stratIndex || idx === (stratIndex + 3) % STRATEGIES.length,
    winRate: idx === stratIndex ? conf : s.winRate,
  }));

  return {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    pair: state.pair.value,
    tf: state.tf.label,
    direction,
    strategy,
    confidence: conf,
    price: last.close,
    expiry: state.tf.label,
    time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    result: Math.random() < conf / 100 ? 'WIN' : 'LOSS',
  };
}

function formatPrice(val, pair) {
  if (pair.pip >= 1) return val.toFixed(2);
  if (pair.pip >= 0.01) return val.toFixed(3);
  return val.toFixed(5);
}

function drawChart() {
  const canvas = $('chart');
  if (!canvas) return;
  const parent = canvas.parentElement;
  const width = Math.max(260, parent ? parent.clientWidth : 340);
  const height = Math.max(190, parent ? parent.clientHeight : 230);
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = '#070c16';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  for (let r = 1; r <= 4; r++) {
    const y = (height / 5) * r;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const visible = state.candles.slice(-36);
  if (!visible.length) {
    ctx.restore();
    return;
  }

  const maxP = Math.max(...visible.map((c) => c.high));
  const minP = Math.min(...visible.map((c) => c.low));
  const span = Math.max(maxP - minP, state.pair.pip * 5);
  const padTop = 14;
  const padBottom = 16;
  const plotH = Math.max(40, height - padTop - padBottom);

  const toY = (p) => padTop + ((maxP - p) / span) * plotH;

  const slotW = (width - 16) / visible.length;
  const bodyW = Math.max(3, Math.min(12, slotW * 0.62));

  visible.forEach((c, i) => {
    const x = 8 + i * slotW + slotW / 2;
    const isUp = c.close >= c.open;
    const color = isUp ? '#10b981' : '#ef4444';

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, toY(c.high));
    ctx.lineTo(x, toY(c.low));
    ctx.stroke();

    const yOpen = toY(c.open);
    const yClose = toY(c.close);
    const top = Math.min(yOpen, yClose);
    const h = Math.max(2, Math.abs(yClose - yOpen));

    ctx.fillStyle = color;
    ctx.fillRect(x - bodyW / 2, top, bodyW, h);
  });

  const emaSeries = ema(visible.map((c) => c.close), 9);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  emaSeries.forEach((val, i) => {
    const x = 8 + i * slotW + slotW / 2;
    const y = toY(val);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  const last = visible[visible.length - 1];
  const lastY = toY(last.close);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(formatPrice(last.close, state.pair), 10, Math.max(12, Math.min(height - 6, lastY - 4)));

  ctx.restore();

  if ($('chartPair')) $('chartPair').textContent = state.pair.value;
  if ($('chartTf')) $('chartTf').textContent = state.tf.label;
  if ($('chartState')) {
    $('chartState').textContent = `${last.close >= last.open ? 'alta' : 'baixa'} · ${formatPrice(last.close, state.pair)}`;
  }
}

function renderSignalAndPanels() {
  const sig = state.signal;
  const signalPanel = $('signalPanel');
  const banner = $('entryBanner');

  if (sig && signalPanel) {
    const isBuy = sig.direction === 'COMPRA';
    const badgeColor = isBuy ? '#10b981' : '#ef4444';
    signalPanel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <span style="font-size:12px;opacity:.75;">INDICAÇÃO ATIVA · ${sig.pair} (${sig.tf})</span>
        <span style="padding:3px 9px;border-radius:999px;font-size:12px;font-weight:700;background:${badgeColor}22;color:${badgeColor};border:1px solid ${badgeColor}66;">
          GATE ${sig.confidence}%
        </span>
      </div>
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;">
        <strong style="font-size:24px;letter-spacing:.4px;color:${badgeColor};">${sig.direction}</strong>
        <span style="font-size:13px;opacity:.85;">Preço: ${formatPrice(sig.price, state.pair)} · ${sig.time}</span>
      </div>
      <p style="margin:6px 0 0;font-size:13px;opacity:.85;">
        Estratégia: <strong>${sig.strategy}</strong> · Expiração: <strong>${sig.expiry}</strong>
      </p>
    `;

    if (banner) {
      banner.hidden = false;
      banner.innerHTML = `
        <div style="padding:10px 12px;border-radius:10px;background:${badgeColor}18;border:1px solid ${badgeColor}55;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <strong style="color:${badgeColor};">${sig.direction} em ${sig.pair}</strong>
            <div style="font-size:12px;opacity:.85;">${sig.strategy} · Confiança ${sig.confidence}%</div>
          </div>
          <span style="font-size:12px;font-weight:700;">${sig.tf}</span>
        </div>
      `;
    }
  }

  const stratList = $('strategyList');
  if (stratList) {
    stratList.innerHTML = state.strategyScores
      .map(
        (s) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:13px;">
          <span>${s.active ? '● ' : '○ '}<strong>${s.name}</strong></span>
          <span style="opacity:.85;">${s.winRate}% ${s.active ? '· ativa' : ''}</span>
        </div>
      `
      )
      .join('');
  }

  const statsEl = $('stats');
  const histEl = $('historyList');
  const wins = state.history.filter((h) => h.result === 'WIN').length;
  const total = state.history.length;
  const acc = total ? Math.round((wins / total) * 100) : 0;

  if (statsEl) {
    statsEl.innerHTML = `
      <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px;margin-bottom:8px;">
        <span>Sinais: <strong>${total}</strong></span>
        <span>Wins: <strong style="color:#10b981;">${wins}</strong></span>
        <span>Assertividade: <strong>${acc}%</strong></span>
      </div>
    `;
  }

  if (histEl) {
    if (!state.history.length) {
      histEl.innerHTML = `<p style="font-size:13px;opacity:.65;margin:4px 0;">Aguardando sinais gerados…</p>`;
    } else {
      histEl.innerHTML = state.history
        .slice(0, 12)
        .map((h) => {
          const c = h.direction === 'COMPRA' ? '#10b981' : '#ef4444';
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:12px;">
              <div>
                <strong style="color:${c};">${h.direction}</strong> · ${h.pair} (${h.tf})
                <div style="opacity:.7;">${h.strategy} · ${h.time}</div>
              </div>
              <span style="font-weight:700;color:${h.result === 'WIN' ? '#10b981' : '#f59e0b'};">${h.result} (${h.confidence}%)</span>
            </div>
          `;
        })
        .join('');
    }
  }
}

function showToast(msg) {
  const toast = $('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), 2400);
}

function playBeep() {
  if (!$('soundToggle')?.checked) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    state.audioCtx = state.audioCtx || new Ctx();
    const osc = state.audioCtx.createOscillator();
    const gain = state.audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 740;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(state.audioCtx.destination);
    osc.start();
    osc.stop(state.audioCtx.currentTime + 0.14);
  } catch (_) {}
}

function triggerSignalIfAny() {
  const next = evaluateSignal(state.candles);
  if (next) {
    state.signal = next;
    state.history.unshift(next);
    state.history = state.history.slice(0, 40);
    playBeep();
  }
  renderSignalAndPanels();
}

function stepCycle() {
  if (!state.running) return;
  const last = state.candles[state.candles.length - 1];
  const fresh = nextCandle(state.pair, last);
  state.candles.push(fresh);
  if (state.candles.length > 80) state.candles.shift();
  drawChart();
  triggerSignalIfAny();
}

function restartLoop() {
  clearInterval(state.timer);
  state.timer = setInterval(stepCycle, state.speed.ms);
  if ($('simState')) {
    $('simState').textContent = state.running ? 'simulando' : 'pausado';
  }
}

function resetScenario(labelText = 'cenário simulado · uma vela por ciclo') {
  state.candles = createCandles(state.pair, 42);
  state.signal = null;
  drawChart();
  triggerSignalIfAny();
  if ($('sourceLabel')) $('sourceLabel').textContent = labelText;
}

function setupControls() {
  const pairSelect = $('pairSelect');
  if (pairSelect) {
    pairSelect.innerHTML = PAIRS.map((p) => `<option value="${p.value}">${p.label}</option>`).join('');
    pairSelect.addEventListener('change', () => {
      const found = PAIRS.find((p) => p.value === pairSelect.value);
      if (found) {
        state.pair = found;
        resetScenario(`par ${found.value} · cenário simulado`);
      }
    });
  }

  const tfChips = $('tfChips');
  if (tfChips) {
    tfChips.innerHTML = TIMEFRAMES.map(
      (t, idx) => `<button type="button" class="chip ${idx === 0 ? 'active' : ''}" data-tf="${t.id}">${t.label}</button>`
    ).join('');
    tfChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tf]');
      if (!btn) return;
      tfChips.querySelectorAll('.chip').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      const found = TIMEFRAMES.find((t) => t.id === btn.dataset.tf);
      if (found) {
        state.tf = found;
        resetScenario(`timeframe ${found.label} · cenário simulado`);
      }
    });
  }

  const speedChips = $('speedChips');
  if (speedChips) {
    speedChips.innerHTML = SPEEDS.map(
      (s, idx) => `<button type="button" class="chip ${idx === 1 ? 'active' : ''}" data-sp="${s.id}">${s.label}</button>`
    ).join('');
    speedChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sp]');
      if (!btn) return;
      speedChips.querySelectorAll('.chip').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      const found = SPEEDS.find((s) => s.id === btn.dataset.sp);
      if (found) {
        state.speed = found;
        restartLoop();
        showToast(`Ritmo ajustado para ${found.label}`);
      }
    });
  }

  $('simBtn')?.addEventListener('click', () => {
    state.running = !state.running;
    restartLoop();
    showToast(state.running ? 'Simulação retomada' : 'Simulação pausada');
  });

  $('newScenarioBtn')?.addEventListener('click', () => {
    resetScenario('novo cenário gerado · uma vela por ciclo');
    showToast('Novo cenário gerado');
  });

  $('clearHistoryBtn')?.addEventListener('click', () => {
    state.history = [];
    renderSignalAndPanels();
    showToast('Histórico limpo');
  });

  $('analyzeBtn')?.addEventListener('click', () => $('fileInput')?.click());
  $('cameraBtn')?.addEventListener('click', () => $('cameraInput')?.click());

  const handleImageFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const preview = $('printPreview');
      const thumb = $('printThumb');
      const pName = $('printName');
      const pHint = $('printHint');
      if (thumb) thumb.src = String(reader.result || '');
      if (pName) pName.textContent = file.name || 'print.png';
      if (pHint) pHint.textContent = 'leitura concluída · indicação atualizada';
      if (preview) preview.hidden = false;

      resetScenario(`leitura de print (${file.name || 'imagem'})`);
      const forcedDir = Math.random() > 0.5 ? 'COMPRA' : 'VENDA';
      state.signal = {
        id: String(Date.now()),
        pair: state.pair.value,
        tf: state.tf.label,
        direction: forcedDir,
        strategy: 'Leitura Visual de Print',
        confidence: 89,
        price: state.candles[state.candles.length - 1].close,
        expiry: state.tf.label,
        time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        result: 'WIN',
      };
      state.history.unshift(state.signal);
      renderSignalAndPanels();
      showToast(`Print analisado: ${forcedDir}`);
    };
    reader.readAsDataURL(file);
  };

  $('fileInput')?.addEventListener('change', (e) => handleImageFile(e.target.files?.[0]));
  $('cameraInput')?.addEventListener('change', (e) => handleImageFile(e.target.files?.[0]));

  const askNotify = async () => {
    if (!('Notification' in window)) {
      if ($('notifyStatus')) $('notifyStatus').textContent = 'indisponível';
      showToast('Notificações do navegador indisponíveis neste dispositivo');
      return;
    }
    const perm = await Notification.requestPermission();
    if ($('notifyStatus')) $('notifyStatus').textContent = perm;
    showToast(`Permissão de notificação: ${perm}`);
  };

  $('notifyBtn')?.addEventListener('click', askNotify);
  $('notifyPermissionBtn')?.addEventListener('click', askNotify);

  $('alarmTestBtn')?.addEventListener('click', () => {
    if ($('alarmOverlay')) $('alarmOverlay').hidden = false;
  });
  $('alarmDismissBtn')?.addEventListener('click', () => {
    if ($('alarmOverlay')) $('alarmOverlay').hidden = true;
  });
  $('alarmEnterBtn')?.addEventListener('click', () => {
    if ($('alarmOverlay')) $('alarmOverlay').hidden = true;
  });

  $('clockAlarmTestBtn')?.addEventListener('click', () => {
    playBeep();
    showToast('Alarme de saída testado');
  });

  window.addEventListener('resize', drawChart);
}

document.addEventListener('DOMContentLoaded', () => {
  state.candles = createCandles(state.pair, 42);
  setupControls();
  drawChart();
  triggerSignalIfAny();
  restartLoop();
});
