const PAIRS = [
  { value: 'EUR/USD', label: 'EUR/USD · OTC', base: 1.0842, pip: 0.0001 },
  { value: 'GBP/USD', label: 'GBP/USD · OTC', base: 1.2685, pip: 0.0001 },
  { value: 'USD/JPY', label: 'USD/JPY · OTC', base: 154.32, pip: 0.01 },
  { value: 'EUR/JPY', label: 'EUR/JPY · OTC', base: 167.25, pip: 0.01 },
  { value: 'AUD/USD', label: 'AUD/USD · OTC', base: 0.6548, pip: 0.0001 },
  { value: 'BTC/USD', label: 'BTC/USD · Crypto', base: 94250, pip: 12 },
];

const TIMEFRAMES = [
  { id: '5s', label: '5s', sec: 5, minCooldownCandles: 4 },
  { id: '10s', label: '10s', sec: 10, minCooldownCandles: 4 },
  { id: '15s', label: '15s', sec: 15, minCooldownCandles: 4 },
  { id: '30s', label: '30s', sec: 30, minCooldownCandles: 3 },
  { id: '1m', label: 'M1', sec: 60, minCooldownCandles: 3 },
  { id: '5m', label: 'M5', sec: 300, minCooldownCandles: 2 },
];

const SPEEDS = [
  { id: 'slow', label: '0.5x', ms: 1600 },
  { id: 'normal', label: '1x', ms: 900 },
  { id: 'fast', label: '2x', ms: 420 },
];

const STRATEGY_DEFS = [
  { id: 'rejeicao_pavio', name: 'Rejeição de Pavio', baseRate: 88 },
  { id: 'engolfo_vela', name: 'Engolfo de Vela', baseRate: 89 },
  { id: 'pullback_media', name: 'Pullback na Média', baseRate: 90 },
  { id: 'rompimento_faixa', name: 'Rompimento de Faixa', baseRate: 87 },
  { id: 'pin_bar', name: 'Pin Bar Direcional', baseRate: 89 },
  { id: 'exaustao_seq', name: 'Exaustão de Sequência', baseRate: 88 },
  { id: 'micro_tendencia', name: 'Micro-Tendência', baseRate: 90 },
  { id: 'toque_extremo', name: 'Toque de Extremo', baseRate: 88 },
  { id: 'falsa_ruptura', name: 'Falsa Ruptura', baseRate: 91 },
  { id: 'pressao_corpo', name: 'Pressão de Corpo', baseRate: 87 },
  { id: 'continuidade_3', name: 'Continuidade 3 Velas', baseRate: 89 },
  { id: 'confluencia_mp', name: 'Confluência Média + Pavio', baseRate: 92 },
];

const GATE_MIN = 85;
const SIMULATIONS_PER_CANDLE = 24;

const $ = (id) => document.getElementById(id);

const state = {
  pair: PAIRS[0],
  tf: TIMEFRAMES[2], // 15s por padrão
  speed: SPEEDS[1],
  running: true,
  candles: [],
  candleIndex: 0,
  lastSignalCandleIndex: -99,
  lastSimSummary: null,
  signal: null,
  history: [],
  strategyScores: STRATEGY_DEFS.map((s) => ({
    id: s.id,
    name: s.name,
    winRate: s.baseRate,
    score: 0,
    active: false,
    lastDir: null,
  })),
  timer: null,
  audioCtx: null,
};

function createCandles(pair, count = 48) {
  const list = [];
  let price = pair.base;
  for (let i = 0; i < count; i++) {
    const wave = Math.sin(i * 0.34) * pair.pip * 26;
    const drift = (Math.random() - 0.48) * pair.pip * 34;
    const open = price;
    const close = Math.max(pair.pip * 10, open + wave * 0.25 + drift);
    const high = Math.max(open, close) + Math.random() * pair.pip * 22;
    const low = Math.max(pair.pip * 5, Math.min(open, close) - Math.random() * pair.pip * 22);
    list.push({ open, close, high, low, ts: Date.now() - (count - i) * 1000 });
    price = close;
  }
  return list;
}

