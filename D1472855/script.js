/**
 * 五子棋 Gomoku — script.js
 * 15×15 棋盤，黑棋先行，先連五子者獲勝
 */

const BOARD_SIZE = 15;
const WIN_LEN    = 5;

// Star-point positions (row, col), 0-indexed
const STAR_POINTS = [
  [3,3],[3,7],[3,11],
  [7,3],[7,7],[7,11],
  [11,3],[11,7],[11,11]
];

// Four axis directions for win checking
const DIRS = [
  [0, 1],   // horizontal →
  [1, 0],   // vertical ↓
  [1, 1],   // diagonal ↘
  [1,-1],   // diagonal ↙
];

// ── Game state ──────────────────────────────────────────
let board       = [];   // 2-D array of null | 'black' | 'white'
let currentTurn = 'black';
let gameOver    = false;
let cellEls     = [];   // flat DOM cell array

// ── Initialise / restart ────────────────────────────────
function initGame() {
  board = Array.from({ length: BOARD_SIZE }, () =>
    Array(BOARD_SIZE).fill(null)
  );
  currentTurn = 'black';
  gameOver    = false;

  buildBoard();
  updateStatus();
  document.getElementById('win-modal').classList.add('hidden');
}

// ── Build the 15×15 DOM grid ────────────────────────────
function buildBoard() {
  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';
  cellEls = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell empty';
      cell.dataset.row = r;
      cell.dataset.col = c;
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', `第${r+1}行第${c+1}列`);

      // Edge classes (clip outer half-lines)
      if (r === 0)              cell.classList.add('edge-top');
      if (r === BOARD_SIZE - 1) cell.classList.add('edge-bottom');
      if (c === 0)              cell.classList.add('edge-left');
      if (c === BOARD_SIZE - 1) cell.classList.add('edge-right');

      // Star points
      if (STAR_POINTS.some(([sr, sc]) => sr === r && sc === c)) {
        const dot = document.createElement('span');
        dot.className = 'star-dot';
        cell.appendChild(dot);
      }

      // Ghost hover piece
      const ghost = document.createElement('div');
      ghost.className = 'ghost g-black';
      cell.appendChild(ghost);

      cell.addEventListener('click', onCellClick);
      cell.addEventListener('mouseenter', onCellHover);

      boardEl.appendChild(cell);
      cellEls.push(cell);
    }
  }
}

// ── Hover: update ghost colour to current turn ──────────
function onCellHover(e) {
  if (gameOver) return;
  const cell = e.currentTarget;
  if (!cell.classList.contains('empty')) return;
  const ghost = cell.querySelector('.ghost');
  if (ghost) ghost.className = `ghost g-${currentTurn}`;
}

// ── Click: place piece ──────────────────────────────────
function onCellClick(e) {
  if (gameOver) return;
  const cell = e.currentTarget;
  const r = Number(cell.dataset.row);
  const c = Number(cell.dataset.col);

  if (board[r][c] !== null) return;   // already occupied

  placePiece(r, c, currentTurn);

  const winLine = checkWin(r, c, currentTurn);
  if (winLine) {
    highlightWinners(winLine);
    endGame(currentTurn);
    return;
  }

  currentTurn = currentTurn === 'black' ? 'white' : 'black';
  updateStatus();
}

// ── Place a piece on board ──────────────────────────────
function placePiece(r, c, color) {
  board[r][c] = color;

  const cell = cellEls[r * BOARD_SIZE + c];
  cell.classList.remove('empty');

  // Remove ghost & listeners  (cell is now occupied)
  const ghost = cell.querySelector('.ghost');
  if (ghost) ghost.remove();
  cell.removeEventListener('click', onCellClick);
  cell.removeEventListener('mouseenter', onCellHover);
  cell.style.cursor = 'default';

  const piece = document.createElement('div');
  piece.className = `piece ${color} drop`;
  cell.appendChild(piece);
}

// ── Status bar ──────────────────────────────────────────
function updateStatus() {
  const el   = document.getElementById('status-text');
  const icon = currentTurn === 'black'
    ? '<span class="stone-dot black-dot">●</span>'
    : '<span class="stone-dot white-dot">●</span>';
  const name = currentTurn === 'black' ? '黑棋' : '白棋';
  el.innerHTML = `輪到 ${icon} ${name}落子`;
}

// ── Win detection ───────────────────────────────────────
/**
 * Check all four axes from (row, col).
 * Returns the winning cell array, or null.
 */
function checkWin(row, col, color) {
  for (const [dr, dc] of DIRS) {
    const line = collectLine(row, col, dr, dc, color);
    if (line.length >= WIN_LEN) return line;
  }
  return null;
}

/** Collect consecutive same-colour cells along one axis */
function collectLine(row, col, dr, dc, color) {
  const result = [[row, col]];

  for (let s = 1; s < WIN_LEN; s++) {
    const r = row + dr * s, c = col + dc * s;
    if (outOfBounds(r, c) || board[r][c] !== color) break;
    result.push([r, c]);
  }
  for (let s = 1; s < WIN_LEN; s++) {
    const r = row - dr * s, c = col - dc * s;
    if (outOfBounds(r, c) || board[r][c] !== color) break;
    result.unshift([r, c]);
  }
  return result;
}

function outOfBounds(r, c) {
  return r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE;
}

// ── Highlight winning pieces ────────────────────────────
function highlightWinners(cells) {
  cells.forEach(([r, c]) => {
    const piece = cellEls[r * BOARD_SIZE + c].querySelector('.piece');
    if (piece) piece.classList.add('winner');
  });
}

// ── Game over ───────────────────────────────────────────
function endGame(winner) {
  gameOver = true;

  const label = winner === 'black' ? '⚫ 黑棋獲勝' : '⚪ 白棋獲勝';
  const icon  = winner === 'black' ? '⚫' : '⚪';

  // Status bar
  document.getElementById('status-text').innerHTML = `🎉 ${label}！`;

  // Modal
  document.getElementById('modal-icon').textContent  = icon;
  document.getElementById('modal-title').textContent = label + '！';
  document.getElementById('win-modal').classList.remove('hidden');
}

// ── Restart ─────────────────────────────────────────────
function restartGame() { initGame(); }

// ── Boot ────────────────────────────────────────────────
initGame();
