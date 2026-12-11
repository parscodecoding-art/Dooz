(function() {
  'use strict';

  // =========================
  // Firebase & Telegram Config
  // =========================
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBVZJ7JiHpqT2zKnDxr1NHUAXmc3oM-cgk",
    authDomain: "dooz-3a179.firebaseapp.com",
    databaseURL: "https://dooz-3a179-default-rtdb.firebaseio.com",
    projectId: "dooz-3a179",
    storageBucket: "dooz-3a179.firebasestorage.app",
    messagingSenderId: "42331374775",
    appId: "1:42331374775:web:2cf5b3846afce52defb932",
    measurementId: "G-P30K6B3212"
  };

  const TG_BOT_USERNAME = "Chekersssssss_bot";
  const TG_APP_SHORT_NAME = "";

  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    tg.ready();
    tg.expand();
  }

  let db = null;
  try {
    if (window.firebase) {
      if (!firebase.apps.length) {
        firebase.initializeApp(FIREBASE_CONFIG);
      }
      db = firebase.database();
    }
  } catch (err) {
    console.warn("Firebase init error:", err);
  }

  // =========================
  // Global state
  // =========================
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const COLS = 7;
  const ROWS = 6;
  const WIN_LENGTH = 4;

  let board = [];
  let fallingDiscs = [];
  let winningCells = [];
  let turn = 'red';
  let gameMode = '1p'; // '1p' | '2p' | 'online'
  let aiDifficulty = 'easy';
  let playerColor = 'red';
  let aiColor = 'blue';
  let isGameOver = false;
  let isPaused = false;
  let isMuted = false;
  let score = { red: 0, blue: 0, draws: 0 };
  let hoveredCol = -1;
  let pointerActive = false;
  let lastTime = 0;
  let boardRect = { x: 0, y: 0, cellSize: 0, radius: 0, gap: 0 };
  let images = {};
  let animTime = 0;
  let animId = null;
  let loadDone = false;

  let onlineRoomId = null;
  let roomRef = null;
  let isSyncingRemote = false;

  // =========================
  // DOM refs
  // =========================
  const uiLoading = document.getElementById('ui-loading');
  const uiMenu = document.getElementById('ui-menu');
  const uiHud = document.getElementById('ui-hud');
  const uiPause = document.getElementById('ui-pause');
  const uiResult = document.getElementById('ui-result');
  const turnDot = document.getElementById('turn-dot');
  const turnText = document.getElementById('turn-text');
  const scoreRed = document.getElementById('score-red');
  const scoreBlue = document.getElementById('score-blue');
  const scoreDraws = document.getElementById('score-draws');
  const btnMute = document.getElementById('btn-mute');

  // =========================
  // Utilities
  // =========================
  function setActive(el, active) {
    if (!el) return;
    if (active) el.classList.add('active');
    else el.classList.remove('active');
  }

  function showScreen(name) {
    [uiLoading, uiMenu, uiHud, uiPause, uiResult].forEach(el => setActive(el, false));
    if (name === 'loading') setActive(uiLoading, true);
    if (name === 'menu') setActive(uiMenu, true);
    if (name === 'hud') setActive(uiHud, true);
    if (name === 'pause') setActive(uiPause, true);
    if (name === 'result') setActive(uiResult, true);
  }

  function updateTurnUI() {
    if (turnDot) turnDot.style.background = turn === 'red' ? '#e53e3e' : '#3182ce';
    if (turnText) {
      const base = (turn === 'red' ? 'Red' : 'Blue') + '’s turn';
      if (gameMode === 'online') {
        turnText.textContent = base + ' (You: ' + playerColor.toUpperCase() + ')';
      } else {
        turnText.textContent = base;
      }
    }
  }

  function updateScoreUI() {
    if (scoreRed) scoreRed.textContent = String(score.red);
    if (scoreBlue) scoreBlue.textContent = String(score.blue);
    if (scoreDraws) scoreDraws.textContent = String(score.draws);
  }

  function resetBoard() {
    board = [];
    for (let c = 0; c < COLS; c++) {
      board[c] = [];
      for (let r = 0; r < ROWS; r++) board[c][r] = null;
    }
    fallingDiscs = [];
    winningCells = [];
    isGameOver = false;
    turn = 'red';
    hoveredCol = -1;
    pointerActive = false;
    updateTurnUI();
  }

  function colHeight(col) {
    let h = 0;
    for (let r = 0; r < ROWS; r++) if (board[col][r]) h++;
    return h;
  }

  function isColFull(col) { return colHeight(col) >= ROWS; }

  function nextColor(c) { return c === 'red' ? 'blue' : 'red'; }

  function canPlayerAct() {
    if (!loadDone || isGameOver || isPaused) return false;
    if (gameMode === '1p' && turn !== playerColor) return false;
    if (gameMode === 'online' && (!roomRef || turn !== playerColor)) return false;
    return true;
  }

  function safePlaySound(name, opts) {
    if (!isMuted && window.lib && typeof lib.playSound === 'function') {
      try { lib.playSound(name, opts); } catch (_) {}
    }
  }

  function safePlayMusic(name, opts) {
    if (!isMuted && window.lib && typeof lib.playMusic === 'function') {
      try { lib.playMusic(name, opts); } catch (_) {}
    }
  }

  function safeStopMusic() {
    if (window.lib && typeof lib.stopMusic === 'function') {
      try { lib.stopMusic(); } catch (_) {}
    }
  }

  function preloadImages(cb) {
    const ids = [
      'disc_red_token','disc_blue_token','disc_preview_shadow','win_highlight_ring_red','win_highlight_ring_blue',
      'board_frame_yellow','base_tray_dark_brown','slot_cell','board_background_pattern',
      'ui_turn_red','ui_turn_blue','ui_mute_icon','ui_restart_button','ui_new_round_button','ui_score_panel'
    ];
    let loaded = 0;
    let failed = 0;
    const total = ids.length;

    function tryFinish() {
      if (loaded + failed >= total) cb();
    }

    ids.forEach(id => {
      const a = (window.lib && typeof lib.getAsset === 'function')
        ? lib.getAsset(id)
        : (window.assets ? window.assets[id] : null);
      const url = a && a.url ? a.url : '';
      if (!url) { failed++; tryFinish(); return; }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function() { images[id] = img; loaded++; tryFinish(); };
      img.onerror = function() { failed++; tryFinish(); };
      img.src = url;
    });

    setTimeout(function() {
      if (loaded + failed < total) {
        failed += (total - loaded - failed);
        tryFinish();
      }
    }, 5000);
  }

  // =========================
  // Online Multiplayer (Firebase)
  // =========================
  function getInviteLink(roomId) {
    if (TG_APP_SHORT_NAME) {
      return `https://t.me/${TG_BOT_USERNAME}/${TG_APP_SHORT_NAME}?startapp=${roomId}`;
    }
    return `https://t.me/${TG_BOT_USERNAME}?startapp=${roomId}`;
  }

  function createInviteRoom() {
    if (!db) {
      alert("Firebase database not ready.");
      return;
    }
    onlineRoomId = 'room_' + Math.random().toString(36).substring(2, 8);
    playerColor = 'red';
    roomRef = db.ref('rooms/' + onlineRoomId);

    const initialBoard = [];
    for (let c = 0; c < COLS; c++) {
      initialBoard[c] = [];
      for (let r = 0; r < ROWS; r++) initialBoard[c][r] = null;
    }

    roomRef.set({
      board: initialBoard,
      turn: 'red',
      players: { red: true, blue: false },
      updatedAt: Date.now()
    });

    const link = getInviteLink(onlineRoomId);
    const input = document.getElementById('invite-link-input');
    const statusEl = document.getElementById('online-status');
    if (input) {
      input.value = link;
      input.select();
    }
    if (statusEl) statusEl.textContent = 'Room created! Share link with friend:';

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).catch(() => {});
    }

    listenToRoom(onlineRoomId);
  }

  function shareInviteTelegram() {
    if (!onlineRoomId) createInviteRoom();
    const link = getInviteLink(onlineRoomId);
    const text = encodeURIComponent('بیا بازی Connect Drop رو دو نفره بزنیم!');
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${text}`;

    if (tg && typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink(shareUrl);
    } else {
      window.open(shareUrl, '_blank');
    }
  }

  function joinInviteRoom(roomId) {
    if (!db) return;
    gameMode = 'online';
    setMode('online');
    onlineRoomId = roomId;
    playerColor = 'blue';
    roomRef = db.ref('rooms/' + roomId);

    const input = document.getElementById('invite-link-input');
    const statusEl = document.getElementById('online-status');
    if (input) input.value = getInviteLink(roomId);
    if (statusEl) statusEl.textContent = 'Connected to room: ' + roomId;

    roomRef.child('players/blue').set(true);
    listenToRoom(roomId);
    showScreen('hud');
    resetBoard();
  }

  function listenToRoom(roomId) {
    if (!db) return;
    db.ref('rooms/' + roomId).off();
    db.ref('rooms/' + roomId).on('value', (snap) => {
      const data = snap.val();
      if (!data || !data.board) return;

      isSyncingRemote = true;
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          board[c][r] = (data.board[c] && data.board[c][r]) ? data.board[c][r] : null;
        }
      }
      turn = data.turn || 'red';
      updateTurnUI();

      winningCells = [];
      isGameOver = false;
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          if (board[c][r]) {
            const w = checkWinAt(c, r);
            if (w) {
              winningCells = w;
              isGameOver = true;
              const titleEl = document.getElementById('result-title');
              const subEl = document.getElementById('result-sub');
              if (titleEl) titleEl.textContent = (board[c][r] === 'red' ? 'Red' : 'Blue') + ' Wins!';
              if (subEl) subEl.textContent = 'Four in a row connected!';
              showScreen('result');
              isSyncingRemote = false;
              return;
            }
          }
        }
      }

      if (isBoardFull()) {
        isGameOver = true;
        const titleEl = document.getElementById('result-title');
        const subEl = document.getElementById('result-sub');
        if (titleEl) titleEl.textContent = 'Draw!';
        if (subEl) subEl.textContent = 'The board is full with no winner.';
        showScreen('result');
      }

      isSyncingRemote = false;
    });
  }

  // =========================
  // Layout
  // =========================
  function resize() {
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = window.innerWidth;
    const h = window.innerHeight;

    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const marginX = 12;
    const marginTop = 56;
    const marginBottom = 64;
    const availW = w - marginX * 2;
    const availH = h - marginTop - marginBottom;

    const cellSize = Math.max(1, Math.min(Math.floor(availW / COLS), Math.floor(availH / ROWS)));
    const boardW = cellSize * COLS;
    const boardH = cellSize * ROWS;

    boardRect = {
      x: (w - boardW) / 2,
      y: marginTop + (availH - boardH) / 2,
      cellSize,
      radius: cellSize * 0.38,
      gap: 4
    };
  }

  // =========================
  // Input
  // =========================
  function getColumnFromPointer(clientX, clientY) {
    const x = clientX - boardRect.x;
    if (x < 0 || x > boardRect.cellSize * COLS) return -1;
    const col = Math.floor(x / boardRect.cellSize);
    if (col < 0 || col >= COLS) return -1;

    const y = clientY - boardRect.y;
    if (y < -boardRect.cellSize * 1.2 || y > boardRect.cellSize * ROWS + boardRect.cellSize * 0.6) return -1;

    return col;
  }

  function onPointerMove(e) {
    if (!canPlayerAct()) return;
    const t = e.changedTouches ? e.changedTouches[0] : e;
    if (!t) return;
    hoveredCol = getColumnFromPointer(t.clientX, t.clientY);
    pointerActive = true;
  }

  function onPointerDown(e) {
    if (!canPlayerAct()) return;
    if (e && e.cancelable) e.preventDefault();
    const t = e.changedTouches ? e.changedTouches[0] : e;
    if (!t) return;

    const col = getColumnFromPointer(t.clientX, t.clientY);
    if (col >= 0 && !isColFull(col)) {
      safePlaySound('tap_sound', { volume: 0.9 });
      dropDisc(col, turn);
    }
  }

  function onPointerUp() {}

  function onPointerCancel() {
    hoveredCol = -1;
    pointerActive = false;
  }

  function attachInput() {
    if (!canvas) return;
    canvas.addEventListener('touchstart', onPointerDown, { passive: false });
    canvas.addEventListener('touchmove', onPointerMove, { passive: false });
    canvas.addEventListener('touchend', onPointerUp, { passive: true });
    canvas.addEventListener('touchcancel', onPointerCancel, { passive: true });
    canvas.addEventListener('mousemove', onPointerMove, { passive: true });
    canvas.addEventListener('mousedown', onPointerDown, { passive: true });
    window.addEventListener('resize', resize);
  }

  // =========================
  // Drop & animation
  // =========================
  function dropDisc(col, color) {
    if (isColFull(col)) return;

    const row = colHeight(col);
    const targetY = boardRect.y + (ROWS - 1 - row) * boardRect.cellSize + boardRect.cellSize * 0.5;
    const startY = boardRect.y - boardRect.cellSize * 0.8;

    fallingDiscs.push({
      col, row, color,
      x: boardRect.x + col * boardRect.cellSize + boardRect.cellSize * 0.5,
      y: startY,
      vy: 0,
      targetY,
      landed: false,
      t: 0
    });

    board[col][row] = color;
    turn = nextColor(color);
    updateTurnUI();

    if (gameMode === 'online' && roomRef && !isSyncingRemote) {
      roomRef.update({
        board: board,
        turn: turn,
        updatedAt: Date.now()
      });
    }
  }

  function isBoardFull() {
    for (let c = 0; c < COLS; c++) if (!isColFull(c)) return false;
    return true;
  }

  // =========================
  // Win detection
  // =========================
  function checkWinAt(col, row) {
    const color = board[col][row];
    if (!color) return null;

    const dirs = [[1,0], [0,1], [1,1], [1,-1]];

    for (const [dx, dy] of dirs) {
      const cells = [[col, row]];

      for (let k = 1; k < WIN_LENGTH; k++) {
        const c = col + dx * k;
        const r = row + dy * k;
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) break;
        if (board[c][r] !== color) break;
        cells.push([c, r]);
      }

      for (let k = 1; k < WIN_LENGTH; k++) {
        const c = col - dx * k;
        const r = row - dy * k;
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) break;
        if (board[c][r] !== color) break;
        cells.push([c, r]);
      }

      if (cells.length >= WIN_LENGTH) return cells;
    }
    return null;
  }

  function highlightResult(result) {
    const titleEl = document.getElementById('result-title');
    const subEl = document.getElementById('result-sub');

    if (result === 'draw') {
      if (titleEl) titleEl.textContent = 'Draw!';
      if (subEl) subEl.textContent = 'The board is full with no winner.';
      score.draws++;
      updateScoreUI();
      setTimeout(() => showScreen('result'), 600);
      return;
    }

    const winner = result;
    if (titleEl) titleEl.textContent = (winner === 'red' ? 'Red' : 'Blue') + ' Wins!';
    if (subEl) subEl.textContent = 'Four in a row connected!';

    score[winner]++;
    updateScoreUI();
    setTimeout(() => showScreen('result'), 600);
  }

  function updateFalling(dt) {
    for (let i = fallingDiscs.length - 1; i >= 0; i--) {
      const d = fallingDiscs[i];
      if (d.landed) continue;

      d.vy += 2200 * dt;
      d.y += d.vy * dt;

      if (d.y >= d.targetY) {
        d.y = d.targetY;
        d.landed = true;
        d.t = 0;

        safePlaySound('drop_thunk', { volume: 0.9 });

        const win = checkWinAt(d.col, d.row);
        if (win) {
          winningCells = win;
          isGameOver = true;
          safePlaySound('connect_win', { volume: 1.0 });
          highlightResult(d.color);
          return;
        }

        if (isBoardFull()) {
          isGameOver = true;
          highlightResult('draw');
          return;
        }

        if (gameMode === '1p' && turn !== playerColor && !isGameOver) {
          requestAI();
        }
      }
    }

    for (let i = fallingDiscs.length - 1; i >= 0; i--) {
      const d = fallingDiscs[i];
      if (d.landed) {
        d.t += dt;
        if (d.t > 0.2) fallingDiscs.splice(i, 1);
      }
    }
  }

  // =========================
  // AI
  // =========================
  function requestAI() {
    setTimeout(() => {
      if (isGameOver || isPaused || gameMode !== '1p') return;
      const col = aiPick();
      if (col >= 0) dropDisc(col, aiColor);
    }, 450);
  }

  function aiPick() {
    const avail = [];
    for (let c = 0; c < COLS; c++) if (!isColFull(c)) avail.push(c);
    if (avail.length === 0) return -1;

    if (aiDifficulty === 'smart') {
      for (const c of avail) {
        const r = colHeight(c);
        board[c][r] = aiColor;
        const w = checkWinAt(c, r);
        board[c][r] = null;
        if (w) return c;
      }

      for (const c of avail) {
        const r = colHeight(c);
        board[c][r] = playerColor;
        const w = checkWinAt(c, r);
        board[c][r] = null;
        if (w) return c;
      }

      let best = -1;
      let bestScore = -Infinity;

      for (const c of avail) {
        const r = colHeight(c);
        let sc = (3 - Math.abs(c - 3)) * 10;
        board[c][r] = aiColor;

        let danger = false;
        for (let cc = 0; cc < COLS; cc++) {
          if (isColFull(cc)) continue;
          const rr = colHeight(cc);
          board[cc][rr] = playerColor;
          const ww = checkWinAt(cc, rr);
          board[cc][rr] = null;
          if (ww) { danger = true; break; }
        }

        board[c][r] = null;
        if (danger) sc -= 200;
        if (sc > bestScore) { bestScore = sc; best = c; }
      }

      if (best >= 0) return best;
    }

    return avail[Math.floor(Math.random() * avail.length)];
  }

  // =========================
  // Rendering
  // =========================
  function draw() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    ctx.clearRect(0, 0, W, H);
    drawBackground(W, H);
    drawBoard(W, H);
    drawFallingDiscs();
    drawPreview();
    drawWinHighlights();
  }

  function drawBackground(W, H) {
    const pat = images['board_background_pattern'];
    if (pat) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      const iw = pat.width || 256;
      const ih = pat.height || 256;
      for (let y = 0; y < H; y += ih) {
        for (let x = 0; x < W; x += iw) {
          ctx.drawImage(pat, x, y, iw, ih);
        }
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawBoard() {
    const { x, y, cellSize, gap } = boardRect;
    const boardW = COLS * cellSize;
    const boardH = ROWS * cellSize;

    const tray = images['base_tray_dark_brown'];
    if (tray) {
      const pad = 8;
      ctx.drawImage(tray, x - pad, y - pad, boardW + pad * 2, boardH + pad * 2 + 10);
    }

    const frame = images['board_frame_yellow'];
    if (frame) {
      const pad = 6;
      ctx.drawImage(frame, x - pad, y - pad, boardW + pad * 2, boardH + pad * 2);
    }

    const slot = images['slot_cell'];
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const cx = x + c * cellSize + gap;
        const cy = y + r * cellSize + gap;
        const cw = cellSize - gap * 2;
        const ch = cellSize - gap * 2;

        if (slot) {
          ctx.drawImage(slot, cx, cy, cw, ch);
        } else {
          ctx.fillStyle = '#1a1a1a';
          ctx.fillRect(cx, cy, cw, ch);
        }

        const color = board[c][r];
        if (color) {
          drawDiscAt(cx + cw * 0.5, cy + ch * 0.5, boardRect.radius, color);
        }
      }
    }

    for (let c = 0; c < COLS; c++) {
      if (isColFull(c)) {
        const cx = x + c * cellSize;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(cx, y, cellSize, boardH);
        ctx.restore();
      }
    }
  }

  function drawDiscAt(cx, cy, radius, color) {
    const img = color === 'red' ? images['disc_red_token'] : images['disc_blue_token'];
    if (img) {
      const s = radius * 2.1;
      ctx.drawImage(img, cx - s * 0.5, cy - s * 0.5, s, s);
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = color === 'red' ? '#e53e3e' : '#3182ce';
      ctx.fill();
    }
  }

  function drawFallingDiscs() {
    for (const d of fallingDiscs) {
      drawDiscAt(d.x, d.y, boardRect.radius, d.color);
    }
  }

  function drawPreview() {
    if (!pointerActive || !canPlayerAct()) return;
    if (hoveredCol < 0 || hoveredCol >= COLS) return;
    if (isColFull(hoveredCol)) return;

    const { x, y, cellSize, radius } = boardRect;
    const cx = x + hoveredCol * cellSize + cellSize * 0.5;
    const cy = y - cellSize * 0.5;
    const img = images['disc_preview_shadow'];
    const s = radius * 2.1;

    if (img) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.drawImage(img, cx - s * 0.5, cy - s * 0.5, s, s);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = turn === 'red' ? '#e53e3e' : '#3182ce';
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWinHighlights() {
    if (!winningCells || winningCells.length === 0) return;
    const { x, y, cellSize, radius } = boardRect;

    for (const [c, r] of winningCells) {
      const cx = x + c * cellSize + cellSize * 0.5;
      const cy = y + (ROWS - 1 - r) * cellSize + cellSize * 0.5;
      const color = board[c][r];
      const ring = color === 'red' ? images['win_highlight_ring_red'] : images['win_highlight_ring_blue'];
      const s = radius * 2.6;
      const pulse = 1 + Math.sin(animTime * 6) * 0.08;

      if (ring) {
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        ctx.drawImage(ring, -s * 0.5, -s * 0.5, s, s);
        ctx.restore();
      } else {
        ctx.save();
        ctx.strokeStyle = color === 'red' ? '#ff9f9f' : '#9fd3ff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.15 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // =========================
  // Game loop
  // =========================
  function tick(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    animTime += dt;

    if (!isPaused && !isGameOver) {
      updateFalling(dt);
    }

    draw();
    animId = requestAnimationFrame(tick);
  }

  // =========================
  // Public controls
  // =========================
  function setMode(mode) {
    gameMode = mode;
    const b1 = document.getElementById('btn-mode-1p');
    const b2 = document.getElementById('btn-mode-2p');
    const bOnline = document.getElementById('btn-mode-online');
    const diffBlock = document.getElementById('difficulty-block');
    const inviteBox = document.getElementById('online-invite-box');

    if (b1) b1.classList.toggle('active', mode === '1p');
    if (b2) b2.classList.toggle('active', mode === '2p');
    if (bOnline) bOnline.classList.toggle('active', mode === 'online');

    if (diffBlock) diffBlock.style.display = mode === '1p' ? 'block' : 'none';
    if (inviteBox) inviteBox.style.display = mode === 'online' ? 'block' : 'none';
  }

  function setDifficulty(diff) {
    aiDifficulty = diff;
    const e = document.getElementById('btn-diff-easy');
    const s = document.getElementById('btn-diff-smart');
    if (e) e.classList.toggle('active', diff === 'easy');
    if (s) s.classList.toggle('active', diff === 'smart');
  }

  function setPlayerColor(color) {
    playerColor = color;
    aiColor = nextColor(color);
    const redBtn = document.getElementById('btn-color-red');
    const blueBtn = document.getElementById('btn-color-blue');
    if (redBtn) redBtn.classList.toggle('active', color === 'red');
    if (blueBtn) blueBtn.classList.toggle('active', color === 'blue');
  }

  function startGame() {
    if (gameMode === 'online' && !roomRef) {
      createInviteRoom();
    }
    showScreen('hud');
    resetBoard();
    safePlayMusic('background_music', { volume: 0.4 });
    if (gameMode === '1p' && turn !== playerColor) requestAI();
  }

  function toggleMute() {
    isMuted = !isMuted;
    if (btnMute) btnMute.textContent = isMuted ? '🔇' : '🔊';
    document.body.classList.toggle('muted', isMuted);
    if (isMuted) safeStopMusic();
    else safePlayMusic('background_music', { volume: 0.4 });
  }

  function restartRound() {
    showScreen('hud');
    resetBoard();
    if (gameMode === 'online' && roomRef) {
      roomRef.update({ board: board, turn: 'red', updatedAt: Date.now() });
    }
    if (gameMode === '1p' && turn !== playerColor) requestAI();
  }

  function newRound() {
    restartRound();
  }

  function resumeGame() {
    isPaused = false;
    showScreen('hud');
  }

  function backToMenu() {
    isPaused = false;
    isGameOver = false;
    showScreen('menu');
    safePlayMusic('menu_music', { volume: 0.4 });
  }

  // =========================
  // Init
  // =========================
  function init() {
    resize();
    resetBoard();

    preloadImages(() => {
      loadDone = true;

      const startParam = tg && tg.initDataUnsafe ? tg.initDataUnsafe.start_param : null;
      if (startParam && startParam.startsWith('room_')) {
        joinInviteRoom(startParam);
      } else {
        showScreen('menu');
        safePlayMusic('menu_music', { volume: 0.4 });
      }

      if (!animId) animId = requestAnimationFrame(tick);
    });

    attachInput();
  }

  window.__game = {
    setMode, setDifficulty, setPlayerColor,
    startGame, toggleMute, restartRound, newRound, resumeGame, backToMenu,
    createInviteRoom, shareInviteTelegram, joinInviteRoom
  };

  init();
})();
