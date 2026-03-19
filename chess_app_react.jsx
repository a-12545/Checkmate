import React, { useState } from "react";

const initialBoard = [
  ["r","n","b","q","k","b","n","r"],
  ["p","p","p","p","p","p","p","p"],
  ["","","","","","","",""],
  ["","","","","","","",""],
  ["","","","","","","",""],
  ["","","","","","","",""],
  ["P","P","P","P","P","P","P","P"],
  ["R","N","B","Q","K","B","N","R"],
];

const pieceSymbols = {
  r: "♜", n: "♞", b: "♝", q: "♛", k: "♚", p: "♟",
  R: "♖", N: "♘", B: "♗", Q: "♕", K: "♔", P: "♙"
};

const clone = (b) => b.map(r => [...r]);
const inBounds = (r,c) => r>=0 && r<8 && c>=0 && c<8;
const isWhite = (p) => p && p === p.toUpperCase();
const isBlack = (p) => p && p === p.toLowerCase();

function getMoves(board, r, c) {
  const p = board[r][c];
  if (!p) return [];
  const moves = [];
  const white = isWhite(p);

  const add = (nr,nc) => {
    if (!inBounds(nr,nc)) return;
    const t = board[nr][nc];
    if (!t || (white ? isBlack(t) : isWhite(t))) moves.push([nr,nc]);
  };

  if (p.toLowerCase()==='p') {
    const dir = white ? -1 : 1;
    if (!board[r+dir]?.[c]) moves.push([r+dir,c]);
    if ((white && r===6) || (!white && r===1)) {
      if (!board[r+dir]?.[c] && !board[r+2*dir]?.[c]) moves.push([r+2*dir,c]);
    }
    [[r+dir,c-1],[r+dir,c+1]].forEach(([nr,nc])=>{
      if (inBounds(nr,nc)) {
        const t = board[nr][nc];
        if (t && (white ? isBlack(t) : isWhite(t))) moves.push([nr,nc]);
      }
    });
  }

  if (p.toLowerCase()==='n') {
    [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(([dr,dc])=>add(r+dr,c+dc));
  }

  const slide = (dirs) => {
    dirs.forEach(([dr,dc])=>{
      let nr=r+dr,nc=c+dc;
      while(inBounds(nr,nc)){
        const t = board[nr][nc];
        if (!t) moves.push([nr,nc]);
        else {
          if (white ? isBlack(t) : isWhite(t)) moves.push([nr,nc]);
          break;
        }
        nr+=dr; nc+=dc;
      }
    });
  };

  if (p.toLowerCase()==='b') slide([[1,1],[1,-1],[-1,1],[-1,-1]]);
  if (p.toLowerCase()==='r') slide([[1,0],[-1,0],[0,1],[0,-1]]);
  if (p.toLowerCase()==='q') slide([[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]);

  if (p.toLowerCase()==='k') {
    [[1,1],[1,0],[1,-1],[-1,1],[-1,0],[-1,-1],[0,1],[0,-1]].forEach(([dr,dc])=>add(r+dr,c+dc));
  }

  return moves;
}

function evaluate(board) {
  const values = {p:1,n:3,b:3,r:5,q:9,k:100};
  let score = 0;
  for (let r=0;r<8;r++) for (let c=0;c<8;c++) {
    const p = board[r][c];
    if (!p) continue;
    const val = values[p.toLowerCase()];
    score += isWhite(p) ? val : -val;
  }
  return score;
}

function getAllMoves(board, white) {
  const moves = [];
  for (let r=0;r<8;r++) for (let c=0;c<8;c++) {
    const p = board[r][c];
    if (!p) continue;
    if (white ? isWhite(p) : isBlack(p)) {
      const ms = getMoves(board,r,c);
      ms.forEach(([mr,mc])=>moves.push([[r,c],[mr,mc]]));
    }
  }
  return moves;
}

function minimax(board, depth, isMax) {
  if (depth===0) return evaluate(board);

  const moves = getAllMoves(board, isMax);
  let best = isMax ? -Infinity : Infinity;

  for (let [[r,c],[mr,mc]] of moves) {
    const nb = clone(board);
    nb[mr][mc] = nb[r][c];
    nb[r][c] = "";

    const val = minimax(nb, depth-1, !isMax);
    best = isMax ? Math.max(best,val) : Math.min(best,val);
  }

  return best;
}

function bestMove(board, level) {
  let best = null;
  let bestScore = Infinity;

  const moves = getAllMoves(board,false);

  for (let [[r,c],[mr,mc]] of moves) {
    const nb = clone(board);
    nb[mr][mc] = nb[r][c];
    nb[r][c] = "";

    const score = minimax(nb, level-1, true);

    if (score < bestScore) {
      bestScore = score;
      best = [[r,c],[mr,mc]];
    }
  }
  return best;
}

export default function ChessApp() {
  const [board, setBoard] = useState(initialBoard);
  const [selected, setSelected] = useState(null);
  const [whiteTurn, setWhiteTurn] = useState(true);
  const [promotion, setPromotion] = useState(null);
  const [aiLevel, setAiLevel] = useState(1);

  const makeMove = (b, r,c,mr,mc, promo=null) => {
    const nb = clone(b);
    let p = nb[r][c];

    nb[mr][mc] = promo || p;
    nb[r][c] = "";

    return nb;
  };

  const handleClick = (r,c) => {
    if (!whiteTurn || promotion) return;

    const p = board[r][c];

    if (selected) {
      const [sr,sc] = [selected.r, selected.c];
      const moves = getMoves(board,sr,sc);
      const valid = moves.some(([mr,mc])=>mr===r && mc===c);

      if (valid) {
        const piece = board[sr][sc];

        if (piece==='P' && r===0) {
          setPromotion({sr,sc,r,c});
          return;
        }

        const nb = makeMove(board,sr,sc,r,c);
        setBoard(nb);
        setSelected(null);
        setWhiteTurn(false);

        setTimeout(()=>{
          const ai = bestMove(nb, aiLevel);
          if (ai) {
            const [[ar,ac],[mr,mc]] = ai;
            const nb2 = makeMove(nb,ar,ac,mr,mc);
            setBoard(nb2);
          }
          setWhiteTurn(true);
        }, 300);
      } else setSelected(null);
    } else {
      if (p && isWhite(p)) setSelected({r,c});
    }
  };

  const handlePromotion = (choice) => {
    const {sr,sc,r,c} = promotion;
    const nb = makeMove(board,sr,sc,r,c, choice);
    setBoard(nb);
    setPromotion(null);
    setWhiteTurn(false);

    setTimeout(()=>{
      const ai = bestMove(nb, aiLevel);
      if (ai) {
        const [[ar,ac],[mr,mc]] = ai;
        const nb2 = makeMove(nb,ar,ac,mr,mc);
        setBoard(nb2);
      }
      setWhiteTurn(true);
    },300);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <h1 className="text-2xl font-bold mb-2">ThinkMate Chess</h1>

      <div className="mb-2">
        <label>AI Level: </label>
        <select value={aiLevel} onChange={(e)=>setAiLevel(Number(e.target.value))}>
          <option value={1}>Easy</option>
          <option value={2}>Medium</option>
          <option value={3}>Hard</option>
        </select>
      </div>

      <div className="grid grid-cols-8 border-4 border-black">
        {board.map((row,rIdx)=>row.map((cell,cIdx)=>{
          const dark = (rIdx+cIdx)%2;
          const isSel = selected && selected.r===rIdx && selected.c===cIdx;
          return (
            <div
              key={rIdx+"-"+cIdx}
              onClick={()=>handleClick(rIdx,cIdx)}
              className={`w-16 h-16 flex items-center justify-center text-2xl cursor-pointer ${dark?"bg-green-700":"bg-green-200"} ${isSel?"ring-4 ring-yellow-400":""}`}
            >
              {pieceSymbols[cell]}
            </div>
          );
        }))}
      </div>

      {promotion && (
        <div className="mt-4 flex gap-2">
          {["Q","R","B","N"].map(p => (
            <button key={p} onClick={()=>handlePromotion(p)} className="p-2 bg-white border">
              {pieceSymbols[p]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
