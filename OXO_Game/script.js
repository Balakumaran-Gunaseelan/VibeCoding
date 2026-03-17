const WINS = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6]           // diagonals
];

let board       = Array(9).fill(null);
let gameOver    = false;
let aiThinking  = false;
let currentTurn = 'X';           // 'X' always goes first
let mode        = 'ai';          // 'ai' | 'pvp'
let scores      = { X: 0, O: 0, draw: 0 };
let streaks     = { X: 0, O: 0 };

const cells         = document.querySelectorAll('.cell');
const statusEl      = document.getElementById('status');
const btnReset      = document.getElementById('btn-reset');
const diffSelect    = document.getElementById('difficulty');
const diffRow       = document.getElementById('difficulty-row');
const modeBtns      = document.querySelectorAll('.mode-btn');
const labelX        = document.getElementById('label-x');
const labelO        = document.getElementById('label-o');
const boardEl       = document.getElementById('board');
const winLineSvg    = document.getElementById('win-line');
const winLineEl     = document.getElementById('win-line-el');
const scoreEls      = {
  X:    document.getElementById('score-x'),
  O:    document.getElementById('score-o'),
  draw: document.getElementById('score-draw'),
};
const streakEls     = {
  X: document.getElementById('streak-x'),
  O: document.getElementById('streak-o'),
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function checkWinner(b) {
  for (const [a, c, d] of WINS) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line: [a, c, d] };
  }
  return null;
}

function isDraw(b) {
  return b.every(Boolean) && !checkWinner(b);
}

function emptyCells(b) {
  return b.reduce((acc, v, i) => (v === null ? [...acc, i] : acc), []);
}

// ── AI (minimax + alpha-beta) ─────────────────────────────────────────────────

function minimax(b, isMax, alpha, beta) {
  const result = checkWinner(b);
  if (result) return result.winner === 'O' ? 10 : -10;
  if (isDraw(b)) return 0;

  let best = isMax ? -Infinity : Infinity;
  for (const i of emptyCells(b)) {
    b[i] = isMax ? 'O' : 'X';
    const score = minimax(b, !isMax, alpha, beta);
    b[i] = null;
    if (isMax) { best = Math.max(best, score); alpha = Math.max(alpha, best); }
    else        { best = Math.min(best, score); beta  = Math.min(beta,  best); }
    if (beta <= alpha) break;
  }
  return best;
}

function bestMove(b) {
  let best = -Infinity, move = -1;
  for (const i of emptyCells(b)) {
    b[i] = 'O';
    const score = minimax(b, false, -Infinity, Infinity);
    b[i] = null;
    if (score > best) { best = score; move = i; }
  }
  return move;
}

function aiMove() {
  const empty = emptyCells(board);
  if (!empty.length) return;
  const diff = diffSelect.value;
  let idx;
  if (diff === 'easy' || (diff === 'medium' && Math.random() < 0.5)) {
    idx = empty[Math.floor(Math.random() * empty.length)];
  } else {
    idx = bestMove(board);
  }
  board[idx] = 'O';
  renderCell(idx, 'O');
  evaluate();
}

// ── Render ───────────────────────────────────────────────────────────────────

function renderCell(idx, mark) {
  const cell = cells[idx];
  cell.textContent = mark;
  cell.classList.add(mark.toLowerCase(), 'taken', 'placed');
  cell.addEventListener('animationend', () => cell.classList.remove('placed'), { once: true });
}

function setStatus(text, cls = '') {
  statusEl.textContent = text;
  statusEl.className   = `status ${cls}`;
}

function highlightWin(line, winner) {
  line.forEach(i => cells[i].classList.add('winner'));
  drawWinLine(line, winner);
}

function drawWinLine(line, winner) {
  const boardRect = boardEl.getBoundingClientRect();
  const c1 = cells[line[0]].getBoundingClientRect();
  const c2 = cells[line[2]].getBoundingClientRect();

  const x1 = c1.left + c1.width  / 2 - boardRect.left;
  const y1 = c1.top  + c1.height / 2 - boardRect.top;
  const x2 = c2.left + c2.width  / 2 - boardRect.left;
  const y2 = c2.top  + c2.height / 2 - boardRect.top;
  const len = Math.hypot(x2 - x1, y2 - y1);

  winLineEl.setAttribute('x1', x1);
  winLineEl.setAttribute('y1', y1);
  winLineEl.setAttribute('x2', x2);
  winLineEl.setAttribute('y2', y2);
  winLineEl.setAttribute('stroke', winner === 'X' ? '#63b3ed' : '#f687b3');
  winLineEl.style.strokeDasharray  = len;
  winLineEl.style.strokeDashoffset = len;
  winLineEl.style.transition = 'none';
  winLineSvg.style.display = 'block';

  requestAnimationFrame(() => {
    winLineEl.style.transition = 'stroke-dashoffset 0.45s ease';
    winLineEl.style.strokeDashoffset = 0;
  });
}