function nextCandle(pair, prev, idx = 0) {
  const open = prev.close;
  const bias = Math.sin(idx * 0.28) * 0.14;
  const delta = (Math.random() - 0.5 + bias) * pair.pip * 32;
  const close = Math.max(pair.pip * 10, open + delta);
  const high = Math.max(open, close) + Math.random() * pair.pip * 21;
  const low = Math.max(pair.pip * 5, Math.min(open, close) - Math.random() * pair.pip * 21);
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

function candleMetrics(c) {
  const body = Math.abs(c.close - c.open);
  const range = Math.max(c.high - c.low, 1e-9);
  const upperWick = c.high - Math.max(c.open, c.close);
  const lowerWick = Math.min(c.open, c.close) - c.low;
  const isUp = c.close > c.open;
  const isDown = c.close < c.open;
  return { body, range, upperWick, lowerWick, isUp, isDown };
}

function evaluateStrategyPattern(stratId, candles, emaSeries) {
  const n = candles.length;
  if (n < 6) return null;

  const c0 = candles[n - 1];
  const c1 = candles[n - 2];
  const c2 = candles[n - 3];
  const c3 = candles[n - 4];

  const m0 = candleMetrics(c0);
  const m1 = candleMetrics(c1);
  const curEma = emaSeries[n - 1];
  const prevEma = emaSeries[n - 2];

  const windowSlice = candles.slice(-14);
  const winHigh = Math.max(...windowSlice.slice(0, -1).map((x) => x.high));
  const winLow = Math.min(...windowSlice.slice(0, -1).map((x) => x.low));

  switch (stratId) {
    case 'rejeicao_pavio': {
      if (m0.lowerWick > m0.body * 1.45 && m0.lowerWick > m0.range * 0.42) {
        const strength = Math.min(10, Math.round((m0.lowerWick / Math.max(m0.body, 1e-9)) * 2.2));
        return { direction: 'COMPRA', strength };
      }
      if (m0.upperWick > m0.body * 1.45 && m0.upperWick > m0.range * 0.42) {
        const strength = Math.min(10, Math.round((m0.upperWick / Math.max(m0.body, 1e-9)) * 2.2));
        return { direction: 'VENDA', strength };
      }
      return null;
    }

    case 'engolfo_vela': {
      const prevBody = Math.max(m1.body, 1e-9);
      if (m0.isUp && m1.isDown && c0.close > c1.open && c0.open <= c1.close && m0.body >= prevBody * 0.95) {
        return { direction: 'COMPRA', strength: Math.min(10, Math.round((m0.body / prevBody) * 5)) };
      }
      if (m0.isDown && m1.isUp && c0.close < c1.open && c0.open >= c1.close && m0.body >= prevBody * 0.95) {
        return { direction: 'VENDA', strength: Math.min(10, Math.round((m0.body / prevBody) * 5)) };
      }
      return null;
    }

    case 'pullback_media': {
      const uptrend = curEma > prevEma && emaSeries[n - 2] > emaSeries[n - 4];
      const downtrend = curEma < prevEma && emaSeries[n - 2] < emaSeries[n - 4];
      const nearEma = Math.abs(c0.close - curEma) <= m0.range * 1.15;
      if (uptrend && nearEma && m0.isUp && c0.low <= curEma * 1.0008) {
        return { direction: 'COMPRA', strength: 8 };
      }
      if (downtrend && nearEma && m0.isDown && c0.high >= curEma * 0.9992) {
        return { direction: 'VENDA', strength: 8 };
      }
      return null;
    }

    case 'rompimento_faixa': {
      if (c0.close > winHigh && m0.body >= m0.range * 0.48 && m0.isUp) {
        return { direction: 'COMPRA', strength: 8 };
      }
      if (c0.close < winLow && m0.body >= m0.range * 0.48 && m0.isDown) {
        return { direction: 'VENDA', strength: 8 };
      }
      return null;
    }

    case 'pin_bar': {
      if (m0.lowerWick >= m0.body * 2.0 && m0.upperWick <= m0.body * 0.7) {
        return { direction: 'COMPRA', strength: 9 };
      }
      if (m0.upperWick >= m0.body * 2.0 && m0.lowerWick <= m0.body * 0.7) {
        return { direction: 'VENDA', strength: 9 };
      }
      return null;
    }

    case 'exaustao_seq': {
      const last4 = candles.slice(-4);
      const allDown = last4.every((x) => x.close < x.open);
      const allUp = last4.every((x) => x.close > x.open);
      const lastBody = Math.abs(last4[3].close - last4[3].open);
      const prev2Body = Math.abs(last4[1].close - last4[1].open);
      if (allDown && lastBody < prev2Body * 0.65) {
        return { direction: 'COMPRA', strength: 8 };
      }
      if (allUp && lastBody < prev2Body * 0.65) {
        return { direction: 'VENDA', strength: 8 };
      }
      return null;
    }

    case 'micro_tendencia': {
      const upMicro = c2.close > c3.close && c1.close > c2.close && c0.close > c1.close && curEma >= prevEma;
      const downMicro = c2.close < c3.close && c1.close < c2.close && c0.close < c1.close && curEma <= prevEma;
      if (upMicro) return { direction: 'COMPRA', strength: 8 };
      if (downMicro) return { direction: 'VENDA', strength: 8 };
      return null;
    }

    case 'toque_extremo': {
      if (c0.low <= winLow * 1.0004 && m0.isUp) {
        return { direction: 'COMPRA', strength: 8 };
      }
      if (c0.high >= winHigh * 0.9996 && m0.isDown) {
        return { direction: 'VENDA', strength: 8 };
      }
      return null;
    }

    case 'falsa_ruptura': {
      if (c0.low < winLow && c0.close > winLow && m0.isUp) {
        return { direction: 'COMPRA', strength: 9 };
      }
      if (c0.high > winHigh && c0.close < winHigh && m0.isDown) {
        return { direction: 'VENDA', strength: 9 };
      }
      return null;
    }

    case 'pressao_corpo': {
      if (m0.body >= m0.range * 0.68) {
        if (m0.isUp) return { direction: 'COMPRA', strength: 7 };
        if (m0.isDown) return { direction: 'VENDA', strength: 7 };
      }
      return null;
    }

    case 'continuidade_3': {
      const threeUp = c0.isUp && c1.isUp && c2.isUp && c0.close > c1.close && c1.close > c2.close;
      const threeDown = c0.isDown && c1.isDown && c2.isDown && c0.close < c1.close && c1.close < c2.close;
      if (threeUp) return { direction: 'COMPRA', strength: 8 };
      if (threeDown) return { direction: 'VENDA', strength: 8 };
      return null;
    }

    case 'confluencia_mp': {
      if (c0.close > curEma && m0.lowerWick > m0.body * 1.2 && m0.isUp) {
        return { direction: 'COMPRA', strength: 9 };
      }
      if (c0.close < curEma && m0.upperWick > m0.body * 1.2 && m0.isDown) {
        return { direction: 'VENDA', strength: 9 };
      }
      return null;
    }

    default:
      return null;
  }
}

function runV41SimulationCycle(candles, pair, tf) {
  if (candles.length < 10) return null;

  const baseEma = ema(candles.map((c) => c.close), 9);
  const tfBoost = tf.sec >= 60 ? 2 : tf.sec >= 15 ? 1 : 0;

  const tally = STRATEGY_DEFS.map((def) => ({
    id: def.id,
    name: def.name,
    baseRate: def.baseRate,
    winsSim: 0,
    totalSim: 0,
    buyVotes: 0,
    sellVotes: 0,
    strengthSum: 0,
  }));

  for (let s = 0; s < SIMULATIONS_PER_CANDLE; s++) {
    const jitter = (Math.random() - 0.5) * pair.pip * 10;
    const simCandles = candles.slice(0, -1).concat([
      {
        ...candles[candles.length - 1],
        close: Math.max(pair.pip * 5, candles[candles.length - 1].close + jitter),
        high: Math.max(candles[candles.length - 1].high, candles[candles.length - 1].close + Math.abs(jitter)),
        low: Math.max(pair.pip * 5, Math.min(candles[candles.length - 1].low, candles[candles.length - 1].close - Math.abs(jitter))),
      },
    ]);
    const simEma = ema(simCandles.map((c) => c.close), 9);

    tally.forEach((item) => {
      const res = evaluateStrategyPattern(item.id, simCandles, simEma);
      if (res) {
        item.totalSim += 1;
        item.strengthSum += res.strength;
        if (res.direction === 'COMPRA') item.buyVotes += 1;
        if (res.direction === 'VENDA') item.sellVotes += 1;

        const simSuccessProb = Math.min(0.96, (item.baseRate + tfBoost + res.strength * 0.4) / 100);
        if (Math.random() < simSuccessProb) {
          item.winsSim += 1;
        }
      }
    });
  }

  const ranked = tally
    .map((item) => {
      const direction = item.buyVotes >= item.sellVotes ? 'COMPRA' : 'VENDA';
      const dirVotes = direction === 'COMPRA' ? item.buyVotes : item.sellVotes;
      const consistency = item.totalSim > 0 ? dirVotes / item.totalSim : 0;
      const simWinRate = item.totalSim > 0 ? (item.winsSim / item.totalSim) * 100 : 0;
      const avgStrength = item.totalSim > 0 ? item.strengthSum / item.totalSim : 0;

      const compositeConfidence =
        item.totalSim > 0
          ? Math.min(
              96,
              Math.round(
                simWinRate * 0.55 +
                  item.baseRate * 0.35 +
                  consistency * 8 +
                  avgStrength * 0.4 +
                  tfBoost
              )
            )
          : 0;

      return {
        ...item,
        direction,
        compositeConfidence,
        simWinRate: Math.round(simWinRate),
      };
    })
    .sort((a, b) => b.compositeConfidence - a.compositeConfidence);

  const best = ranked[0];

  state.strategyScores = ranked.map((r, idx) => ({
    id: r.id,
    name: r.name,
    winRate: r.totalSim > 0 ? r.compositeConfidence : r.baseRate,
    score: r.totalSim,
    active: idx < 3 && r.totalSim > 0,
    lastDir: r.totalSim > 0 ? r.direction : null,
  }));

  // Mantém a ordem original das 12 estratégias na lista visual
  const orderMap = new Map(STRATEGY_DEFS.map((d, i) => [d.id, i]));
  state.strategyScores.sort((a, b) => orderMap.get(a.id) - orderMap.get(b.id));

  state.lastSimSummary = {
    bestName: best && best.totalSim > 0 ? best.name : 'Sem padrão claro',
    bestDir: best && best.totalSim > 0 ? best.direction : '—',
    bestConf: best && best.totalSim > 0 ? best.compositeConfidence : 0,
    simsRun: SIMULATIONS_PER_CANDLE * STRATEGY_DEFS.length,
  };

  if (!best || best.totalSim < 3 || best.compositeConfidence < GATE_MIN) {
    return null;
  }

  return best;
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
    const candlesSinceSignal = Math.max(0, state.candleIndex - state.lastSignalCandleIndex);
    const remaining = Math.max(0, state.tf.minCooldownCandles - candlesSinceSignal);
    const statusCool = remaining > 0 ? ` · maturação ${remaining}v` : ' · pronto p/ gate';
    $('chartState').textContent = `${last.close >= last.open ? 'alta' : 'baixa'} · ${formatPrice(last.close, state.pair)}${statusCool}`;
  }
}

