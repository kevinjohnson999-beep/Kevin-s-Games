// Shared by the table on this device and the private online match service.
const TableRules = (() => {
  const tableSides = ["left", "right", "top", "bottom"];
  function makeEmptyBoard() {
    return {
      spinner: null,
      left: [],
      right: [],
      top: [],
      bottom: [],
    };
  }

  function makeDeck() {
    const deck = [];
    for (let left = 0; left <= 6; left += 1) {
      for (let right = left; right <= 6; right += 1) {
        deck.push({ id: `${left}-${right}`, left, right });
      }
    }
    return shuffle(deck);
  }

  function shuffle(items) {
    const array = [...items];
    for (let index = array.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [array[index], array[swapIndex]] = [array[swapIndex], array[index]];
    }
    return array;
  }

  function chooseStarter(players) {
    let best = { playerIndex: 0, value: -1, tile: null };
    players.forEach((player, playerIndex) => {
      player.hand.forEach((tile) => {
        const isDouble = tile.left === tile.right;
        const value = isDouble ? 100 + tile.left : tile.left + tile.right;
        if (value > best.value) best = { playerIndex, value, tile };
      });
    });
    return best;
  }

  function previousWinner(players, round, result) {
    if (result?.round === round - 1 && Number.isInteger(result.winner) && players[result.winner]) {
      return result.winner;
    }
    // Older between-round saves may have only the finished hands, not a recap.
    const out = players.findIndex(p => !p.hand?.length);
    if (out !== -1) return out;
    const pips = players.map(p => p.hand.reduce((sum, tile) => sum + tileValue(tile), 0));
    return pips.indexOf(Math.min(...pips));
  }

  function dealRound({players, round, roundResult}) {
    const winner = round === 1 ? null : previousWinner(players, round, roundResult);
    const handSize = players.length === 2 ? 7 : 5;
    for (;;) {
      const boneyard = makeDeck();
      for (const player of players) player.hand = boneyard.splice(0, handSize).sort(sortTiles);
      if (winner !== null) return {boneyard, current: winner, openerId: null};
      const {playerIndex, tile} = chooseStarter(players);
      if (isDouble(tile)) return {boneyard, current: playerIndex, openerId: tile.id};
    }
  }

  function sortTiles(a, b) {
    return b.left + b.right - (a.left + a.right) || b.left - a.left || b.right - a.right;
  }

  function tileValue(tile) {
    return tile.left + tile.right;
  }

  function isDouble(tile) {
    return tile != null && tile.left === tile.right;
  }

  function centerOnDouble(board, side, index) {
    const back = side === "left" ? "right" : "left";
    const arm = board[side], spinner = arm[index];
    const flip = t => ({ left: t.right, right: t.left });
    // Arms are stored from the center out. Walk back to the old opener, then
    // continue down its opposite arm without changing the exposed end or pips.
    const opener = side === "left" ? { left: board.spinner.left, right: board.spinner.right } : flip(board.spinner);
    return { ...board, spinner: { ...spinner, id: spinner.id ?? `${spinner.left}-${spinner.right}` },
      [side]: arm.slice(index + 1),
      [back]: [...arm.slice(0, index).reverse().map(flip), opener, ...board[back]] };
  }

  function openEnds(board) {
    if (!board.spinner) return null;
    const opener = board.spinner;
    const branchEnd = (side) => {
      const branch = board[side];
      if (branch.length) return branch[branch.length - 1].right;
      return side === "right" ? opener.right : opener.left;
    };
    return {
      left: branchEnd("left"),
      right: branchEnd("right"),
      top: branchEnd("top"),
      bottom: branchEnd("bottom"),
    };
  }

  function scoringFaces(board) {
    const faces = [];
    const opener = board.spinner;
    if (!opener) return faces;
    const add = (side, index, half, value) => faces.push({ side, index, half, value });
    if (opener.left === opener.right) {
      if (!board.left.length || !board.right.length) {
        add("center", -1, 0, opener.left);
        add("center", -1, 1, opener.right);
      }
    } else {
      if (!board.left.length) add("center", -1, 0, opener.left);
      if (!board.right.length) add("center", -1, 1, opener.right);
    }
    for (const side of tableSides) {
      const index = board[side].length - 1;
      if (index < 0) continue;
      const end = board[side][index];
      if (end.left === end.right) add(side, index, 0, end.left);
      add(side, index, 1, end.right);
    }
    return faces;
  }

  function boardScore(board) {
    const endTotal = boardTotal(board);
    return endTotal > 0 && endTotal % 5 === 0 ? endTotal : 0;
  }

  function boardTotal(board) {
    return scoringFaces(board).reduce((sum, face) => sum + face.value, 0);
  }

  function playableSides(board) {
    if (!board.spinner) return [];
    const openerIsDouble = isDouble(board.spinner);
    const sides = ["left", "right"];
    if (openerIsDouble && board.left.length > 0 && board.right.length > 0) {
      sides.push("top", "bottom");
    }
    return sides;
  }

  function canPlay(tile, side, board, openerId) {
    if (!board.spinner) return openerId ? tile.id === openerId : true;
    const ends = openEnds(board);
    const sideMatch = (targetSide) => tile.left === ends[targetSide] || tile.right === ends[targetSide];
    const sides = playableSides(board);
    if (side === "either") return sides.some(sideMatch);
    return sides.includes(side) && sideMatch(side);
  }

  function boardAfterPlay(tile, side, board) {
    if (!board.spinner) return { ...board, spinner: { ...tile } };
    const { left, right } = tile;
    const oriented = left === openEnds(board)[side] ? { left, right } : { left: right, right: left };
    const next = { ...board, [side]: [...board[side], oriented] };
    return isDouble(tile) && !isDouble(board.spinner) ? centerOnDouble(next, side, board[side].length) : next;
  }

  function roundToNearestFive(value) {
    return Math.round(value / 5) * 5;
  }
  function lastMove(name, tile, side, before, points) {
    return {name, left:tile.left, right:tile.right, side:before.spinner ? side : "open", points};
  }
  function validLastMove(move, board) {
    if (!move || typeof move.name !== "string" || ![...tableSides, "open"].includes(move.side)
      || !Number.isInteger(move.points) || move.points < 0 || move.points % 5) return null;
    const matches = t => t && (t.left === move.left && t.right === move.right || t.left === move.right && t.right === move.left);
    return [board.spinner, ...tableSides.flatMap(side => board[side])].some(matches) ? move : null;
  }

  const turnLimitMs = 72 * 60 * 60 * 1000;
  function nextDeadline(game, now, human = true) {
    return game?.started && !game.roundPending && human ? now + turnLimitMs : null;
  }
  function overdue(deadline, now) {
    return Number.isSafeInteger(deadline) && deadline > 0 && now > deadline;
  }
  function forfeitOverdueTurn(game, deadline, now) {
    if (!game?.started || game.roundPending || !overdue(deadline, now)) return false;
    const loser = game.current, winners = game.players.map((_, i) => i).filter(i => i !== loser);
    game.turnForfeit = {loser, winners, at:deadline};
    Object.assign(game,{started:false, roundResult:null, roundPending:false, rematchAvailable:true});
    recordTurn(game,"timeout",loser);
    return true;
  }

  // Record accepted actions, never the drawn tile or anyone's unplayed hand.
  function recordTurn(game, type, seat = game.current) {
    const entry = {round:game.round, seat, type};
    if (type === "play") {
      const {left, right, side, points} = game.lastPlay;
      Object.assign(entry, {left, right, side, points});
      if (points) entry.ends = scoringFaces(game.board).map(face => face.value);
    } else if (type === "end") {
      entry.ending = game.roundResult.ending;
      entry.points = game.roundResult.bonus;
    }
    (game.turnHistory ??= []).push(entry);
  }

  function readTurnHistory(raw, round, seats) {
    if (!Array.isArray(raw)) return [];
    const pip = n => Number.isInteger(n) && n >= 0 && n <= 6;
    const history = [];
    for (const e of raw) {
      if (!e || !Number.isSafeInteger(e.round) || e.round < 1 || e.round > round ||
          !Number.isInteger(e.seat) || e.seat < 0 || e.seat >= seats) continue;
      const {type} = e, entry = {round:e.round, seat:e.seat, type};
      if (type === "play" || type === "end") {
        if (!Number.isSafeInteger(e.points) || e.points < 0 || e.points % 5) continue;
        entry.points = e.points;
        if (type === "end") {
          if (!["out", "blocked", "target"].includes(e.ending)) continue;
          entry.ending = e.ending;
        } else {
          if (!pip(e.left) || !pip(e.right) || !(e.side === "open" || tableSides.includes(e.side))) continue;
          Object.assign(entry, {left:e.left, right:e.right, side:e.side});
          if (e.points && Array.isArray(e.ends) && e.ends.length <= 8 && e.ends.every(pip) &&
              e.ends.reduce((sum, n) => sum + n, 0) === e.points) entry.ends = e.ends.slice();
        }
      } else if (type !== "pass" && type !== "draw" && type !== "timeout") continue;
      history.push(entry);
    }
    return history;
  }
  return { makeEmptyBoard, makeDeck, shuffle, chooseStarter, dealRound, sortTiles, tileValue, isDouble, centerOnDouble, openEnds, scoringFaces, boardScore, boardTotal, playableSides, canPlay, boardAfterPlay, roundToNearestFive, lastMove, validLastMove, recordTurn, readTurnHistory, turnLimitMs, nextDeadline, overdue, forfeitOverdueTurn };
})();
if (typeof module !== "undefined" && module.exports) module.exports = TableRules;