function clearWinLine() {
  winLineSvg.style.display = 'none';
  winLineEl.style.transition = 'none';
  winLineEl.style.strokeDashoffset = 0;
}

function turnStatus() {
  if (mode === 'ai') {
    return currentTurn === 'X' ? 'Your turn' : 'AI is thinking...';
  }
  return `Player ${currentTurn === 'X' ? '1' : '2'} (${currentTurn}) turn`;
}

// ── Game flow ─────────────────────────────────────────────────────────────────

function evaluate() {
  const result = checkWinner(board);
  if (result) {
    highlightWin(result.line, result.winner);
    gameOver = true;
    scores[result.winner]++;
    updateScores();
    updateStreaks(result.winner);

    if (mode === 'ai') {
      setStatus(result.winner === 'X' ? 'You win!' : 'AI wins!',
                result.winner === 'X' ? 'win' : 'lose');
    } else {
      const pNum = result.winner === 'X' ? '1' : '2';
      setStatus(`Player ${pNum} (${result.winner}) wins!`, 'win');
    }
    scheduleAutoReset();
    return;
  }
  if (isDraw(board)) {
    gameOver = true;
    scores.draw++;
    updateScores();
    updateStreaks(null);
    setStatus("It's a draw!", 'draw');
    scheduleAutoReset();
  }
}

function scheduleAutoReset() {
  setTimeout(() => {
    setStatus('Next game starting...');
    setTimeout(resetGame, 800);
  }, 2000);
}

function updateScores() {
  scoreEls.X.textContent    = scores.X;
  scoreEls.O.textContent    = scores.O;
  scoreEls.draw.textContent = scores.draw;
}

function updateStreaks(winner) {
  if (winner === 'X')      { streaks.X++; streaks.O = 0; }
  else if (winner === 'O') { streaks.X = 0; streaks.O++; }
  else                     { streaks.X = 0; streaks.O = 0; }
  streakEls.X.textContent = streaks.X >= 2 ? `🔥 ${streaks.X}` : '';
  streakEls.O.textContent = streaks.O >= 2 ? `🔥 ${streaks.O}` : '';
}

function updateLabels() {
  if (mode === 'ai') {
    labelX.textContent = 'You (X)';
    labelO.textContent = 'AI (O)';
  } else {
    labelX.textContent = 'Player 1 (X)';
    labelO.textContent = 'Player 2 (O)';
  }
}

function resetGame() {
  board       = Array(9).fill(null);
  gameOver    = false;
  aiThinking  = false;
  currentTurn = 'X';
  cells.forEach(c => { c.textContent = ''; c.className = 'cell'; });
  clearWinLine();
  boardEl.dataset.turn = 'X';
  setStatus(turnStatus());
}

// ── Mode switching ────────────────────────────────────────────────────────────

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const selected = btn.dataset.mode;
    if (selected === mode) return;
    mode = selected;

    modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    diffRow.classList.toggle('hidden', mode === 'pvp');

    scores  = { X: 0, O: 0, draw: 0 };
    streaks = { X: 0, O: 0 };
    streakEls.X.textContent = '';
    streakEls.O.textContent = '';
    updateScores();
    updateLabels();
    resetGame();
  });
});

// ── Cell clicks ───────────────────────────────────────────────────────────────

cells.forEach(cell => {
  cell.addEventListener('click', () => {
    const idx = parseInt(cell.dataset.index);
    if (gameOver || board[idx] || aiThinking) return;

    board[idx] = currentTurn;
    renderCell(idx, currentTurn);
    evaluate();
    if (gameOver) return;

    if (mode === 'pvp') {
      currentTurn = currentTurn === 'X' ? 'O' : 'X';
      boardEl.dataset.turn = currentTurn;
      setStatus(turnStatus());
    } else {
      // vs AI: player just played X, now AI plays O
      aiThinking = true;
      boardEl.dataset.turn = '';
      setStatus('AI is thinking...');
      const delay = 600 + Math.floor(Math.random() * 700); // 600–1300ms
      setTimeout(() => {
        aiMove();
        aiThinking = false;
        if (!gameOver) {
          boardEl.dataset.turn = 'X';
          setStatus('Your turn');
        }
      }, delay);
    }
  });
});

btnReset.addEventListener('click', resetGame);

// Init
boardEl.dataset.turn = 'X';
