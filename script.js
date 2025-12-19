/* jshint loopfunc: true */
const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const bScoreEl = document.getElementById('black-score');
const wScoreEl = document.getElementById('white-score');
const aiLevelEl = document.getElementById('ai-level');

let board = Array(8).fill().map(() => Array(8).fill(0)); 
let currentPlayer = 1; 

const weights = [
    [100, -35, 10,  5,  5, 10, -35, 100],
    [-35, -50, -2, -2, -2, -2, -50, -35],
    [ 10,  -2,  5,  2,  2,  5,  -2,  10],
    [  5,  -2,  2,  0,  0,  2,  -2,   5],
    [  5,  -2,  2,  0,  0,  2,  -2,   5],
    [ 10,  -2,  5,  2,  2,  5,  -2,  10],
    [-35, -50, -2, -2, -2, -2, -50, -35],
    [100, -35, 10,  5,  5, 10, -35, 100]
];

function initGame() {
    board = Array(8).fill().map(() => Array(8).fill(0));
    board[3][3] = 2; board[3][4] = 1;
    board[4][3] = 1; board[4][4] = 2;
    currentPlayer = 1;
    statusEl.innerText = "目前回合：黑棋 (玩家)";
    renderBoard();
}

function resetGame() { if(confirm("重開棋局？")) initGame(); }

function createPieceDOM(player) {
    const container = document.createElement('div');
    container.className = 'piece-container' + (player === 2 ? ' is-white' : '');
    const b = document.createElement('div'); b.className = 'side black';
    const w = document.createElement('div'); w.className = 'side white';
    container.appendChild(b); container.appendChild(w);
    return container;
}

function renderBoard() {
    boardEl.innerHTML = '';
    let b = 0, w = 0;
    const moves = (currentPlayer === 1) ? getMovesWithCount(1) : [];

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.onclick = () => playerMove(r, c);
            
            if (board[r][c] !== 0) {
                cell.appendChild(createPieceDOM(board[r][c]));
                if (board[r][c] === 1) { b++; } else { w++; }
            } else {
                const move = moves.find(m => m.r === r && m.c === c);
                if (move) {
                    const hint = document.createElement('div');
                    hint.className = 'hint-count';
                    hint.innerText = move.count;
                    cell.appendChild(hint);
                }
            }
            boardEl.appendChild(cell);
        }
    }
    bScoreEl.innerText = b; wScoreEl.innerText = w;
}

function canFlip(r, c, player) {
    let total = [];
    if (board[r][c] !== 0) return total;
    const opponent = 3 - player;
    const dirs = [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
    for (let [dr, dc] of dirs) {
        let temp = [], nr = r + dr, nc = c + dc;
        while (nr>=0 && nr<8 && nc>=0 && nc<8 && board[nr][nc] === opponent) {
            temp.push({r: nr, c: nc});
            nr += dr; nc += dc;
        }
        if (nr>=0 && nr<8 && nc>=0 && nc<8 && board[nr][nc] === player) total = total.concat(temp);
    }
    return total;
}

function getMovesWithCount(player) {
    let m = [];
    for(let r=0; r<8; r++) for(let c=0; c<8; c++) {
        const flips = canFlip(r, c, player);
        if (flips.length > 0) m.push({r, c, count: flips.length});
    }
    return m;
}

// 核心修正：慢速且保證最後一顆也翻完
async function executeMove(r, c, player) {
    const flips = canFlip(r, c, player);
    board[r][c] = player;
    renderBoard(); 

    for (let pos of flips) {
        // 每顆棋子開始翻轉前等待 800 毫秒，製造依序感
        await new Promise(res => setTimeout(res, 800)); 
        board[pos.r][pos.c] = player;
        
        const idx = pos.r * 8 + pos.c;
        const container = boardEl.children[idx].querySelector('.piece-container');
        if (container) {
            if (player === 2) container.classList.add('is-white');
            else container.classList.remove('is-white');
        }
        updateScoreOnly();
    }
    
    // --- 重要修正：在整個迴圈結束後，額外等待 1500 毫秒 ---
    // 這確保了「最後一顆棋子」的 CSS 動畫（1.5s）能被玩家完整看到
    await new Promise(res => setTimeout(res, 1500)); 
}

function updateScoreOnly() {
    let b = 0, w = 0;
    for(let r=0; r<8; r++) for(let c=0; c<8; c++){
        if(board[r][c] === 1) b++; else if(board[r][c] === 2) w++;
    }
    bScoreEl.innerText = b; wScoreEl.innerText = w;
}

async function playerMove(r, c) {
    if (currentPlayer !== 1) return;
    const flips = canFlip(r, c, 1);
    if (flips.length === 0) return;
    
    await executeMove(r, c, 1);
    currentPlayer = 2;
    renderBoard(); // 動畫完畢後重整棋盤（清除提示）
    statusEl.innerText = "電腦思考中...";
    setTimeout(computerMove, 500); // 這裡不用等太久，因為 executeMove 已經等過了
}

async function computerMove() {
    let moves = getMovesWithCount(2);
    if (moves.length === 0) { 
        currentPlayer = 1; statusEl.innerText = "電腦Pass，換你下"; renderBoard(); return; 
    }

    let best;
    if (aiLevelEl.value === 'basic') {
        best = moves.reduce((a, b) => b.count > a.count ? b : a);
    } else {
        best = moves.reduce((a, b) => weights[b.r][b.c] > weights[a.r][a.c] ? b : a);
    }

    await executeMove(best.r, best.c, 2);
    currentPlayer = 1;
    statusEl.innerText = "目前回合：黑棋 (玩家)";
    renderBoard();
}

initGame();
initGame();
initGame();