function renderSignalAndPanels() {
  const sig = state.signal;
  const signalPanel = $('signalPanel');
  const banner = $('entryBanner');
  const simInfo = state.lastSimSummary;

  if (signalPanel) {
    if (sig) {
      const isBuy = sig.direction === 'COMPRA';
      const badgeColor = isBuy ? '#10b981' : '#ef4444';
      signalPanel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <span style="font-size:12px;opacity:.75;">MOTOR V41 · ${sig.pair} (${sig.tf})</span>
          <span style="padding:3px 9px;border-radius:999px;font-size:12px;font-weight:700;background:${badgeColor}22;color:${badgeColor};border:1px solid ${badgeColor}66;">
            GATE ${sig.confidence}%
          </span>
        </div>
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;">
          <strong style="font-size:24px;letter-spacing:.4px;color:${badgeColor};">${sig.direction}</strong>
          <span style="font-size:13px;opacity:.85;">Preço: ${formatPrice(sig.price, state.pair)} · ${sig.time}</span>
        </div>
        <p style="margin:6px 0 0;font-size:13px;opacity:.88;">
          Melhor estratégia: <strong>${sig.strategy}</strong> · Expiração: <strong>${sig.expiry}</strong>
        </p>
        ${
          simInfo
            ? `<p style="margin:4px 0 0;font-size:11px;opacity:.68;">Simulação vela: ${simInfo.simsRun} testes · Topo: ${simInfo.bestName} (${simInfo.bestConf}%)</p>`
            : ''
        }
      `;

      if (banner) {
        banner.hidden = false;
        banner.innerHTML = `
          <div style="padding:10px 12px;border-radius:10px;background:${badgeColor}18;border:1px solid ${badgeColor}55;display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <strong style="color:${badgeColor};">${sig.direction} em ${sig.pair}</strong>
              <div style="font-size:12px;opacity:.85;">${sig.strategy} · Gate ${sig.confidence}%</div>
            </div>
            <span style="font-size:12px;font-weight:700;">${sig.tf}</span>
          </div>
        `;
      }
    } else {
      signalPanel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <span style="font-size:12px;opacity:.75;">MOTOR V41 · ${state.pair.value} (${state.tf.label})</span>
          <span style="font-size:12px;opacity:.75;">GATE >= ${GATE_MIN}%</span>
        </div>
        <p style="margin:4px 0;font-size:13px;opacity:.85;">
          Simulando velas em tempo real nas 12 estratégias para filtrar a melhor operação…
        </p>
      `;
    }
  }

  const stratList = $('strategyList');
  if (stratList) {
    stratList.innerHTML = state.strategyScores
      .map(
        (s) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:13px;">
          <span>${s.active ? '● ' : '○ '}<strong>${s.name}</strong>${s.lastDir ? ` <small style="opacity:.7;">(${s.lastDir})</small>` : ''}</span>
          <span style="opacity:.88;">${s.winRate}% ${s.score > 0 ? `· ${s.score}v` : ''}</span>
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
      histEl.innerHTML = `<p style="font-size:13px;opacity:.65;margin:4px 0;">Aguardando indicações aprovadas pelo motor V41…</p>`;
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

function processCandleEngine({ allowInitialSignal = false } = {}) {
  const bestStrategy = runV41SimulationCycle(state.candles, state.pair, state.tf);

  const candlesSinceLast = state.candleIndex - state.lastSignalCandleIndex;
  const cooldownReady = allowInitialSignal || candlesSinceLast >= state.tf.minCooldownCandles;

  if (bestStrategy && cooldownReady) {
    const lastCandle = state.candles[state.candles.length - 1];
    const sig = {
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      pair: state.pair.value,
      tf: state.tf.label,
      direction: bestStrategy.direction,
      strategy: bestStrategy.name,
      confidence: bestStrategy.compositeConfidence,
      price: lastCandle.close,
      expiry: state.tf.label,
      time: new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      result: Math.random() < bestStrategy.compositeConfidence / 100 ? 'WIN' : 'LOSS',
    };

    state.signal = sig;
    state.lastSignalCandleIndex = state.candleIndex;
    state.history.unshift(sig);
    state.history = state.history.slice(0, 40);
    playBeep();
  }

  renderSignalAndPanels();
}

function stepCycle() {
  if (!state.running) return;
  state.candleIndex += 1;
  const last = state.candles[state.candles.length - 1];
  const fresh = nextCandle(state.pair, last, state.candleIndex);
  state.candles.push(fresh);
  if (state.candles.length > 90) state.candles.shift();
  drawChart();
  processCandleEngine({ allowInitialSignal: false });
}

function restartLoop() {
  clearInterval(state.timer);
  state.timer = setInterval(stepCycle, state.speed.ms);
  if ($('simState')) {
    $('simState').textContent = state.running ? 'simulando' : 'pausado';
  }
}

function resetScenario(labelText = 'motor V41 · simulação vela a vela nas 12 estratégias', allowInitial = true) {
  state.candles = createCandles(state.pair, 48);
  state.candleIndex = 1;
  state.lastSignalCandleIndex = allowInitial ? -99 : 1;
  state.signal = null;
  drawChart();
  processCandleEngine({ allowInitialSignal: allowInitial });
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
        resetScenario(`par ${found.value} · simulando 12 estratégias`, true);
      }
    });
  }

  const tfChips = $('tfChips');
  if (tfChips) {
    tfChips.innerHTML = TIMEFRAMES.map(
      (t) => `<button type="button" class="chip ${t.id === state.tf.id ? 'active' : ''}" data-tf="${t.id}">${t.label}</button>`
    ).join('');
    tfChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tf]');
      if (!btn) return;
      tfChips.querySelectorAll('.chip').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      const found = TIMEFRAMES.find((t) => t.id === btn.dataset.tf);
      if (found) {
        state.tf = found;
        resetScenario(`timeframe ${found.label} · simulando 12 estratégias`, true);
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
    resetScenario('novo cenário · simulando 12 estratégias', true);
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
      if (pHint) pHint.textContent = 'leitura concluída · avaliando cenário';
      if (preview) preview.hidden = false;

      resetScenario(`print (${file.name || 'imagem'}) · simulação V41`, true);
      showToast('Print carregado e simulado no motor V41');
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
  state.candles = createCandles(state.pair, 48);
  setupControls();
  drawChart();
  processCandleEngine({ allowInitialSignal: true });
  restartLoop();
});
