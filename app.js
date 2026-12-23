const colors = ["#1f6b4d", "#315f9f", "#a5463c", "#8a5d18"];
const club = typeof GamesClub === "undefined" ? null : GamesClub;
const accountStorageKey = "kevins-games-players";
const rememberDuration = 30 * 24 * 60 * 60 * 1000;
const savedGameStorageKey = "kevins-games-dominoes-current";
const friendSavePrefix = "kevins-games-dominoes-table:";
const historySavePrefix = "kevins-games-dominoes-history:";
const pipMap = {
  0: [],
  1: ["c5"],
  2: ["c1", "c9"],
  3: ["c1", "c5", "c9"],
  4: ["c1", "c3", "c7", "c9"],
  5: ["c1", "c3", "c5", "c7", "c9"],
  6: ["c1", "c3", "c4", "c6", "c7", "c9"],
};

const state = {
  players: [],
  boneyard: [],
  board: makeEmptyBoard(),
  current: 0,
  selectedId: null,
  openerId: null,
  round: 1,
  target: 100,
  started: false,
  computerGame: false,
  roundPending: false,
  roundResult: null,
  turnDeadline: null,
  turnForfeit: null,
  quitBy: null,
  tableId: null,
  lastPlay: null,
  turnHistory: [],
  blockedPasses: 0,
  needsHandoff: false,
  privacyMode: true,
  challenge: null,
  rematchAvailable: false,
  lastRoster: [],
  lastSettings: null,
  sessionPlayer: null,
  gameChosen: false,
  online: {
    roomCode: "",
    lastVersion: 0,
    syncing: false,
    applyingRemote: false,
    joining: false,
    pollTimer: null,
  },
};

let computerTimer = null;
let dealTimer = null;
let deadlineTimer = null;
let restartTimedRoom = false;
let reviewedResultId = null;
let displayedResultId = null;
let showScoringEnds = false;
let boardLayoutCache = null;
let renderedRack = null;
let tileArrival = null;
let tileDrag = null;
let heldDrop = null;
let ignoreDragClick = false;
let activeFriendKey = savedGameStorageKey;
let hubTimer = null;
let hubVisit = 0;
let deviceLoginId = null;
let historyRequest = 0;
let reviewingArchive = null;
let currentDeviceResultId = null;
let lastOfferedResult = null;
let finishingResult = false;
const seenDeviceResults = new Set();
const shelfGameNames = {dominoes:"Dominos",checkers:"Checkers",chess:"Chess",connectfour:"Connect Four",fleethunt:"Fleet Hunt",ginrummy:"Gin Rummy",backgammon:"Backgammon",rummy500:"Rummy 500",midnight:"1-4-24",spades:"Spades",farkle:"Farkle",wordweave:"Babble",highfive:"Yaht Dice",wildladder:"7 Jacks",colorswitch:"Color Switch"};
let shelfOnlineTables = {}, shelfUnavailable = false, shelfListKey = null;
let nextTurnOffer = null;

const els = {
  authScreen: document.querySelector("#authScreen"),
  authMode: document.querySelector("#authMode"),
  authName: document.querySelector("#authName"),
  authPassword: document.querySelector("#authPassword"),
  authEmailRow: document.querySelector("#authEmailRow"),
  authEmail: document.querySelector("#authEmail"),
  authRemember: document.querySelector("#authRemember"),
  authMessage: document.querySelector("#authMessage"),
  authSubmitBtn: document.querySelector("#authSubmitBtn"),
  gameLobby: document.querySelector("#gameLobby"),
  lobbyPlayer: document.querySelector("#lobbyPlayer"),
  lobbyNotice: document.querySelector("#lobbyNotice"),
  myTurnShelf: document.querySelector("#myTurnShelf"),
  myTurnCount: document.querySelector("#myTurnCount"),
  myTurnStatus: document.querySelector("#myTurnStatus"),
  myTurnList: document.querySelector("#myTurnList"),
  nextTurnDialog: document.querySelector("#nextTurnDialog"),
  nextTurnPrompt: document.querySelector("#nextTurnPrompt"),
  nextTurnMatch: document.querySelector("#nextTurnMatch"),
  nextTurnError: document.querySelector("#nextTurnError"),
  stayAtTable: document.querySelector("#stayAtTable"),
  switchTable: document.querySelector("#switchTable"),
  dominoNextTurnSlot: document.querySelector("#dominoNextTurnSlot"),
  chooseDominoesBtn: document.querySelector("#chooseDominoesBtn"),
  showAppQrBtn: document.querySelector("#showAppQrBtn"),
  hubInviteQrBtn: document.querySelector("#hubInviteQrBtn"),
  gameHub: document.querySelector("#gameHub"),
  selectedGameName: document.querySelector("#selectedGameName"),
  openGamesList: document.querySelector("#openGamesList"),
  pendingResultBtn: document.querySelector("#pendingResultBtn"),
  gameHistoryBtn: document.querySelector("#gameHistoryBtn"),
  gameHistoryDialog: document.querySelector("#gameHistoryDialog"),
  gameHistoryStatus: document.querySelector("#gameHistoryStatus"),
  gameHistoryList: document.querySelector("#gameHistoryList"),
  finalScores: document.querySelector("#finalScores"),
  finalScoreList: document.querySelector("#finalScoreList"),
  finalMove: document.querySelector("#finalMove"),
  finalReviewError: document.querySelector("#finalReviewError"),
  retryHistoryBtn: document.querySelector("#retryHistoryBtn"),
  hubStatus: document.querySelector("#hubStatus"),
  continueGameBtn: document.querySelector("#continueGameBtn"),
  startNewGameBtn: document.querySelector("#startNewGameBtn"),
  computerGameBtn: document.querySelector("#computerGameBtn"),
  cancelSetupBtn: document.querySelector("#cancelSetupBtn"),
  leaveComputerBtn: document.querySelector("#leaveComputerBtn"),
  tableDetailsBtn: document.querySelector("#tableDetailsBtn"),
  tableDialog: document.querySelector("#tableDialog"),
  tableRound: document.querySelector("#tableRound"),
  tableRoster: document.querySelector("#tableRoster"),
  tableStock: document.querySelector("#tableStock"),
  tableEnds: document.querySelector("#tableEnds"),
  tableDeadlineRow: document.querySelector("#tableDeadlineRow"),
  tableDeadline: document.querySelector("#tableDeadline"),
  tableRoomSlot: document.querySelector("#tableRoomSlot"),
  tableHistorySlot: document.querySelector("#tableHistorySlot"),
  resultHistorySlot: document.querySelector("#resultHistorySlot"),
  turnHistory: document.querySelector("#turnHistory"),
  historyRound: document.querySelector("#historyRound"),
  historyList: document.querySelector("#historyList"),
  historyNote: document.querySelector("#historyNote"),
  roomPanel: document.querySelector("#roomPanel"),
  scoresPanel: document.querySelector("#scoresPanel"),
  tableLeaveBtn: document.querySelector("#tableLeaveBtn"),
  dominoQuitBtn: document.querySelector("#dominoQuitBtn"),
  tableQuitBtn: document.querySelector("#tableQuitBtn"),
  resultQuitBtn: document.querySelector("#resultQuitBtn"),
  handoffQuitBtn: document.querySelector("#handoffQuitBtn"),
  quitDialog: document.querySelector("#quitDialog"),
  quitDescription: document.querySelector("#quitDescription"),
  quitError: document.querySelector("#quitError"),
  keepPlayingBtn: document.querySelector("#keepPlayingBtn"),
  confirmQuitBtn: document.querySelector("#confirmQuitBtn"),
  backToShelfBtn: document.querySelector("#backToShelfBtn"),
  signOutBtn: document.querySelector("#signOutBtn"),
  appShell: document.querySelector("#appShell"),
  playerCount: document.querySelector("#playerCount"),
  targetScore: document.querySelector("#targetScore"),
  privacyMode: document.querySelector("#privacyMode"),
  newGameBtn: document.querySelector("#newGameBtn"),
  signedInSeat: document.querySelector("#signedInSeat"),
  onlineStatus: document.querySelector("#onlineStatus"),
  onlineRoomCode: document.querySelector("#onlineRoomCode"),
  createOnlineRoomBtn: document.querySelector("#createOnlineRoomBtn"),
  joinOnlineRoomBtn: document.querySelector("#joinOnlineRoomBtn"),
  copyOnlineLinkBtn: document.querySelector("#copyOnlineLinkBtn"),
  showInviteQrBtn: document.querySelector("#showInviteQrBtn"),
  playerCredentials: document.querySelector("#playerCredentials"),
  playersList: document.querySelector("#playersList"),
  roomCode: document.querySelector("#roomCode"),
  roundLabel: document.querySelector("#roundLabel"),
  statusTitle: document.querySelector("#statusTitle"),
  boneyardCount: document.querySelector("#boneyardCount"),
  openEnds: document.querySelector("#openEnds"),
  boardScoreTotal: document.querySelector("#boardScoreTotal"),
  boardScoreHint: document.querySelector("#boardScoreHint"),
  scoreToggle: document.querySelector("#scoreToggle"),
  scoreEquation: document.querySelector("#scoreEquation"),
  board: document.querySelector("#board"),
  boardArt: document.querySelector("#boardArt"),
  boardActions: document.querySelector("#boardActions"),
  boardWrap: document.querySelector(".board-wrap"),
  lastPlayLine: document.querySelector("#lastPlayLine"),
  spinnerChoice: document.querySelector("#spinnerChoice"),
  spinnerQuestion: document.querySelector("#spinnerQuestion"),
  spinnerOptions: document.querySelector("#spinnerOptions"),
  boardTargets: document.querySelector("#boardTargets"),
  emptyBoard: document.querySelector("#emptyBoard"),
  openingHint: document.querySelector("#openingHint"),
  hand: document.querySelector("#hand"),
  currentPlayer: document.querySelector("#currentPlayer"),
  turnKicker: document.querySelector("#turnKicker"),
  drawBtn: document.querySelector("#drawBtn"),
  drawStock: document.querySelector("#drawStock"),
  passBtn: document.querySelector("#passBtn"),
  nextRoundBtn: document.querySelector("#nextRoundBtn"),
  leftEndBtn: document.querySelector("#leftEndBtn"),
  rightEndBtn: document.querySelector("#rightEndBtn"),
  topEndBtn: document.querySelector("#topEndBtn"),
  bottomEndBtn: document.querySelector("#bottomEndBtn"),
  handoffOverlay: document.querySelector("#handoffOverlay"),
  handoffName: document.querySelector("#handoffName"),
  handoffPassword: document.querySelector("#handoffPassword"),
  handoffError: document.querySelector("#handoffError"),
  revealBtn: document.querySelector("#revealBtn"),
  challengeOverlay: document.querySelector("#challengeOverlay"),
  challengeTitle: document.querySelector("#challengeTitle"),
  challengePlayers: document.querySelector("#challengePlayers"),
  declineChallengeBtn: document.querySelector("#declineChallengeBtn"),
  acceptChallengeBtn: document.querySelector("#acceptChallengeBtn"),
  rematchOverlay: document.querySelector("#rematchOverlay"),
  rematchTitle: document.querySelector("#rematchTitle"),
  resultRound: document.querySelector("#resultRound"),
  timeoutReason: document.querySelector("#timeoutReason"),
  resultDetails: document.querySelector("#resultDetails"),
  resultPlayRow: document.querySelector("#resultPlayRow"),
  resultPlay: document.querySelector("#resultPlay"),
  resultBonusRow: document.querySelector("#resultBonusRow"),
  resultBonusLabel: document.querySelector("#resultBonusLabel"),
  resultBonus: document.querySelector("#resultBonus"),
  resultAdded: document.querySelector("#resultAdded"),
  resultScore: document.querySelector("#resultScore"),
  resultHands: document.querySelector("#resultHands"),
  newSetupBtn: document.querySelector("#newSetupBtn"),
  resultShelfBtn: document.querySelector("#resultShelfBtn"),
  rematchBtn: document.querySelector("#rematchBtn"),
  qrOverlay: document.querySelector("#qrOverlay"),
  qrKicker: document.querySelector("#qrKicker"),
  qrTitle: document.querySelector("#qrTitle"),
  qrCode: document.querySelector("#qrCode"),
  qrLink: document.querySelector("#qrLink"),
  qrStatus: document.querySelector("#qrStatus"),
  shareLinkBtn: document.querySelector("#shareLinkBtn"),
  closeQrBtn: document.querySelector("#closeQrBtn"),
};

function makeEmptyBoard() {
  return TableRules.makeEmptyBoard();
}

function makeDeck() {
  return TableRules.makeDeck();
}

function shuffle(items) {
  return TableRules.shuffle(items);
}

function readAccounts(onReadError = {}) {
  try {
    const accounts = JSON.parse(localStorage.getItem(accountStorageKey));
    return accounts && typeof accounts === "object" && !Array.isArray(accounts) ? accounts : {};
  } catch (error) {
    return onReadError;
  }
}

function writeAccounts(accounts) {
  try {
    localStorage.setItem(accountStorageKey, JSON.stringify(accounts));
    return true;
  } catch (error) {
    // Local accounts are a convenience for this device; the game can still run without storage.
    return false;
  }
}

function normalizeName(name) {
  return name.trim().replace(/\s+/g, " ");
}

function accountKey(name) {
  return name.toLowerCase();
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function newDeviceLogin() {
  try {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const id = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
    return { id, expiresAt: Date.now() + rememberDuration };
  } catch {
    return null;
  }
}

function clearDeviceLogins(accounts, onlyId = null) {
  let changed = false;
  for (const account of Object.values(accounts)) {
    if (account?.deviceLogin && (onlyId === null || account.deviceLogin.id === onlyId)) {
      delete account.deviceLogin;
      changed = true;
    }
  }
  return changed;
}

function rememberedAccount() {
  const now = Date.now();
  const matches = Object.entries(readAccounts()).filter(([key, account]) => {
    const login = account?.deviceLogin;
    return typeof account?.name === "string" && key !== "" && accountKey(normalizeName(account.name)) === key
      && (account.verifier?.hash || (typeof account.password === "string" && account.password.length > 0))
      && typeof login?.id === "string" && /^[0-9a-f]{32}$/.test(login.id)
      && Number.isSafeInteger(login.expiresAt) && login.expiresAt > now && login.expiresAt <= now + rememberDuration;
  });
  return matches.length === 1 ? matches[0][1] : null;
}

function enterGameShelf(account, loginId = null) {
  deviceLoginId = loginId;
  state.sessionPlayer = { name: account.name, email: account.email || "" };
  els.authPassword.value = "";
  els.authMessage.textContent = "";
  showLobby();
}

async function deviceVerifier(password, salt) {
  if (!globalThis.crypto?.subtle) throw Error("Open the game over HTTPS or on localhost to use a device password.");
  const hex = bytes => Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  salt ||= hex(crypto.getRandomValues(new Uint8Array(16)));
  const key = await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt:new Uint8Array(salt.match(/../g).map(s=>parseInt(s,16))),iterations:600000,hash:"SHA-256"},key,256);
  return {salt,hash:hex(new Uint8Array(bits))};
}

async function deviceMatches(account,password) {
  if (!account?.verifier) return !!account && typeof account.password==="string" && account.password===password;
  return (await deviceVerifier(password,account.verifier.salt)).hash===account.verifier.hash;
}

async function authenticateAppPlayer() {
  if (club?.enabled) return club.signin();
  if (els.authSubmitBtn.disabled) return;
  els.authSubmitBtn.disabled=true;
  try {
  const accounts = readAccounts();
  const mode = els.authMode.value;
  const name = normalizeName(els.authName.value);
  const password = els.authPassword.value;
  const email = normalizeEmail(els.authEmail.value);
  const key = accountKey(name);
  els.authName.value = name;
  els.authEmail.value = email;

  if (!name || !password) {
    els.authMessage.textContent = "Enter a login name and password.";
    return;
  }
  if (mode === "signup") {
    if (accounts[key]) {
      els.authMessage.textContent = `${name} already has an account. Sign in instead.`;
      return;
    }
    if (email && !email.includes("@")) {
      els.authMessage.textContent = "Recovery email needs an @ sign.";
      return;
    }
    accounts[key] = { name, verifier:await deviceVerifier(password), email };
  } else {
    if (!accounts[key]) {
      els.authMessage.textContent = `${name} does not have an account yet. Sign up first.`;
      return;
    }
    if (!await deviceMatches(accounts[key], password)) {
      els.authMessage.textContent = "Password does not match.";
      els.authPassword.select();
      return;
    }
  }

  // Only a successful sign-in can replace the device's remembered account.
  const legacy = typeof accounts[key].password==="string";
  if (legacy) {
    accounts[key].verifier=await deviceVerifier(password);
    delete accounts[key].password;
  }
  const cleared = clearDeviceLogins(accounts);
  const login = els.authRemember.checked ? newDeviceLogin() : null;
  if (login) accounts[key].deviceLogin = login;
  const mustWrite = mode === "signup" || legacy || cleared || login !== null;
  const saved = !mustWrite || writeAccounts(accounts);
  if (!saved && mode==="signup") { els.authMessage.textContent="This browser could not save your device account."; return; }
  enterGameShelf(accounts[key], saved ? login?.id : null);
  if (cleared && !saved) {
    els.lobbyNotice.textContent = "Signed in for now. This browser couldn't change the previous saved sign-in.";
  } else if (els.authRemember.checked && !deviceLoginId) {
    els.lobbyNotice.textContent = "Signed in for now. This browser couldn't remember you.";
  }
  } catch(error) { els.authMessage.textContent=error.message || "Couldn't open this device account."; }
  finally { els.authSubmitBtn.disabled=false; }
}

function syncAuthMode() {
  const isSignup = els.authMode.value === "signup";
  els.authEmailRow.classList.toggle("hidden", !isSignup);
  els.authPassword.autocomplete = isSignup ? "new-password" : "current-password";
  els.authSubmitBtn.textContent = isSignup ? "Create account" : "Sign in";
  club?.paintAuth();
}

function showAuth() {
  globalThis.CheckersUI?.hide();
  globalThis.SolitaireUI?.hide();
  stopHubUpdates();
  resetShelfTurns();
  els.myTurnShelf.open = false;
  historyRequest++;
  if (els.gameHistoryDialog.open) els.gameHistoryDialog.close();
  els.gameHistoryList.replaceChildren();
  if (state.sessionPlayer) clearTable();
  els.hand.innerHTML="";
  els.playersList.innerHTML="";
  els.tableRoster.innerHTML="";
  els.lastPlayLine.textContent="";
  renderedRack=null;
  deviceLoginId = null;
  state.sessionPlayer = null;
  state.gameChosen = false;
  els.authMode.value = "signin";
  els.authName.value = "";
  els.authPassword.value = "";
  els.authEmail.value = "";
  els.authRemember.checked = false;
  els.authMessage.textContent = "";
  els.lobbyNotice.textContent = "";
  if (els.qrOverlay.open) els.qrOverlay.close();
  els.authScreen.classList.remove("hidden");
  els.gameLobby.classList.add("hidden");
  els.gameHub.classList.add("hidden");
  els.appShell.classList.add("hidden");
  syncAuthMode();
}

function signOut() {
  if (club?.user) return club.signout();
  const accounts = deviceLoginId ? readAccounts(null) : null;
  const failed = deviceLoginId && (!accounts || (clearDeviceLogins(accounts, deviceLoginId) && !writeAccounts(accounts)));
  showAuth();
  if (failed) els.authMessage.textContent = "Signed out of this tab. This browser couldn't clear the saved sign-in.";
}

function checkDeviceLogin() {
  if (deviceLoginId && rememberedAccount()?.deviceLogin.id !== deviceLoginId) showAuth();
}

function openPlatform() {
  if (club?.init()) return;
  const account = rememberedAccount();
  if (account) enterGameShelf(account, account.deviceLogin.id);
  else showAuth();
}

function showLobby() {
  globalThis.CheckersUI?.hide();
  globalThis.SolitaireUI?.hide();
  stopHubUpdates();
  resetShelfTurns();
  state.gameChosen = false;
  els.authScreen.classList.add("hidden");
  els.gameLobby.classList.remove("hidden");
  els.gameHub.classList.add("hidden");
  els.appShell.classList.add("hidden");
  els.lobbyPlayer.textContent = state.sessionPlayer ? `Signed in as ${state.sessionPlayer.name}` : "Signed in";
  els.lobbyNotice.textContent = "";
  if (state.sessionPlayer) globalThis.SolitaireUI?.shelf(solitaireOptions());
  renderLobby();
  window.scrollTo(0,0);
  if (club?.user) club.refresh();
  else watchSavedRooms(renderMyTurns,els.lobbyNotice);
}

function chooseDominoes() {
  globalThis.CheckersUI?.hide();
  globalThis.SolitaireUI?.hide();
  state.gameChosen = true;
  els.gameLobby.classList.add("hidden");
  els.gameHub.classList.remove("hidden");
  els.appShell.classList.add("hidden");
  openGameList();
}

function renderLobby() {
  renderGameHub();
  renderMyTurns();
}

function shelfVisible() {
  return !!state.sessionPlayer && !els.gameLobby.classList.contains("hidden");
}

function resetShelfTurns() {
  shelfOnlineTables={};shelfUnavailable=false;shelfListKey=null;
  els.myTurnList.replaceChildren();els.myTurnCount.textContent="";els.myTurnStatus.textContent="";
}

function updateOnlineShelf(lists,unavailable=false) {
  if (!club?.user || !shelfVisible()) return;
  Object.assign(shelfOnlineTables,lists);
  shelfUnavailable=unavailable;
  renderMyTurns();
}

function boardOptions(kind) {
  return {kind,name:state.sessionPlayer.name,request:club?.user?club[kind]:null,back:showLobby,invite:showAppQRCode,
    onPlayed:offerNextTurn,onLeave:dismissNextTurn,onResult:placeNextTurnOffer};
}

function solitaireOptions() {
  return {name:state.sessionPlayer.name, scope:club?.user?"online":"device", back:showLobby};
}

function chooseSolitaire() {
  if (!state.sessionPlayer || !globalThis.SolitaireUI || !globalThis.SolitaireRules) return;
  stopHubUpdates();
  globalThis.CheckersUI?.hide();
  els.gameLobby.classList.add("hidden");
  els.gameHub.classList.add("hidden");
  els.appShell.classList.add("hidden");
  SolitaireUI.open(solitaireOptions());
  window.scrollTo(0,0);
}

function chooseBoardGame(kind,selection=null) {
  if (!state.sessionPlayer || !globalThis.CheckersUI) return;
  if((kind==="backgammon"&&(!globalThis.BackgammonRules||!globalThis.BackgammonBoard)) ||
    (kind==="rummy500"&&(!globalThis.Rummy500Rules||!globalThis.Rummy500Board)) ||
    (kind==="wildladder"&&(!globalThis.WildLadderRules||!globalThis.WildLadderBoard||!globalThis.PlayingCards)) ||
    (kind==="spades"&&(!globalThis.SpadesRules||!globalThis.SpadesBoard)) ||
    (kind==="farkle"&&(!globalThis.FarkleRules||!globalThis.FarkleBoard||!globalThis.MidnightBoard?.face)) ||
    (kind==="highfive"&&(!globalThis.HighFiveRules||!globalThis.HighFiveBoard||!globalThis.MidnightBoard?.face)) ||
    (kind==="wordweave"&&(!globalThis.WordWeaveRules||!globalThis.WordWeaveBoard)) ||
    (kind==="fleethunt"&&(!globalThis.FleetHuntRules||!globalThis.FleetHuntBoard)) ||
    (kind==="colorswitch"&&(!globalThis.ColorSwitchRules||!globalThis.ColorSwitchBoard)) ||
    (kind==="midnight"&&(!globalThis.MidnightRules||!globalThis.MidnightBoard))){
    showLobby();
    els.lobbyNotice.textContent=shelfGameNames[kind]+" hasn't finished downloading. Refresh while online to try again.";
    return;
  }
  globalThis.SolitaireUI?.hide();
  stopHubUpdates();
  els.gameLobby.classList.add("hidden");
  els.gameHub.classList.add("hidden");
  els.appShell.classList.add("hidden");
  return CheckersUI.open(boardOptions(kind),selection);
}

function isShelfTurn(t,now=Date.now()) {
  return t.status==="playing" && !t.roundPending && Number.isInteger(t.seat) && t.current===t.seat
    && t.players?.[t.seat]?.name && !TableRules.overdue(t.turnDeadline,now);
}

function shelfTurnRows(onlineTables=shelfOnlineTables) {
  const games=new Map(),viewer=accountKey(state.sessionPlayer.name),now=Date.now();
  function add(kind,mode,id,t,matchId=id) {
    if(!t.players?.[t.seat]?.name || accountKey(t.players[t.seat].name)!==viewer)return;
    const key=JSON.stringify([kind,mode,matchId]);
    if(!games.has(key) || (t.updated||0)>(games.get(key).t.updated||0))games.set(key,{key,kind,mode,id,t});
  }
  if(club?.user) {
    for(const [kind,tables] of Object.entries(onlineTables))for(const t of tables)add(kind,"online",t.id,t);
  } else {
    for(const {key,saved,seat} of openGamesForPlayer()) {
      add("dominoes","device",key,{status:saved.quitBy||saved.turnForfeit?"finished":"playing",seat,current:saved.current,
        players:saved.players,round:saved.round,roundPending:saved.roundPending,turnDeadline:saved.turnDeadline,
        updated:saved.savedAt},saved.tableId||saved.onlineRoomCode||key);
    }
  }
  for(const kind of Object.keys(shelfGameNames).filter(k=>k!=="dominoes")) {
    for(const {table,mode} of globalThis.CheckersUI?.savedShelfTables(boardOptions(kind))||[])add(kind,mode,table.id,table);
  }
  return [...games.values()].filter(({t})=>isShelfTurn(t,now)).map(({key,kind,mode,id,t})=>({
    key,kind,mode,id,opponents:mode==="solo"?"Solo game":t.players.filter((_,i)=>kind==="spades"?i%2!==t.seat%2:i!==t.seat).map(p=>p.name).join(", "),
    round:t.round||1,due:t.turnDeadline||null,updated:t.updated||0
  })).sort((a,b)=>(a.due??Infinity)-(b.due??Infinity)||b.updated-a.updated||a.key.localeCompare(b.key));
}

function renderMyTurns() {
  if(!shelfVisible())return;
  const rows=shelfTurnRows(),loading=club?.user && !shelfOnlineTables.dominoes && !shelfUnavailable;
  setDeadlineWake(rows.find(r=>r.due)?.due,renderMyTurns);
  const count=!rows.length && loading?"Checking...":!rows.length && shelfUnavailable?"Unavailable":
    rows.length+(rows.length===1?" game":" games");
  const status=shelfUnavailable?"Some online turns could not be checked.":loading?"Checking online games...":
    rows.length?"":"No games are waiting for your turn.";
  if(els.myTurnCount.textContent!==count)els.myTurnCount.textContent=count;
  if(els.myTurnStatus.textContent!==status)els.myTurnStatus.textContent=status;
  const stamp=JSON.stringify(rows);
  if(stamp===shelfListKey)return;
  shelfListKey=stamp;
  const focus=document.activeElement?.dataset?.turnKey;
  const buttons=rows.map(({key,kind,mode,id,opponents,round,due})=>{
    const row=document.createElement("button"),name=document.createElement("strong"),
      tag=document.createElement("small"),detail=document.createElement("span");
    row.type="button";row.className="open-game my-turn";row.dataset.turnKey=key;
    name.textContent=opponents;tag.className="turn-label";tag.textContent=shelfGameNames[kind];
    detail.textContent=(kind==="dominoes"?"Round "+round:mode==="online"?"Online match":mode==="cpu"?"Computer match":"On this device")
      +(due?" · Due "+formatDeadline(due):"");
    row.append(name,tag,detail);
    row.addEventListener("click",()=>shelfVisible()&&openWaitingGame({kind,mode,id}));
    return row;
  });
  els.myTurnList.replaceChildren(...buttons);
  if(focus && els.myTurnShelf.open)(buttons.find(b=>b.dataset.turnKey===focus)||els.myTurnShelf.querySelector("summary"))?.focus({preventScroll:true});
}

function openWaitingGame({kind,mode,id}) {
  if(kind!=="dominoes")return chooseBoardGame(kind,{id,mode});
  return mode==="online"?club.openTable(id):continueSavedGame(id,true);
}

function dismissNextTurn() {
  if(!nextTurnOffer)return;
  nextTurnOffer=null;
  if(els.nextTurnDialog.open)els.nextTurnDialog.close();
  if(els.nextTurnPrompt.parentElement!==els.nextTurnDialog)els.nextTurnDialog.append(els.nextTurnPrompt);
}

function stillAtTurn(offer) {
  return nextTurnOffer===offer && state.sessionPlayer===offer.player && offer.source.active();
}

async function otherWaitingTurns(offer) {
  let lists={},unavailable=new Set();
  const src=offer.source;
  if(club?.user)lists=(await club.openLists()).lists;
  else {
    const rooms=openGamesForPlayer().filter(g=>g.saved.onlineRoomCode && !(src.kind==="dominoes"&&g.key===src.id));
    if(rooms.length)unavailable=onlineReady()?(await syncSavedRooms(rooms,hubVisit)).unavailable:new Set(rooms.map(g=>g.key));
  }
  if(!stillAtTurn(offer))return [];
  if(offer.next && (offer.next.mode==="online" && !lists[offer.next.kind] ||
    offer.next.kind==="dominoes" && offer.next.mode==="device" && unavailable.has(offer.next.id))) {
    throw Error("Couldn't check that game. Try again or stay here.");
  }
  return shelfTurnRows(lists).filter(r=>!(r.kind===src.kind && r.mode===src.mode && (r.id===src.id||r.key===src.key))
    && !(r.kind==="dominoes" && r.mode==="device" && unavailable.has(r.id)));
}

function placeNextTurnOffer() {
  const offer=nextTurnOffer;
  if(!offer?.next || !stillAtTurn(offer))return;
  const slot=offer.source.resultSlot(),dialog=els.nextTurnDialog;
  // Keep final scores and round recaps in front, with the same two choices inside the result.
  if(slot && dialog.open)dialog.close();
  const parent=slot||dialog;
  if(els.nextTurnPrompt.parentElement!==parent)parent.append(els.nextTurnPrompt);
  if(!slot && !dialog.open){
    if(document.querySelector("dialog[open]")?.open){dismissNextTurn();return;}
    dialog.showModal();
  }
}

function presentNextTurn(offer,row) {
  offer.next=row;
  els.nextTurnMatch.textContent="Your turn in "+shelfGameNames[row.kind]+(row.mode==="solo"?" (solo)":" against "+row.opponents)+".";
  els.nextTurnError.hidden=true;els.switchTable.disabled=false;
  placeNextTurnOffer();
}

async function offerNextTurn(source,delay=0,confirmed=null) {
  dismissNextTurn();
  if(!source || !state.sessionPlayer || document.hidden || !source.active())return;
  const offer=nextTurnOffer={source,player:state.sessionPlayer},showAfter=Date.now()+delay;
  try {
    if(confirmed!=null && !await confirmed){if(stillAtTurn(offer))dismissNextTurn();return;}
    if(!stillAtTurn(offer))return;
    const [next]=await otherWaitingTurns(offer);
    if(!stillAtTurn(offer))return;
    if(!next){dismissNextTurn();return;}
    const left=showAfter-Date.now();
    if(left>0 && typeof globalThis.setTimeout==="function")await new Promise(resolve=>setTimeout(resolve,left));
    if(!stillAtTurn(offer))return;
    if(document.hidden || TableRules.overdue(next.due,Date.now())){dismissNextTurn();return;}
    presentNextTurn(offer,next);
  }catch{if(stillAtTurn(offer))dismissNextTurn();} // Looking up another turn must not interrupt the saved move.
}

async function switchToNextTurn() {
  const offer=nextTurnOffer;
  if(!offer?.next || offer.busy || !stillAtTurn(offer))return;
  offer.busy=true;els.switchTable.disabled=true;
  try{
    const rows=await otherWaitingTurns(offer);
    if(!stillAtTurn(offer))return;
    const chosen=rows.find(r=>r.key===offer.next.key);
    if(!chosen){
      if(rows.length)presentNextTurn(offer,rows[0]);else dismissNextTurn();
      return;
    }
    if(!await offer.source.acknowledge() || !stillAtTurn(offer))return;
    dismissNextTurn();
    if(offer.source.kind==="dominoes")clearTable();
    showLobby();
    await openWaitingGame(chosen);
  }catch(error){
    if(stillAtTurn(offer)){els.nextTurnError.textContent=error.message;els.nextTurnError.hidden=false;}
  }finally{
    if(stillAtTurn(offer)){offer.busy=false;els.switchTable.disabled=false;}
  }
}

function showNewGameSetup(computerGame = false) {
  stopHubUpdates();
  setComputerMode(computerGame);
  state.gameChosen = true;
  els.gameLobby.classList.add("hidden");
  els.gameHub.classList.add("hidden");
  els.appShell.classList.remove("hidden");
  renderSignedInSeat();
  els.playerCredentials.innerHTML = "";
  club?.setup();
  configureOnlineControls();
  render(`Set the table size and start a new ${shelfGameNames.dominoes} game.`);
}

function openComputerMatch() {
  if (club?.user) return club.computer();
  const key = computerSaveKey();
  const open=openGamesForPlayer();
  if(deviceGameHistory(true).length){chooseDominoes();return;}
  if (open.some(e=>e.key===key && e.saved.started!==false)) continueSavedGame(key);
  else showNewGameSetup(true);
}

function timeoutLabel(loser, seat, count) {
  return seat===loser ? "Loss on time" : count===2 ? "Win on time" : "Shared win on time";
}

const historyDate = new Intl.DateTimeFormat(undefined, {year:"numeric",month:"short",day:"numeric"});

function canOfferResult(visit) {
  return visit===hubVisit && state.sessionPlayer && state.gameChosen && !document.hidden &&
    !els.gameHub.classList.contains("hidden") && !els.gameHistoryDialog.open && !els.rematchOverlay.open && !els.qrOverlay.open;
}

function offerPendingResults(rows,open) {
  const first=rows[0],visit=hubVisit;
  els.pendingResultBtn.hidden=!first;
  els.pendingResultBtn.onclick=first?()=>canOfferResult(visit)&&open(first,visit):null;
  if(!first || !canOfferResult(visit)) return;
  const offer=visit+":"+first.id;
  if(lastOfferedResult===offer)return;
  lastOfferedResult=offer;
  Promise.resolve().then(()=>{if(lastOfferedResult===offer && canOfferResult(visit))open(first,visit);});
}

function deviceSeenKey(id) {
  return "kevins-games-result-seen:"+JSON.stringify([accountKey(state.sessionPlayer.name),id]);
}

function hasSeenDeviceResult(id) {
  const key=deviceSeenKey(id);
  return seenDeviceResults.has(key) || !!localStorage.getItem(key);
}

function archiveDeviceGame(game, key, quitBy = null, endedAt = Date.now()) {
  if (club?.user || !game?.players?.length || !quitBy && !game.turnForfeit && !game.rematchAvailable) return;
  const id = game.tableId || game.roundResult?.id || key + ":" + (game.turnForfeit?.at || game.roomCode);
  const archiveKey = historySavePrefix + id;
  try {
    if (localStorage.getItem(archiveKey)) return id;
    const players = game.players.map(p => ({name:p.name,score:p.score,color:p.color,hand:[]}));
    const finished = !quitBy, computer = !!game.lastSettings?.computerGame || key === computerSaveKey();
    const result = {
      players, board:game.board, round:game.round, current:game.current, target:game.target,
      turnHistory:game.turnHistory, roundResult:finished?game.roundResult:null, turnForfeit:game.turnForfeit, lastPlay:game.lastPlay,
      started:false, rematchAvailable:finished, quitBy, roomCode:game.roomCode,
      lastRoster:players.map(p=>({name:p.name})),lastSettings:{target:game.target,computerGame:computer,privacyMode:!!game.privacyMode}
    };
    localStorage.setItem(archiveKey,JSON.stringify({id, players:players.map(p=>({name:p.name})),scores:players.map(p=>p.score),
      target:game.target,round:game.round,updated:game.turnForfeit?.at || endedAt,computer,room:!!game.onlineRoomCode,
      winner:finished?game.roundResult?.winner:null,timedOutSeat:game.turnForfeit?.loser,quitBy,status:finished?"finished":"quit",needsReview:true,result}));
    return id;
  } catch { /* A full device can still show the result at the table. */ }
}

function deviceGameHistory(pending=false) {
  if(!state.sessionPlayer)return [];
  const viewer = accountKey(state.sessionPlayer.name), rows = [];
  try {
    for (let i=0; i<localStorage.length; i++) {
      const key=localStorage.key(i);
      if (!key?.startsWith(historySavePrefix)) continue;
      const t=readSavedGame(key);
      const seat=t?.players?.findIndex(p=>accountKey(p.name)===viewer);
      if (!(seat>=0) || t.computer && seat!==0) continue;
      if(Boolean(t.needsReview && !hasSeenDeviceResult(t.id))!==pending)continue;
      rows.push({...t,seat});
    }
  } catch { /* Device storage may be unavailable. */ }
  return rows.sort((a,b)=>(pending?a.updated-b.updated:b.updated-a.updated)||a.id.localeCompare(b.id));
}

function openArchivedResult(t) {
  if(els.gameHistoryDialog.open)els.gameHistoryDialog.close();
  stopHubUpdates();stopTableTimers();setComputerMode(t.computer);
  reviewingArchive=t;currentDeviceResultId=t.id;
  applyRemoteGame(t.result);
}

function archiveRematchBlocked() {
  // An old result must never replace a game in progress or restart a shared room.
  if (!reviewingArchive) return false;
  const current=reviewingArchive.computer && readSavedGame(computerSaveKey());
  return reviewingArchive.room || !!(current && current.started!==false);
}

async function showGameHistory() {
  const request=++historyRequest;
  els.gameHistoryList.replaceChildren();
  els.retryHistoryBtn.hidden=true;
  els.gameHistoryStatus.textContent="Loading game history…";
  if (!els.gameHistoryDialog.open) els.gameHistoryDialog.showModal();
  try {
    const rows=club?.user ? await club.history() : deviceGameHistory();
    if (!els.gameHistoryDialog.open || request!==historyRequest) return;
    els.gameHistoryStatus.textContent=rows.length?"":"No finished games yet.";
    for (const t of rows) {
      const canReview=t.status==="finished";
      const row=document.createElement(canReview?"button":"div"),name=document.createElement("strong"),
        outcome=document.createElement("small"),scores=document.createElement("span"),date=document.createElement("span");
      row.className="open-game";
      name.textContent=t.players.filter((_,i)=>i!==t.seat).map(p=>p.name).join(", ");
      outcome.className="turn-label";
      const quitter=t.quitBy || t.players.find(p=>p.reply==="quit")?.name;
      outcome.textContent=t.status==="quit" ? (quitter===t.players[t.seat].name?"You quit":quitter+" quit")
        : Number.isInteger(t.timedOutSeat)?timeoutLabel(t.timedOutSeat,t.seat,t.players.length)
        : Number.isInteger(t.winner)?(t.winner===t.seat?"You won":t.players[t.winner].name+" won"):"Final score";
      scores.textContent=t.players.map((p,i)=>p.name+": "+t.scores[i]).join(" · ");
      date.textContent=historyDate.format(t.updated)+" · First to "+t.target;
      row.append(name,outcome,scores,date);
      if (canReview) { row.type="button";row.onclick=()=>club?.user?club.openTable(t.id,request):openArchivedResult(t); }
      els.gameHistoryList.append(row);
    }
  } catch (error) {
    if (els.gameHistoryDialog.open && request===historyRequest) {
      els.gameHistoryStatus.textContent=error.message;els.retryHistoryBtn.hidden=false;
    }
  }
}

const deadlineFormat = new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
function formatDeadline(deadline) { return deadlineFormat.format(deadline); }

function deviceTurnIsTimed(game,computer) {
  return (!computer || game.current===0) && !game.players.some(p=>/^Open seat \d+$/.test(p.name));
}

function startTurnClock() {
  if (club?.match) return;
  state.turnDeadline = TableRules.nextDeadline(state,Date.now(),deviceTurnIsTimed(state,state.computerGame));
}

function setDeadlineWake(deadline, wake) {
  if (deadlineTimer!==null) globalThis.clearTimeout(deadlineTimer);
  deadlineTimer=null;
  if (deadline && typeof globalThis.setTimeout==="function") {
    deadlineTimer=globalThis.setTimeout(()=>{deadlineTimer=null;wake();},Math.max(0,deadline-Date.now()+1));
  }
}

function settleDeviceSave(saved,key,now) {
  if (saved.onlineRoomCode || saved.started===false || saved.roundPending || !Number.isInteger(saved.current) || !saved.players[saved.current] ||
      !saved.players.every(p=>Array.isArray(p.hand)) ||
      !deviceTurnIsTimed(saved,key===computerSaveKey() || saved.lastSettings?.computerGame)) return;
  if (saved.turnDeadline!=null && !TableRules.overdue(saved.turnDeadline,now)) return;
  saved.started=true;
  if (saved.turnDeadline==null) saved.turnDeadline=now+TableRules.turnLimitMs;
  else if (TableRules.forfeitOverdueTurn(saved,saved.turnDeadline,now)) saved.turnDeadline=null;
  try { localStorage.setItem(key,JSON.stringify(saved)); } catch { /* The current view still reflects the clock. */ }
}

function checkDeviceTimeout() {
  if (!state.started || club?.match || !TableRules.overdue(state.turnDeadline,Date.now())) return false;
  if (state.online.roomCode) { pullRoomState(true); return true; }
  const key=currentSaveKey(),latest=readSavedGame(key);
  // A second tab may already have made a legal move or resolved this deadline.
  if (latest && latest.roomCode===els.roomCode.textContent && (latest.turnForfeit || latest.turnDeadline!==state.turnDeadline)) {
    continueSavedGame(key);return true;
  }
  if (!TableRules.forfeitOverdueTurn(state,state.turnDeadline,Date.now())) return false;
  state.turnDeadline=null;state.needsHandoff=false;state.selectedId=null;
  stopTableTimers();
  announceDominoWin();
  render("Match ended on time.",false);
  return true;
}

function openGamesForPlayer(includeFinished = false) {
  if (!state.sessionPlayer) return [];
  const viewer = accountKey(state.sessionPlayer.name);
  const keys = new Set([savedGameStorageKey, computerSaveKey()]);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(friendSavePrefix)) keys.add(key);
    }
  } catch { /* Storage is optional for local play. */ }
  const games = [];
  for (const key of keys) {
    const saved = readSavedGame(key);
    if (!saved?.players?.length) continue;
    const seat = saved.players.findIndex(p => p.name && accountKey(p.name) === viewer);
    if (seat < 0) continue;
    settleDeviceSave(saved,key,Date.now());
    if (saved.started === false) {
      archiveDeviceGame(saved,key,null,saved.savedAt);
      if (!includeFinished || !saved.turnForfeit) continue;
    }
    const current = saved.current ?? 0;
    const theirName = saved.players[current]?.name;
    const mine = !saved.turnForfeit && !saved.roundPending && seat === current;
    const status = saved.turnForfeit ? timeoutLabel(saved.turnForfeit.loser,seat,saved.players.length) : saved.roundPending ? "Next round" : mine ? "Your turn"
      : !theirName || /^Open seat \d+$/.test(theirName) ? "Waiting for a player" : `Waiting for ${theirName}`;
    games.push({ key, saved, seat, mine, status });
  }
  return games.sort((a, b) => Number(b.mine) - Number(a.mine)
    || (b.saved.savedAt || 0) - (a.saved.savedAt || 0) || a.key.localeCompare(b.key));
}

function renderGameHub() {
  if (club?.user) return club.dashboard();
  const games = openGamesForPlayer();
  offerPendingResults(els.gameHub.classList.contains("hidden")?[]:deviceGameHistory(true),openArchivedResult);
  if (!els.gameHub.classList.contains("hidden")) {
    const next=games.map(e=>e.saved.onlineRoomCode?null:e.saved.turnDeadline).filter(Boolean);
    setDeadlineWake(next.length?Math.min(...next):null,renderGameHub);
  }
  const focused = document.activeElement?.dataset?.gameKey;
  els.selectedGameName.textContent = shelfGameNames.dominoes;
  els.openGamesList.innerHTML = "";
  els.continueGameBtn.disabled = !games.length;
  els.continueGameBtn.classList.toggle("hidden", games.length !== 1);

  if (!games.length) {
    const empty = document.createElement("div");
    empty.className = "open-game empty";
    empty.innerHTML = `<strong>No open ${shelfGameNames.dominoes} games</strong><span>Start a new game when you are ready.</span>`;
    els.openGamesList.append(empty);
    return;
  }

  for (const { key, saved, seat, mine, status } of games) {
    const opponents = saved.players.filter((_, i) => i !== seat).map(p => p.name);
    const row = document.createElement("button");
    row.type = "button";
    row.className = "open-game" + (mine ? " my-turn" : "");
    row.dataset.gameKey = key;
    const title = document.createElement("strong");
    title.textContent = opponents.join(", ") || `${shelfGameNames.dominoes} table`;
    const detail = document.createElement("span");
    detail.textContent = `Round ${saved.round || 1} · ${saved.players.length} players`+(saved.turnDeadline?" · Due "+formatDeadline(saved.turnDeadline):"");
    const turn = document.createElement("small");
    turn.className = "turn-label";
    turn.textContent = status;
    row.append(title, turn, detail);
    row.addEventListener("click", () => continueSavedGame(key));
    els.openGamesList.append(row);
    if (key === focused) row.focus({ preventScroll: true });
  }
}

function stopHubUpdates() {
  dismissNextTurn();
  if (!state.started) setDeadlineWake(null);
  hubVisit++;
  if (hubTimer !== null) window.clearTimeout(hubTimer);
  hubTimer = null;
}

async function readRoom(code) {
  return (await readClockRoom(code)).record;
}

async function readClockRoom(code) {
  for (let attempt=0;attempt<3;attempt++) {
    const url=roomEndpoint(code),response=await fetch(url,{cache:"no-store",headers:{"X-Firebase-ETag":"true"}});
    if (!response.ok) throw Error("Room unavailable");
    const record=await response.json(),tag=response.headers.get("etag"),g=record?.game;
    if (record?.timeoutGame) { record.game=record.timeoutGame;return {record,tag}; }
    if (!g?.started || record.closedBy || g.roundPending || !deviceTurnIsTimed(g,false)) return {record,tag};
    const now=Date.now();
    if (g.turnDeadline==null) g.turnDeadline=now+TableRules.turnLimitMs;
    else if (TableRules.forfeitOverdueTurn(g,g.turnDeadline,now)) {
      g.turnDeadline=null;record.timeoutGame=g;
    } else return {record,tag};
    if (!tag) throw Error("Room version unavailable");
    record.version=Math.max(now,(record.version||0)+1);
    const saved=await fetch(url,{method:"PUT",headers:{"Content-Type":"application/json","if-match":tag},body:JSON.stringify(record)});
    if (saved.ok) return {record,tag:null};
    if (saved.status!==412) break;
  }
  throw Error("The room changed. Try again.");
}

function openGameList() {
  stopHubUpdates();
  window.scrollTo(0,0);
  els.hubStatus.textContent = "";
  renderGameHub();
  if (club?.user) return club.refresh();
  return watchSavedRooms(renderGameHub,els.hubStatus);
}

async function syncSavedRooms(rooms,visit) {
    let changed=false;
    const unavailable=new Set();
    await Promise.all(rooms.map(async ({ key, saved }) => {
      try {
        const record = await readRoom(saved.onlineRoomCode);
        if(!record?.game){unavailable.add(key);return;}
        if (visit !== hubVisit || (!record.closedBy && !(record.game.turnForfeit && !saved.turnForfeit) && record.version <= (saved.roomVersion || 0))) return;
        const latest = readSavedGame(key);
        if (!latest || latest.savedAt !== saved.savedAt) return;
        if (record.closedBy || !record.game.started && record.game.rematchAvailable) {
          archiveDeviceGame({...saved,...record.game},key,record.closedBy,record.version);
          localStorage.removeItem(key);
        }
        else if (record.game.started || record.game.turnForfeit) {
          localStorage.setItem(key, JSON.stringify({ ...saved, ...record.game, savedAt: record.version, roomVersion: record.version }));
        }
        changed = true;
      } catch { unavailable.add(key); }
    }));
    return {changed,unavailable};
}

function watchSavedRooms(redraw,notice) {
  if (!onlineReady() || !openGamesForPlayer().some(g => g.saved.onlineRoomCode)) return;
  const visit = hubVisit;
  async function refresh() {
    const {changed,unavailable}=await syncSavedRooms(openGamesForPlayer().filter(g=>g.saved.onlineRoomCode),visit);
    if (visit !== hubVisit) return;
    if (changed) redraw();
    notice.textContent = unavailable.size ? "Offline. Showing last known turns." : "";
    if (openGamesForPlayer().some(g => g.saved.onlineRoomCode)) hubTimer = window.setTimeout(refresh, 7500);
  }
  return refresh();
}

async function resumeRoom({ key, saved, seat },fromShelf=false) {
  const notice=fromShelf?els.lobbyNotice:els.hubStatus;
  if (!onlineReady()) {
    notice.textContent = "Online rooms are not connected on this device.";
    return;
  }
  const visit = hubVisit;
  try {
    const record = await readRoom(saved.onlineRoomCode);
    if (visit !== hubVisit) return;
    if (record?.closedBy || (!record?.game?.started && !record?.game?.turnForfeit)) {
      if (record?.closedBy || record?.game?.rematchAvailable) {
        archiveDeviceGame({...saved,...record.game},key,record.closedBy,record.version);
        localStorage.removeItem(key);
      }
      if(fromShelf)renderMyTurns();else renderGameHub();
      notice.textContent = record?.closedBy ? record.closedBy + " quit the game." : "This table is no longer in play.";
      return;
    }
    if(fromShelf && (!record.game.started || record.game.roundPending || record.game.current!==seat)){
      if(readSavedGame(key)?.savedAt===saved.savedAt && record.version>=(saved.roomVersion||0))
        localStorage.setItem(key,JSON.stringify({...saved,...record.game,savedAt:record.version,roomVersion:record.version}));
      renderMyTurns();notice.textContent="This game is no longer waiting for your turn.";
      return;
    }
    stopHubUpdates();
    stopTableTimers();
    setComputerMode(false);
    setOnlineRoom(saved.onlineRoomCode);
    state.online.lastVersion = record.version;
    applyRemoteGame(record.game);
  } catch {
    if (visit === hubVisit) notice.textContent = "Couldn't reach this table. Reconnect and try again.";
  }
}

function setComputerMode(enabled) {
  state.computerGame = enabled;
  els.appShell.classList.toggle("computer-table", enabled);
  els.newGameBtn.textContent = enabled ? "Start computer match" : "Start new game";
  if (enabled && state.online.roomCode) setOnlineRoom("");
}

function onlineDatabaseURL() {
  return window.TABLE_NIGHT_ONLINE?.databaseURL?.replace(/\/$/, "") || "";
}

function onlineReady() {
  return !club?.user && Boolean(onlineDatabaseURL());
}

function roomEndpoint(roomCode = state.online.roomCode) {
  return `${onlineDatabaseURL()}/rooms/${encodeURIComponent(roomCode)}.json`;
}

function makeRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let index = 0; index < 6; index += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function setOnlineStatus(message) {
  els.onlineStatus.textContent = message;
}

function configureOnlineControls() {
  if (club?.user) {
    els.appShell.classList.toggle("offline-table", !club.match);
    els.copyOnlineLinkBtn.disabled = !club.match;
    els.showInviteQrBtn.disabled = !club.match;
    setOnlineStatus(club.match ? "Connected" : "Private table");
    return;
  }
  const ready = onlineReady();
  els.appShell.classList.toggle("offline-table", !ready);
  els.createOnlineRoomBtn.disabled = !ready;
  els.joinOnlineRoomBtn.disabled = !ready;
  els.copyOnlineLinkBtn.disabled = !ready || !state.online.roomCode;
  els.showInviteQrBtn.disabled = !state.online.roomCode;
  if (!ready) {
    setOnlineStatus("Not configured");
  } else if (state.online.roomCode) {
    setOnlineStatus(`Room ${state.online.roomCode}`);
  } else {
    setOnlineStatus("Ready");
  }
}

function normalizeRoomCode(value) {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

function appURL() {
  const published = "https://kevinjohnson999-beep.github.io/Kevin-s-Games/";
  const url = new URL(window.location.href || published);
  const localOnly = /^(?:127\.|0\.0\.0\.0$|\[::1\]$|\[::\]$)/.test(url.hostname)
    || /(^|\.)localhost\.?$/.test(url.hostname);
  if (!["http:", "https:"].includes(url.protocol) || localOnly) return published;
  url.username = "";
  url.password = "";
  url.search = "";
  url.hash = "";
  return url.href;
}

function inviteURL() {
  const url = new URL(appURL());
  url.searchParams.set(club?.match ? "table" : "room", state.online.roomCode);
  return url.href;
}

function showQRCode(title, kicker, url) {
  els.qrKicker.textContent = kicker;
  els.qrTitle.textContent = title;
  els.qrLink.value = url;
  const svg = typeof DominoQR === "undefined" ? "" : qrSvg(url);
  els.qrCode.innerHTML = svg;
  els.qrCode.hidden = !svg;
  els.qrStatus.textContent = svg ? "" : "Use the link to share this page.";
  els.shareLinkBtn.textContent = globalThis.navigator?.share ? "Share link" : "Copy link";
  if (!els.qrOverlay.open) els.qrOverlay.showModal();
}

function showAppQRCode() {
  showQRCode("Scan to get Kevin's Games", "Invite QR", appURL());
}

function showInviteQRCode() {
  if (club?.match) return showQRCode("Scan to open this table", "Table QR", inviteURL());
  if (!state.online.roomCode) return showAppQRCode();
  showQRCode(`Scan to join ${state.online.roomCode}`, "Invite QR", inviteURL());
}

async function shareDisplayedLink() {
  const url = els.qrLink.value;
  const nav = globalThis.navigator;
  if (nav?.share) {
    try {
      await nav.share({ title: els.qrTitle.textContent, url });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  if (nav?.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(url);
      els.qrStatus.textContent = "Link copied.";
      return;
    } catch {
      // The system copy menu also works when clipboard access is unavailable.
    }
  }
  els.qrLink.focus();
  els.qrLink.select();
  els.qrStatus.textContent = "Link selected. Choose Copy to share it.";
}

function qrSvg(url) {
  // URLs from the URL API are ASCII. Version 40 at medium correction fits 2,331 bytes.
  if (url.length > 2331) return "";
  const qr = new DominoQR.Encoder(0, DominoQR.levels.M);
  qr.addData(url);
  qr.make();
  const size = qr.getModuleCount();
  const runs = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (qr.isDark(row, col)) runs.push(`M${col + 4} ${row + 4}h1v1h-1z`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 8} ${size + 8}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="white"/><path d="${runs.join("")}" fill="black"/></svg>`;
}

async function createOnlineRoom() {
  if (!onlineReady()) {
    render("Online rooms need a database URL first.");
    return;
  }
  const code = makeRoomCode();
  setOnlineRoom(code);
  await pushRoomState(true);
  render(`Online room ${code} is ready.`);
}

async function joinOnlineRoom() {
  if (!onlineReady()) {
    render("Online rooms need a database URL first.");
    return;
  }
  const code = normalizeRoomCode(els.onlineRoomCode.value);
  if (!code) {
    render("Enter a room code.");
    return;
  }
  setOnlineRoom(code);
  state.online.joining = true;
  await pullRoomState(true);
}

function setOnlineRoom(code) {
  restartTimedRoom=false;
  clearTileArrival();
  if (state.online.roomCode !== code) reviewedResultId = null;
  state.online.roomCode = code;
  state.online.joining = false;
  if (code) activeFriendKey = friendSavePrefix + "room:" + code;
  state.online.lastVersion = 0;
  els.onlineRoomCode.value = code;
  configureOnlineControls();
  startOnlinePolling();
}

async function copyOnlineLink() {
  if (!state.online.roomCode) return;
  try {
    await navigator.clipboard.writeText(inviteURL());
    setOnlineStatus("Invite link copied.");
  } catch {
    showInviteQRCode();
  }
}

function serializeGameState() {
  return {
    tableId:state.tableId,
    lastPlay: state.lastPlay,
    turnHistory: state.turnHistory,
    players: state.players.map((player) => ({
      name: player.name,
      score: player.score,
      hand: player.hand,
      color: player.color,
    })),
    boneyard: state.boneyard,
    board: state.board,
    current: state.current,
    selectedId: null,
    openerId: state.openerId,
    round: state.round,
    target: state.target,
    started: state.started,
    roundPending: state.roundPending,
    roundResult: state.roundResult,
    turnDeadline: state.turnDeadline,
    turnForfeit: state.turnForfeit,
    blockedPasses: state.blockedPasses,
    privacyMode: false,
    needsHandoff: false,
    rematchAvailable: state.rematchAvailable,
    lastRoster: state.lastRoster.map((player) => ({ name: player.name })),
    lastSettings: state.lastSettings,
    roomCode: els.roomCode.textContent,
  };
}

// A room poll is a snapshot, not necessarily a single turn. Compare public tiles
// and hand counts so loading a table or catching up never replays old moves.
function appendedTiles(before, after) {
  const added = [];
  if (before.spinner && !sameFaces(before.spinner, after.spinner)) {
    // A first double can change the center without replacing any played tiles.
    if (isDouble(before.spinner) || !isDouble(after.spinner)) return null;
    const ends = openEnds(before);
    for (const side of ["left", "right"]) {
      if (ends[side] !== after.spinner.left) continue;
      const rest = appendedTiles(boardAfterPlay(after.spinner, side, before), after);
      if (rest) return [{ side: "center", index: -1 }, ...rest];
    }
    return null;
  }
  if (!before.spinner && after.spinner) added.push({ side: "center", index: -1 });
  for (const side of tableSides) {
    const old = before[side], next = after[side];
    if (next.length < old.length || !old.every((tile, i) => sameFaces(tile, next[i]))) return null;
    for (let i = old.length; i < next.length; i++) added.push({ side, index: i });
  }
  return added;
}

function observeRoomMove(game, nextBoard, live, origin) {
  const mine = onlineSeat(), players = game.players || [];
  const round = game.round || 1;
  const watching = live && !document.hidden && mine >= 0 && state.players.length === players.length
    && players.every((p, i) => accountKey(p.name) === accountKey(state.players[i].name))
    && (round === state.round || (game.roundPending && round === state.round + 1));
  const added = watching ? appendedTiles(state.board, nextBoard) : null;
  if (added && sameFaces(state.board.spinner, nextBoard.spinner)) nextBoard.spinner = state.board.spinner;
  if (added && !added.length) return;
  clearTileArrival();
  if (added?.length !== 1 || !state.started || state.roundPending) return;
  const lost = players.flatMap((p, i) => (p.hand?.length || 0) < state.players[i].hand.length ? [i] : []);
  const next = game.current || 0;
  const previous = game.roundPending || !game.started ? next : (next + players.length - 1) % players.length;
  // A player can draw and then play between polls, leaving their count unchanged.
  const seat = lost.length === 1 ? lost[0] : !lost.length && previous === state.current ? previous : -1;
  const { side, index } = added[0];
  const tile = side === "center" ? nextBoard.spinner : nextBoard[side][index];
  // A confirmed tile can make a sound even when its rack origin is unavailable.
  const fromMyRack=origin && (sameFaces(origin,tile) || (origin.left===tile.right && origin.right===tile.left));
  const canLocate=seat>=0 && (seat!==mine || fromMyRack);
  if (canLocate && seat===mine) cueTileArrival(seat,side,index,origin);
  else if (canLocate) cueTileArrival(seat,side,index);
  globalThis.GameAudio?.move("dominoes", dominoLandingDelay());
  if (canLocate) return playMessage(players[seat], tile, boardScore(nextBoard));
}

function applyRemoteGame(game, live = false, origin = null) {
  state.online.applyingRemote = true;
  const following=live && state.started && !reviewingArchive && !els.appShell.classList.contains("hidden")
    && (!game.tableId || !state.tableId || game.tableId===state.tableId);
  const previousResult=state.roundResult?.id;
  if (!live) globalThis.GameAudio?.stop();
  if (game.tableId) state.tableId=game.tableId;
  const board = restoreBoard(game.board, live && state.started && state.round === game.round ? state.board : null);
  const played = observeRoomMove(game, board, following, origin);
  state.players = (game.players || []).map(p => ({ ...p, hand: p.hand || [] }));
  state.boneyard = game.boneyard || [];
  state.board = board;
  state.lastPlay = TableRules.validLastMove(game.lastPlay, board);
  state.current = game.current || 0;
  state.selectedId = null;
  state.openerId = game.openerId || null;
  state.round = game.round || 1;
  state.turnHistory = TableRules.readTurnHistory(game.turnHistory, state.round, state.players.length);
  state.target = game.target || 100;
  state.started = Boolean(game.started);
  state.roundPending = Boolean(game.roundPending);
  state.turnDeadline = game.turnDeadline ?? null;
  state.turnForfeit = game.started ? null : game.turnForfeit || null;
  state.quitBy = game.started ? null : game.quitBy || null;
  state.blockedPasses = game.blockedPasses || 0;
  state.privacyMode = false;
  state.needsHandoff = false;
  state.rematchAvailable = Boolean(game.rematchAvailable);
  state.roundResult = restoreRoundResult(game.roundResult, state.round, state.rematchAvailable);
  if (following && ((!state.started && state.rematchAvailable) ||
      (state.started && state.roundResult && state.roundResult.id!==previousResult))) announceDominoWin();
  if (!reviewingArchive && !club?.user && !state.started && (state.rematchAvailable || state.quitBy)) {
    currentDeviceResultId=archiveDeviceGame({...game,onlineRoomCode:state.online.roomCode},currentSaveKey(),state.quitBy,state.online.lastVersion || Date.now());
    if (state.online.roomCode && !state.turnForfeit) clearSavedGame();
  }
  if (!state.roundResult) reviewedResultId = null;
  else if (!live) {
    const seen = readSavedGame(currentSaveKey())?.reviewedResult;
    reviewedResultId = club?.match ? club.reviewed() : seen && seen.name === state.sessionPlayer?.name ? seen.id : null;
  }
  state.lastRoster = game.lastRoster || [];
  state.lastSettings = game.lastSettings || { target: state.target, privacyMode: false };
  els.roomCode.textContent = game.roomCode || state.online.roomCode;
  state.gameChosen = true;
  els.gameLobby.classList.add("hidden");
  els.gameHub.classList.add("hidden");
  els.appShell.classList.remove("hidden");
  render(played || (reviewingArchive?"Finished game.":club?.match ? "" : state.started ? `Online room ${state.online.roomCode}` : "Online room loaded."));
  state.online.applyingRemote = false;
}

async function pushRoomState(force = false) {
  if (!onlineReady() || !state.online.roomCode || state.online.applyingRemote) return;
  if (!force && !state.started && !state.players.length) return;
  state.online.lastVersion = Math.max(Date.now(), state.online.lastVersion + 1);
  const payload = {
    version: state.online.lastVersion,
    updatedAt: new Date().toISOString(),
    game: serializeGameState(),
  };
  if (restartTimedRoom) { payload.timeoutGame=null;restartTimedRoom=false; }
  try {
    state.online.syncing = true;
    const response = await fetch(roomEndpoint(), {
      // Keep the room's close marker even if another phone submits an older move.
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw Error("Room unavailable");
    configureOnlineControls();
    return true;
  } catch (error) {
    setOnlineStatus("Offline");
    return false;
  } finally {
    state.online.syncing = false;
  }
}

async function pullRoomState(force = false) {
  if (!onlineReady() || !state.online.roomCode || state.online.syncing) return false;
  if (!state.started && (state.rematchAvailable || state.quitBy) && !state.online.joining) return false;
  const requestedRoom = state.online.roomCode;
  try {
    const {record:payload,tag}=await readClockRoom(requestedRoom);
    if (state.online.roomCode !== requestedRoom || state.computerGame) return false;
    if (!state.started && (state.rematchAvailable || state.quitBy) && !state.online.joining) return false;
    if (!payload?.game) {
      if (force) setOnlineStatus("Room not found.");
      return false;
    }
    if (payload.closedBy) { handleRoomQuit(payload.closedBy,payload.game); return true; }
    const live = !force && !state.online.joining && state.online.lastVersion > 0;
    if (state.online.joining && payload.game.started && state.sessionPlayer) {
      const name = state.sessionPlayer.name, players = payload.game.players || [];
      if (!players.some(p => accountKey(p.name) === accountKey(name))) {
        const seat = players.findIndex(p => /^Open seat \d+$/.test(p.name));
        if (seat < 0) {
          setOnlineRoom("");
          setOnlineStatus("This table is full.");
          return false;
        }
        // Claim only an unchanged seat in an unchanged match; another phone may be joining too.
        if (!tag) throw Error("Room version unavailable");
        players[seat] = { ...players[seat], name };
        if (payload.game.turnDeadline==null) payload.game.turnDeadline=TableRules.nextDeadline(payload.game,Date.now(),deviceTurnIsTimed(payload.game,false));
        payload.game.lastRoster = players.map(p => ({ name: p.name }));
        payload.version = Math.max(Date.now(), Number(payload.version || 0) + 1);
        payload.updatedAt = new Date().toISOString();
        const write = await fetch(roomEndpoint(requestedRoom), { method: "PUT",
          headers: { "Content-Type": "application/json", "if-match": tag }, body: JSON.stringify(payload) });
        if (write.status === 412) return false; // The next poll retries against the new roster.
        if (!write.ok) throw Error("Could not join table");
        if (state.online.roomCode !== requestedRoom) return false;
      }
      state.online.joining = false;
    }
    if (force || payload.version > state.online.lastVersion || payload.game.turnForfeit && !state.turnForfeit) {
      state.online.lastVersion = payload.version || Date.now();
      applyRemoteGame(payload.game, live);
    }
    configureOnlineControls();
    return true;
  } catch (error) {
    setOnlineStatus("Offline");
    return false;
  }
}

function startOnlinePolling() {
  if (state.online.pollTimer) window.clearInterval(state.online.pollTimer);
  state.online.pollTimer = null;
  if (!onlineReady() || !state.online.roomCode) return;
  state.online.pollTimer = window.setInterval(() => pullRoomState(), 2500);
}

function handleRoomQuit(name, ending=serializeGameState()) {
  if (!ending.players?.some(p=>accountKey(p.name)===accountKey(state.sessionPlayer?.name||""))) {
    returnAfterQuit("This table is closed.");return;
  }
  stopTableTimers();
  applyRemoteGame({...ending,quitBy:name,started:false,roundPending:false,roundResult:null,turnForfeit:null,
    turnDeadline:null,rematchAvailable:false});
}

async function quitLegacyRoom(code) {
  if (!onlineReady()) throw Error("Reconnect to quit this online game.");
  const name = state.sessionPlayer?.name, url = roomEndpoint(code);
  for (let attempt = 0; attempt < 3; attempt++) {
    const options = {cache:"no-store",signal:globalThis.AbortSignal?.timeout?.(12000)};
    const response = await fetch(url,{...options,headers:{"X-Firebase-ETag":"true"}});
    if (!response.ok) throw Error("Couldn't reach the table. Reconnect and try again.");
    const record = await response.json(), tag = response.headers.get("etag");
    if (record?.closedBy) return record;
    if (!tag || !record?.game?.started || !record.game.players.some(p=>p.name===name)) throw Error("This game is no longer in play.");
    record.closedBy = name;
    Object.assign(record.game,{started:false,roundPending:false,roundResult:null,rematchAvailable:false});
    record.version = Math.max(Date.now(), Number(record.version || 0) + 1);
    record.updatedAt = new Date().toISOString();
    const closed = await fetch(url,{...options,method:"PUT",headers:{"Content-Type":"application/json","if-match":tag},body:JSON.stringify(record)});
    if (closed.ok) return record;
    if (closed.status!==412) break;
  }
  throw Error("Couldn't confirm the quit. Check your connection and try again.");
}

function computerSaveKey() {
  return `${savedGameStorageKey}-computer:${accountKey(state.sessionPlayer?.name || "guest")}`;
}

function currentSaveKey() {
  return state.computerGame ? computerSaveKey() : activeFriendKey;
}

function readSavedGame(key = savedGameStorageKey) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

function saveCurrentGame() {
  if ((!state.started && !state.turnForfeit) || club?.user || reviewingArchive) return;
  if (state.turnForfeit) currentDeviceResultId=archiveDeviceGame({...serializeGameState(),onlineRoomCode:state.online.roomCode},currentSaveKey());
  try {
    const existing=readSavedGame(currentSaveKey());
    if (!state.online.roomCode && state.started && existing?.turnForfeit && existing.tableId && existing.tableId===state.tableId) return false;
    localStorage.setItem(currentSaveKey(), JSON.stringify({
      tableId:state.tableId,
      savedAt: Date.now(),
      started: state.started,
      turnDeadline: state.turnDeadline,
      turnForfeit: state.turnForfeit,
      onlineRoomCode: state.online.roomCode,
      roomVersion: state.online.lastVersion,
      players: state.players.map(({ name, score, hand, color }) => ({ name, score, hand, color })),
      boneyard: state.boneyard,
      board: state.board,
      lastPlay: state.lastPlay,
      turnHistory: state.turnHistory,
      current: state.current,
      selectedId: state.selectedId,
      openerId: state.openerId,
      round: state.round,
      target: state.target,
      blockedPasses: state.blockedPasses,
      roundPending: state.roundPending,
      roundResult: state.roundResult,
      reviewedResult: state.online.roomCode && reviewedResultId ? { name: state.sessionPlayer?.name, id: reviewedResultId } : null,
      privacyMode: state.privacyMode,
      lastRoster: state.lastRoster.map(({ name }) => ({ name })),
      lastSettings: state.lastSettings,
      roomCode: els.roomCode.textContent,
    }));
    return true;
  } catch (error) {
    return false;
  }
}

function clearSavedGame() {
  try {
    localStorage.removeItem(currentSaveKey());
  } catch (error) {
    // Nothing to clear.
  }
}

function continueSavedGame(key,fromShelf=false) {
  const entry = openGamesForPlayer(!!key).find(game => !key || game.key === key);
  if(fromShelf && !entry?.mine){renderMyTurns();return;}
  if (!entry) {
    renderLobby();
    return;
  }
  const saved = entry.saved;
  if (saved.onlineRoomCode) return resumeRoom(entry,fromShelf);
  stopHubUpdates();
  stopTableTimers();
  setComputerMode(entry.key === computerSaveKey() || saved.lastSettings?.computerGame === true);
  if (!state.computerGame) activeFriendKey = entry.key;
  state.tableId=saved.tableId || saved.roomCode || entry.key;
  state.players = saved.players || [];
  state.boneyard = saved.boneyard || [];
  state.board = restoreBoard(saved.board);
  state.lastPlay = TableRules.validLastMove(saved.lastPlay, state.board);
  state.current = saved.current || 0;
  state.selectedId = saved.selectedId || null;
  state.openerId = saved.openerId || null;
  state.round = saved.round || 1;
  state.turnHistory = TableRules.readTurnHistory(saved.turnHistory, state.round, state.players.length);
  state.target = saved.target || 100;
  state.turnForfeit = saved.turnForfeit || null;
  state.quitBy=null;
  state.turnDeadline = saved.turnDeadline ?? null;
  state.started = !state.turnForfeit;
  state.roundPending = Boolean(saved.roundPending);
  state.roundResult = state.roundPending ? restoreRoundResult(saved.roundResult, state.round, false) : null;
  reviewedResultId = null;
  state.blockedPasses = saved.blockedPasses || 0;
  state.privacyMode = !state.computerGame && saved.privacyMode !== false;
  state.needsHandoff = state.started && state.privacyMode && !state.roundPending;
  state.challenge = null;
  state.rematchAvailable = !!state.turnForfeit;
  state.lastRoster = saved.lastRoster || [];
  state.lastSettings = saved.lastSettings || { target: state.target, privacyMode: state.privacyMode };
  if (state.computerGame) state.lastSettings = { ...state.lastSettings, computerGame: true, privacyMode: false };
  els.roomCode.textContent = saved.roomCode || `LOCAL-${Math.floor(100 + Math.random() * 900)}`;
  state.gameChosen = true;
  els.gameLobby.classList.add("hidden");
  els.gameHub.classList.add("hidden");
  els.appShell.classList.remove("hidden");
  render(state.roundPending ? `Round ${state.round - 1} complete.` : `Continuing round ${state.round}.`);
}

async function collectRoster() {
  const slots = [...els.playerCredentials.querySelectorAll(".credential-row")];
  const accounts = readAccounts();
  const roster = [];
  const names = new Set();

  for (const slot of slots) {
    const modeInput = slot.querySelector("[data-field='mode']");
    const nameInput = slot.querySelector("[data-field='name']");
    const passwordInput = slot.querySelector("[data-field='password']");
    const emailInput = slot.querySelector("[data-field='email']");
    const mode = modeInput.value;
    const name = normalizeName(nameInput.value);
    const password = passwordInput.value;
    const email = normalizeEmail(emailInput.value);
    nameInput.value = name;
    emailInput.value = email;

    if (!name || !password) {
      return { error: "Each player needs a name and password." };
    }
    const key = accountKey(name);
    if (names.has(key)) {
      return { error: "Each player needs a different login name." };
    }
    if (mode === "signup") {
      if (accounts[key]) {
        return { error: `${name} already has an account. Sign in instead.` };
      }
      if (email && !email.includes("@")) {
        return { error: `${name}'s recovery email needs an @ sign.` };
      }
    } else {
      if (!accounts[key]) {
        return { error: `${name} does not have an account yet. Sign up first.` };
      }
      if (!await deviceMatches(accounts[key],password)) {
        return { error: `${name}'s password does not match this device.` };
      }
    }
    names.add(key);
    const recovery=mode === "signup" ? email : accounts[key]?.email || "";
    accounts[key]={name,email:recovery,verifier:accounts[key]?.verifier || await deviceVerifier(password)};
    roster.push({ name, email:recovery });
  }

  writeAccounts(accounts);
  return { roster };
}

function platformRoster() {
  const count = Number(els.playerCount.value);
  const player = state.sessionPlayer || { name: "Player 1", email: "" };
  if (state.computerGame) {
    return Array.from({ length: count }, (_, index) => {
      if (index === 0) return { name: player.name };
      const name = count === 2 ? "Computer" : `Computer ${index}`;
      return { name: accountKey(name) === accountKey(player.name) ? `${name} (CPU)` : name };
    });
  }
  const roster = [{
    name: player.name,
    email: player.email || "",
  }];
  for (let index = 1; index < count; index += 1) {
    roster.push({
      name: `Open seat ${index + 1}`,
      password: "",
      email: "",
    });
  }
  return roster;
}

function startPlatformGame() {
  if (club?.user) return club.create(false);
  if (state.started) {
    render("Finish this table before starting another game.");
    return;
  }
  startGame({
    roster: platformRoster(),
    target: Number(els.targetScore.value),
    privacyMode: false,
    computerGame: state.computerGame,
  });
}

function requestPasswordReset(row) {
  const name = normalizeName(row.querySelector("[data-field='name']").value);
  if (!name) {
    render("Enter the login name first.");
    return;
  }
  const account = readAccounts()[accountKey(name)];
  if (!account) {
    render(`${name} does not have an account yet. Sign up first.`);
    return;
  }
  if (!account.email) {
    render(`${name} does not have a recovery email saved.`);
    return;
  }
  render("Email recovery is available for online accounts from the sign-in screen.");
}

async function issueChallenge() {
  if (state.started) {
    render("Finish this table before starting another challenge.");
    return;
  }
  const login = await collectRoster();
  if (login.error) {
    render(login.error);
    return;
  }
  state.challenge = {
    roster: login.roster,
    target: Number(els.targetScore.value),
    privacyMode: els.privacyMode.checked,
    accepted: login.roster.map((_, index) => index === 0),
    nextIndex: Math.min(1, login.roster.length - 1),
  };
  state.rematchAvailable = false;
  render(`${login.roster[0].name} challenged the table.`);
}

function acceptChallenge() {
  if (!state.challenge) return;
  state.challenge.accepted[state.challenge.nextIndex] = true;
  const nextIndex = state.challenge.accepted.findIndex((accepted) => !accepted);
  if (nextIndex === -1) {
    const challenge = state.challenge;
    state.challenge = null;
    startGame({
      roster: challenge.roster,
      target: challenge.target,
      privacyMode: challenge.privacyMode,
    });
    return;
  }
  state.challenge.nextIndex = nextIndex;
  render(`${state.challenge.roster[nextIndex].name}, accept the challenge.`);
}

function declineChallenge() {
  if (!state.challenge) return;
  state.challenge = null;
  render("Challenge declined.");
}

async function startGame(options = null) {
  let roster;
  let target;
  let privacyMode;
  if (options?.roster) {
    roster = options.roster;
    target = options.target;
    privacyMode = options.privacyMode;
  } else {
    const count = Number(els.playerCount.value);
    const login = await collectRoster();
    if (login.error) {
      render(login.error);
      return;
    }
    roster = login.roster.slice(0, count);
    target = Number(els.targetScore.value);
    privacyMode = els.privacyMode.checked;
  }
  dismissNextTurn();
  stopTableTimers();
  globalThis.GameAudio?.stop();
  setComputerMode(options?.computerGame === true);
  reviewingArchive=null;currentDeviceResultId=null;state.quitBy=null;
  state.tableId=globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
  if (!state.computerGame) {
    activeFriendKey = friendSavePrefix + (state.online.roomCode ? "room:" + state.online.roomCode
      : globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2));
  }
  state.target = target;
  state.privacyMode = !state.computerGame && privacyMode;
  if (state.online.roomCode) {
    state.privacyMode = false;
    els.privacyMode.checked = false;
  }
  state.players = roster.map((player, index) => ({
    name: player.name,
    password: player.password,
    score: 0,
    hand: [],
    color: colors[index],
  }));
  state.lastRoster = roster.map((player) => ({ ...player }));
  state.lastSettings = { target, privacyMode, computerGame: state.computerGame };
  state.round = 1;
  state.roundResult = null;
  state.turnForfeit = null;
  state.turnHistory = [];
  reviewedResultId = null;
  state.started = true;
  state.gameChosen = true;
  state.rematchAvailable = false;
  els.roomCode.textContent = state.online.roomCode || `LOCAL-${Math.floor(100 + Math.random() * 900)}`;
  startRound();
}

function startRematch() {
  if (state.quitBy || archiveRematchBlocked()) return;
  if (club?.match) return club.create(true);
  if (!state.lastRoster.length || !state.lastSettings) return;
  restartTimedRoom=!!(state.turnForfeit && state.online.roomCode);
  state.rematchAvailable = false;
  startGame({
    roster: state.lastRoster.map((player) => ({ ...player })),
    target: state.lastSettings.target,
    privacyMode: state.lastSettings.privacyMode,
    computerGame: state.lastSettings.computerGame,
  });
}

function resetToSetup() {
  if (state.started) saveCurrentGame();
  clearTable();
  els.gameHub.classList.remove("hidden");
  openGameList();
}

function dominoToShelf() {
  if (state.started && saveCurrentGame() === false) {
    window.alert("This game couldn't be saved. Please try again before leaving.");
    return;
  }
  // Invalidate pending requests from setup or Open games, even before a table is active.
  if (club?.user && !club.match) club.leave();
  clearTable();
  showLobby();
}

function requestQuitGame() {
  if (!state.started || els.quitDialog.open) return;
  const players = state.players.length === 2 ? "both players" : `all ${state.players.length} players`;
  els.quitDescription.textContent = (state.computerGame || club?.match?.cpu
    ? "This ends your game against the computer." : `This ends the game for ${players}.`)
    + " It can't be resumed. No extra points are awarded.";
  els.quitError.hidden = true;
  els.keepPlayingBtn.disabled = els.confirmQuitBtn.disabled = false;
  els.quitDialog.showModal();
}

function returnAfterQuit(message) {
  // Do not save the abandoned game or deal a pending round on the way out.
  state.started = state.roundPending = false;
  resetToSetup();
  els.hubStatus.textContent = message;
  els.computerGameBtn.focus({preventScroll:true});
}

async function confirmQuitGame() {
  if (!state.started || !els.quitDialog.open || els.confirmQuitBtn.disabled) return;
  if (checkDeviceTimeout()) return;
  els.keepPlayingBtn.disabled = els.confirmQuitBtn.disabled = true;
  els.quitError.hidden = true;
  try {
    if (club?.match) { await club.quit(); return; }
    const code = state.online.roomCode;
    if (code) {
      const record = await quitLegacyRoom(code);
      if (state.online.roomCode === code && state.started) handleRoomQuit(record.closedBy,record.game);
      return;
    }
    const ending=serializeGameState(),key=currentSaveKey();
    try { localStorage.removeItem(currentSaveKey()); }
    catch { throw Error("Couldn't remove the saved game on this device. Try again."); }
    handleRoomQuit(state.sessionPlayer.name,ending);
  } catch (error) {
    if (els.quitDialog.open) {
      els.quitError.textContent = error.message;
      els.quitError.hidden = false;
    }
  } finally {
    els.keepPlayingBtn.disabled = els.confirmQuitBtn.disabled = false;
  }
}

function clearTable() {
  dismissNextTurn();
  globalThis.GameAudio?.stop();
  reviewingArchive=null;currentDeviceResultId=null;state.quitBy=null;
  setDeadlineWake(null);
  if (els.quitDialog.open) els.quitDialog.close();
  if (club?.match) { club.leave(); state.online.roomCode = ""; }
  state.lastPlay = null;
  closeTableDetails();
  if (state.online.roomCode && state.roundPending && dealTimer !== null) {
    stopTableTimers();
    startRound();
  }
  stopTableTimers();
  if (state.online.roomCode) setOnlineRoom("");
  setComputerMode(false);
  state.roundPending = false;
  state.roundResult = null;
  state.turnDeadline = state.turnForfeit = null;
  state.tableId=null;
  reviewedResultId = null;
  state.rematchAvailable = false;
  state.challenge = null;
  state.lastRoster = [];
  state.lastSettings = null;
  state.needsHandoff = false;
  state.started = false;
  state.players = [];
  state.boneyard = [];
  state.board = makeEmptyBoard();
  state.selectedId = null;
  state.openerId = null;
  state.round = 1;
  state.turnHistory = [];
  els.turnHistory.open = false;
  els.historyList.innerHTML = "";
  els.historyNote.textContent = "";
  showScoringEnds = false;
  els.handoffOverlay.classList.add("hidden");
  els.handoffPassword.value = "";
  els.playerCredentials.innerHTML = "";
  els.challengeOverlay.classList.add("hidden");
  closeResultDialog();
  els.appShell.classList.add("hidden");
}

function startRound() {
  state.lastPlay = null;
  clearTileArrival();
  state.roundPending = false;
  Object.assign(state, TableRules.dealRound(state));
  // A phone can poll after the next deal. Keep the finished racks in that room snapshot.
  if (!state.online.roomCode) state.roundResult = null;
  state.board = makeEmptyBoard();
  state.selectedId = null;
  state.blockedPasses = 0;
  state.needsHandoff = state.privacyMode;
  startTurnClock();
  render(state.round === 1
    ? `Round 1: ${state.players[state.current].name} has the opener.`
    : `Round ${state.round}: ${state.players[state.current].name} opens with any tile.`);
}

function sortTiles(a, b) {
  return TableRules.sortTiles(a, b);
}

function tileValue(tile) {
  return TableRules.tileValue(tile);
}

function currentPlayer() {
  return state.players[state.current];
}

function isDouble(tile) {
  return TableRules.isDouble(tile);
}

function sameFaces(a, b) {
  return a != null && b != null && a.left === b.left && a.right === b.right;
}

function centerOnDouble(board, side, index) {
  return TableRules.centerOnDouble(board, side, index);
}

function legacySpinners(board) {
  if (!board.spinner || isDouble(board.spinner)) return [];
  return ["left", "right"].flatMap(side => {
    const index = board[side].findIndex(isDouble);
    return index < 0 ? [] : [{ side, index, tile: board[side][index] }];
  });
}

function restoreBoard(raw, previous = null) {
  const board = { ...makeEmptyBoard(), ...raw };
  const choices = legacySpinners(board);
  if (choices.length === 1) return centerOnDouble(board, choices[0].side, choices[0].index);
  // Older saves kept order within each arm, but not between the two arms.
  // Keep a confirmed spinner across room updates only when its chain agrees.
  if (choices.length > 1 && isDouble(previous?.spinner)) {
    const known = choices.find(c => sameFaces(c.tile, previous.spinner));
    if (known) {
      const recovered = centerOnDouble(board, known.side, known.index);
      if (appendedTiles(previous, recovered)) return recovered;
    }
  }
  return board;
}

function needsSpinnerChoice() {
  return state.started && !state.roundPending && legacySpinners(state.board).length > 1;
}

function openEnds(board = state.board) {
  return TableRules.openEnds(board);
}

function scoringFaces(board) {
  return TableRules.scoringFaces(board);
}

function boardScore(board = state.board) {
  return TableRules.boardScore(board);
}

function boardTotal(board = state.board) {
  return TableRules.boardTotal(board);
}

function playableSides() {
  return TableRules.playableSides(state.board);
}

function canPlay(tile, side = "either") {
  return !needsSpinnerChoice() && TableRules.canPlay(tile, side, state.board, state.openerId);
}

function boardAfterPlay(tile, side, board = state.board) {
  return TableRules.boardAfterPlay(tile, side, board);
}

function stopTableTimers(keepTileArrival = false) {
  endTileGesture(false);
  clearHeldDrop();
  if (!keepTileArrival) clearTileArrival();
  if (computerTimer != null) window.clearTimeout(computerTimer);
  if (dealTimer != null) window.clearTimeout(dealTimer);
  computerTimer = null;
  dealTimer = null;
}

function isComputerTurn() {
  return state.computerGame && state.started && !state.roundPending && state.current !== 0 && !needsSpinnerChoice();
}

function onlineSeat() {
  if (!state.online.roomCode || !state.sessionPlayer) return -1;
  return state.players.findIndex(p => accountKey(p.name) === accountKey(state.sessionPlayer.name));
}

function waitingOnline() {
  return Boolean(state.online.roomCode && state.sessionPlayer && onlineSeat() !== state.current);
}

function dominoOfferSource() {
  const name=state.sessionPlayer?.name,actor=currentPlayer()?.name;
  if(!name || !actor || accountKey(name)!==accountKey(actor) || isComputerTurn() || state.needsHandoff)return null;
  const online=!!club?.match,tableId=state.tableId,room=state.online.roomCode,visit=hubVisit;
  const mode=online?"online":"device",id=online?club.match.id:currentSaveKey();
  return {kind:"dominoes",mode,id,key:JSON.stringify(["dominoes",mode,online?id:tableId||room||id]),
    active:()=>hubVisit===visit && !els.appShell.classList.contains("hidden") && state.tableId===tableId && state.online.roomCode===room,
    resultSlot:()=>state.roundPending||!state.started||els.rematchOverlay.open?els.dominoNextTurnSlot:null,
    acknowledge:()=>state.started||acknowledgeDominoResult()
  };
}

function dominoOfferDelay() {
  return tileArrival?Math.max(0,tileArrival.duration-(performance.now()-tileArrival.start)):0;
}

function takeComputerTurn() {
  computerTimer = null;
  if (!isComputerTurn() || els.quitDialog.open) return;
  const computer = currentPlayer();
  const sides = state.board.spinner ? playableSides() : ["right"];
  let best = null;
  for (const tile of computer.hand) {
    for (const side of sides) {
      if (!canPlay(tile, side)) continue;
      const points = boardScore(boardAfterPlay(tile, side));
      if (!best || points > best.points || (points === best.points && tileValue(tile) > tileValue(best.tile))) {
        best = { tile, side, points };
      }
    }
  }
  if (best) playTile(best.tile.id, best.side);
  else if (state.boneyard.length) drawFromBoneyard(computer);
  else passTurn();
}

function playTile(tileId, side, origin = null) {
  if (!state.started || state.roundPending || waitingOnline()) return;
  if (club?.match) return club.move({type:"play",tileId,side}, origin);
  if (checkDeviceTimeout()) return;
  const player = currentPlayer();
  const tileIndex = player.hand.findIndex((tile) => tile.id === tileId);
  if (tileIndex < 0) return;
  const tile = player.hand[tileIndex];
  if (!canPlay(tile, side)) return;

  const source=dominoOfferSource();
  const nextBoard = boardAfterPlay(tile, side);
  state.lastPlay = TableRules.lastMove(player.name,tile,side,state.board,boardScore(nextBoard));
  const atCenter = nextBoard.spinner !== state.board.spinner;
  clearTileArrival();
  if (origin || isComputerTurn()) cueTileArrival(state.current, atCenter ? "center" : side, atCenter ? -1 : state.board[side].length, origin);
  player.hand.splice(tileIndex, 1);
  state.board = nextBoard;
  TableRules.recordTurn(state, "play");
  globalThis.GameAudio?.move("dominoes", dominoLandingDelay());

  state.selectedId = null;
  state.blockedPasses = 0;
  const score = boardScore();
  if (score > 0) {
    player.score += score;
  }

  let saved;
  if (player.hand.length === 0) {
    saved=finishRound(player, {
      tile,
      playScore: score,
    });
  }else if (player.score >= state.target) {
    recordRoundResult(player, "target", score, 0);
    saved=completeTable(`${player.name} wins the table with ${player.score} points.`);
  }else saved=advanceTurn(playMessage(player, tile, score));
  if(source)offerNextTurn(source,dominoOfferDelay(),saved);
}

function playMessage(player, tile, score) {
  return `${player.name} played ${tile.left}|${tile.right}${score ? ` and scored ${score}` : ""}.`;
}

function drawTile() {
  if (club?.match) return club.move({type:"draw"});
  drawFromBoneyard(state.computerGame ? state.players[0] : currentPlayer());
}

function drawFromBoneyard(player) {
  if (!state.started || state.roundPending || state.needsHandoff || waitingOnline() || needsSpinnerChoice()
    || !player || player !== currentPlayer()) return;
  if (checkDeviceTimeout()) return;
  if (hasPlayable(player) || state.boneyard.length === 0) {
    render(state.boneyard.length ? "You already have a playable tile." : "The boneyard is empty. Pass if you cannot play.");
    return;
  }
  const tile = state.boneyard.pop();
  player.hand.push(tile);
  TableRules.recordTurn(state, "draw");
  const myComputerRack = state.computerGame && player === state.players[0];
  if (!myComputerRack) player.hand.sort(sortTiles);
  state.blockedPasses = 0;
  startTurnClock();
  render(myComputerRack ? `You drew ${tile.left}|${tile.right} from the boneyard.` : `${player.name} drew a tile.`);
}

function passTurn() {
  if (club?.match) return club.move({type:"pass"});
  if (!state.started || state.roundPending || waitingOnline() || needsSpinnerChoice()) return;
  if (checkDeviceTimeout()) return;
  const player = currentPlayer();
  if (hasPlayable(player)) {
    render("You have a playable tile.");
    return;
  }
  if (state.boneyard.length > 0) {
    render("Draw before passing.");
    return;
  }
  const source=dominoOfferSource();
  state.blockedPasses += 1;
  TableRules.recordTurn(state, "pass");
  const saved=state.blockedPasses>=state.players.length?finishRound(findLowestPipPlayer()):advanceTurn(`${player.name} passed.`);
  if(source)offerNextTurn(source,0,saved);
}

function hasPlayable(player) {
  return player.hand.some((tile) => canPlay(tile));
}

function advanceTurn(message) {
  state.current = (state.current + 1) % state.players.length;
  state.needsHandoff = state.privacyMode;
  startTurnClock();
  return render(message);
}

function completeTable(message) {
  state.turnDeadline=null;
  stopTableTimers(true);
  state.roundPending = false;
  state.started = false;
  state.needsHandoff = false;
  state.rematchAvailable = state.players.length > 0;
  announceDominoWin();
  currentDeviceResultId=archiveDeviceGame({...serializeGameState(),onlineRoomCode:state.online.roomCode},currentSaveKey());
  clearSavedGame();
  render(message, false);
  return state.online.roomCode?pushRoomState(true):true;
}

function recordRoundResult(winner, ending, playPoints, bonus) {
  state.roundResult = {
    id: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2),
    round: state.round, winner: state.players.indexOf(winner), ending, playPoints, bonus, score: winner.score,
    hands: state.players.map(player => ({
      name: player.name, tiles: player.hand.map(({ left, right }) => ({ left, right })),
    })),
  };
  TableRules.recordTurn(state, "end", state.roundResult.winner);
}

function restoreRoundResult(result, round, finished) {
  if (!result || typeof result.id !== "string" || !result.id || result.round !== (finished ? round : round - 1) || result.round < 1
    || !["out", "blocked", "target"].includes(result.ending)
    || !Array.isArray(result.hands) || result.hands.length < 2 || result.hands.length > 4
    || !Number.isInteger(result.winner) || !result.hands[result.winner]
    || ![result.playPoints, result.bonus, result.score].every(n => Number.isSafeInteger(n) && n >= 0)) return null;
  const pip = n => Number.isInteger(n) && n >= 0 && n <= 6;
  // Firebase omits empty arrays, including the rack of the player who went out.
  const validHand = hand => hand && typeof hand.name === "string" && (hand.tiles == null || (
    Array.isArray(hand.tiles) && hand.tiles.length <= 28 && hand.tiles.every(t => t && pip(t.left) && pip(t.right))));
  return result.hands.every(validHand) ? result : null;
}

function finishRound(winner, lastPlay = null) {
  if (!state.started || state.roundPending) return;
  if (!lastPlay) clearTileArrival();
  const winnerPips = handPips(winner);
  const tablePips = state.players.reduce((sum, player) => sum + handPips(player), 0);
  const points = roundToNearestFive(Math.max(0, tablePips - winnerPips));
  winner.score += points;
  recordRoundResult(winner, winner.hand.length ? "blocked" : "out", lastPlay?.playScore || 0, points);
  state.needsHandoff = false;
  const playMessage = lastPlay
    ? `${winner.name} played ${lastPlay.tile.left}|${lastPlay.tile.right}`
      + (lastPlay.playScore > 0 ? ` and scored ${lastPlay.playScore}` : "")
      + ". "
    : "";

  if (winner.score >= state.target) {
    return completeTable(`${playMessage}${winner.name} wins the table with ${winner.score} points.`);
  }

  state.round += 1;
  state.roundPending = true;
  state.turnDeadline=null;
  announceDominoWin();
  const saved=render(`${playMessage}${winner.name} wins the round and scores ${points}.`);
  if (!state.online.roomCode) return saved;
  dealTimer = window.setTimeout(() => {
    dealTimer = null;
    if (state.started && state.roundPending && state.online.roomCode) startRound();
  }, 1500);
  return saved;
}

function handPips(player) {
  return player.hand.reduce((sum, tile) => sum + tileValue(tile), 0);
}

function roundToNearestFive(value) {
  return TableRules.roundToNearestFive(value);
}

function findLowestPipPlayer() {
  return [...state.players].sort((a, b) => handPips(a) - handPips(b))[0];
}

function render(message = "", publish = true) {
  endTileGesture(false);
  const player = currentPlayer() || state.players[0];
  els.appShell.classList.toggle("setup-only", !state.started && !tileArrival && !state.rematchAvailable && !state.quitBy);
  if (els.dominoQuitBtn) els.dominoQuitBtn.hidden = !state.started;
  els.roundLabel.textContent = state.started
    ? `Round ${state.roundPending ? state.round - 1 : state.round}`
    : state.players.length
      ? "Table complete"
      : "Setup";
  els.statusTitle.textContent = message || (state.started ? `${player.name}'s turn` : "Start a table");
  els.boneyardCount.textContent = state.boneyard.length;
  els.drawStock.textContent = ` (${state.boneyard.length})`;
  els.appShell.classList.toggle("empty-yard", state.boneyard.length === 0);
  const ends = openEnds();
  els.openEnds.textContent = ends
    ? playableSides().map((side) => side[0].toUpperCase() + ends[side]).join(" ")
    : "--";
  renderBoardScore();
  els.currentPlayer.textContent = player?.name || "Player 1";
  els.turnKicker.textContent = state.started
    ? "Current turn"
    : state.players.length
      ? "Winner"
      : "Table setup";
  if ((state.computerGame || state.online.roomCode) && state.started) {
    els.turnKicker.textContent = state.computerGame ? `Your hand (${state.players[0].hand.length})` : "Your hand";
    els.currentPlayer.textContent = state.roundPending ? "Round complete"
      : isComputerTurn() || waitingOnline() ? `${player.name}'s turn` : "Your turn";
  }

  renderPlayers();
  const last = state.lastPlay;
  els.lastPlayLine.hidden = !last || state.needsHandoff;
  els.lastPlayLine.textContent = last ? `Last: ${last.name} ${last.side === "open" ? "opened with" : "played"} ${last.left}|${last.right}${last.side === "open" ? "" : " on the "+last.side}${last.points ? " (+"+last.points+")" : ""}` : "";
  if (!state.started || state.needsHandoff || state.challenge) closeTableDetails();
  else if (els.tableDialog.open) renderTableDetails();
  renderSpinnerChoice();
  const moves = selectedMoves();
  renderBoard(moves);
  renderHand();
  renderActions(moves);
  renderHandoff();
  renderChallenge();
  renderRematch();
  const stored=state.started || state.turnForfeit?saveCurrentGame():null;
  const saved=publish && (state.started || state.rematchAvailable)?pushRoomState():null;
  if (state.started && !club?.match) setDeadlineWake(state.turnDeadline,checkDeviceTimeout);
  if (!els.gameHub.classList.contains("hidden")) renderGameHub();
  if (isComputerTurn() && computerTimer === null) {
    computerTimer = window.setTimeout(takeComputerTurn, 650);
  }
  return state.online.roomCode?saved:stored;
}

function renderPlayers(list = els.playersList) {
  list.innerHTML = "";
  state.players.forEach((player, index) => {
    const row = document.createElement("div");
    row.className = `player-row ${index === state.current && state.started ? "active" : ""}`;
    if (index === tileArrival?.seat) row.classList.add("played-from");
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.style.background = player.color;
    avatar.textContent = index + 1;
    const details = document.createElement("div");
    details.className = "player-details";
    const name = document.createElement("strong");
    name.textContent = player.name;
    name.title = player.name;
    const meta = document.createElement("div");
    meta.className = "player-meta";
    meta.textContent = `${player.hand.length} ${player.hand.length === 1 ? "tile" : "tiles"}`;
    details.append(name, meta);
    const score = document.createElement("div");
    score.className = "score-pill";
    score.textContent = player.score;
    row.append(avatar, details, score);
    list.append(row);
  });
}

function renderTableDetails() {
  els.tableRound.textContent = `${els.roundLabel.textContent} · First to ${state.target}`;
  els.tableStock.textContent = state.boneyard.length;
  els.tableEnds.textContent = els.openEnds.textContent;
  els.tableDeadlineRow.hidden=!state.turnDeadline;
  els.tableDeadline.textContent=state.turnDeadline?formatDeadline(state.turnDeadline):"";
  renderPlayers(els.tableRoster);
  placeTurnHistory(els.tableHistorySlot, state.roundPending ? state.round - 1 : state.round, !els.tableDialog.open);
}

function placeTurnHistory(slot, round, reset) {
  if (els.turnHistory.parentElement !== slot) {
    slot.append(els.turnHistory);
    reset = true;
  }
  els.turnHistory.dataset.round = String(round);
  if (reset) {
    els.turnHistory.open = false;
    els.historyRound.value = "";
  }
  if (els.turnHistory.open) renderTurnHistory();
}

function renderTurnHistory() {
  if (!els.turnHistory.open) return;
  const current = Number(els.turnHistory.dataset.round);
  const history = state.turnHistory;
  const rounds = [...new Set([current, ...history.map(e => e.round)])].sort((a, b) => b - a);
  const selected = Number(els.historyRound.value);
  const round = rounds.includes(selected) ? selected : current;
  if (els.historyRound.dataset.rounds !== rounds.join(",")) {
    els.historyRound.innerHTML = "";
    for (const n of rounds) {
      const option = document.createElement("option");
      option.value = String(n);
      option.textContent = String(n);
      els.historyRound.append(option);
    }
    els.historyRound.dataset.rounds = rounds.join(",");
  }
  els.historyRound.value = String(round);
  els.historyRound.disabled = rounds.length < 2;
  els.historyList.innerHTML = "";
  const entries = history.filter(e => e.round === round);
  for (const e of entries.reverse()) {
    const row = document.createElement("li"), body = document.createElement("div");
    const name = document.createElement("strong"), action = document.createElement("span");
    name.textContent = state.players[e.seat].name;
    if (e.type === "play") {
      const tile = e.left + "|" + e.right;
      action.textContent = e.side === "open" ? "Opened with " + tile : "Played " + tile + " on the " + e.side;
    } else if (e.type === "end") {
      action.textContent = e.ending === "out" ? "Went out" : e.ending === "blocked" ? "Won the blocked round" : "Reached the winning score";
      if (e.ending !== "target") action.textContent += " · Hand bonus";
    } else action.textContent = e.type === "timeout" ? "Resigned after 72 hours" : e.type === "draw" ? "Drew a tile" : "Passed";
    body.append(name, action);
    if (e.ends?.length) {
      const math = document.createElement("small");
      math.textContent = "Scoring ends: " + e.ends.join(" + ") + " = " + e.points;
      body.append(math);
    }
    row.append(body);
    if (e.points > 0 || e.type === "end" && e.ending !== "target") {
      const points = document.createElement("strong");
      points.className = "history-points";
      points.textContent = "+" + e.points + " pts";
      row.append(points);
    }
    els.historyList.append(row);
  }
  const first = history[0];
  const partial = first ? first.round === round && (first.round > 1 || first.type !== "play" || first.side !== "open")
    : state.roundPending || state.rematchAvailable || Boolean(state.board.spinner) || current > 1;
  els.historyNote.hidden = entries.length > 0 && !partial;
  els.historyNote.textContent = partial ? "Earlier turns were not recorded for this game." : entries.length ? "" : "No turns yet.";
}

function openTableDetails() {
  if (!state.started || state.needsHandoff || els.tableDialog.open) return;
  renderTableDetails();
  // Keep one set of room controls, including its current code and invitation status.
  if ((onlineReady() || club?.match) && !state.computerGame) els.tableRoomSlot.append(els.roomPanel);
  els.tableDialog.showModal();
}

function restoreRoomPanel() {
  if (!els.tableDialog.open && els.roomPanel.parentElement === els.tableRoomSlot) {
    els.scoresPanel.before(els.roomPanel);
  }
}

function closeTableDetails() {
  if (els.tableDialog.open) {
    if (els.qrOverlay.open) els.qrOverlay.close();
    els.tableDialog.close();
  }
  restoreRoomPanel();
}

function renderBoardScore() {
  const faces = scoringFaces(state.board);
  const total = boardTotal();
  const points = boardScore();
  if (!faces.length) showScoringEnds = false;
  els.boardScoreTotal.textContent = total;
  els.boardScoreHint.textContent = points ? `${points} points` : "pips showing";
  els.scoreToggle.disabled = !faces.length;
  els.scoreToggle.title = showScoringEnds ? "Hide scoring ends" : "Show scoring ends";
  els.scoreToggle.setAttribute("aria-expanded", String(showScoringEnds));
  els.scoreToggle.setAttribute("aria-label", `End score: ${total} pips, ${points} points. ${els.scoreToggle.title}`);
  els.scoreEquation.hidden = !showScoringEnds;
  els.scoreEquation.textContent = showScoringEnds
    ? `${faces.map(f => f.value).join(" + ")} = ${total}${points ? " points" : " pips; 0 points"}` : "";
}

function boardTileMarkup({ side, index, width, height, x, y, first, second, reverse }, scoring, arriving = false) {
  const unit = Math.min(width, height);
  const horizontal = width > height;
  const split = horizontal ? `M${unit} 3v${unit - 6}` : `M3 ${unit}h${unit - 6}`;
  function face(value, offsetX, offsetY) {
    return (pipMap[value] || []).map((cell) => {
      const position = Number(cell.slice(1)) - 1;
      const cx = offsetX + (1 + position % 3) * unit / 4;
      const cy = offsetY + (1 + Math.floor(position / 3)) * unit / 4;
      return `<circle cx="${cx}" cy="${cy}" r="2.45"/>`;
    }).join("");
  }
  function tint(half) {
    if (!scoring.some(f => f.side === side && f.index === index && f.half === (reverse ? 1 - half : half))) return "";
    const fx = horizontal ? half * unit : 0, fy = horizontal ? 0 : half * unit;
    return `<rect class="scoring-face" x="${fx + 1.5}" y="${fy + 1.5}" width="${unit - 3}" height="${unit - 3}" rx="2" fill="#ffe28b" stroke="#835822"/>`;
  }
  const outline = side === "center"
    ? `<rect x="-1.5" y="-1.5" width="${width + 3}" height="${height + 3}" rx="4" fill="#e9b454"/>` : "";
  const faceArt = `${outline}<rect width="${width}" height="${height}" rx="3" fill="#fffdf6" stroke="#25312b"/>
    ${tint(0)}${tint(1)}<path d="${split}" stroke="#767c73"/>${face(first, 0, 0)}${face(second, horizontal ? unit : 0, horizontal ? 0 : unit)}
  `;
  const ring = arriving ? `<rect class="arrival-ring" aria-hidden="true" x="-2.5" y="-2.5" width="${width + 5}" height="${height + 5}" rx="5"/>` : "";
  const last = state.lastPlay;
  const isLast = last && (last.left === first && last.right === second || last.left === second && last.right === first);
  const mark = isLast ? `<rect class="last-play-ring" x="1" y="1" width="${width-2}" height="${height-2}" rx="3" fill="none" stroke="#b36e0d" stroke-width="2" vector-effect="non-scaling-stroke"/>` : "";
  return `<g transform="translate(${x} ${y})" role="img" aria-label="${side} domino ${first} ${second}">
    ${arriving ? `<g class="arriving-domino">${faceArt}${mark}${ring}</g>` : faceArt+mark}</g>`;
}

function cueTileArrival(seat, side, index, origin = null) {
  if (document.hidden || els.appShell.classList.contains("hidden") || typeof els.board.animate !== "function") return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  tileArrival = { seat, side, index, origin, reduced, start: performance.now(), duration: reduced ? 350 : origin?.dropped ? 320 : 610 };
  els.board.classList.toggle("rack-arrival", Boolean(origin) && !reduced);
}

function dominoLandingDelay() {
  const m=tileArrival;
  return m && !m.reduced ? Math.max(0, m.duration*.72 - (performance.now()-m.start)) : 0;
}

function announceDominoWin() {
  if (state.quitBy) return;
  const seats=state.turnForfeit?.winners || [state.roundResult?.winner];
  const names=seats.map(seat=>state.players[seat]?.name).filter(Boolean);
  if (names.length) globalThis.GameAudio?.win(names,{round:state.started,delay:dominoLandingDelay()});
}

function clearTileArrival() {
  const move = tileArrival;
  if (!move) return;
  tileArrival = null;
  els.board.classList.remove("rack-arrival");
  move.flight?.cancel();
  move.halo?.cancel();
  const piece = els.boardArt.querySelector(".arriving-domino");
  piece?.querySelector(".arrival-ring")?.remove();
  piece?.classList.remove("arriving-domino");
  els.playersList.children[move.seat]?.classList.remove("played-from");
  if (move.origin && state.started && state.needsHandoff) renderHandoff();
  if (state.rematchAvailable || state.quitBy || state.roundResult || state.roundPending) {
    renderRematch();
  }
}

function animateTileArrival(scene, tile) {
  const move = tileArrival;
  if (!move) return;
  const elapsed = performance.now() - move.start;
  const piece = els.boardArt.querySelector(".arriving-domino");
  if (!tile || !piece || elapsed >= move.duration || !els.board.clientWidth) {
    clearTileArrival();
    return;
  }
  // The board can redraw while a finger is choosing an end. Resume the same
  // flight at its elapsed time and use the newly measured landing position.
  move.flight?.cancel();
  move.halo?.cancel();
  if (!move.reduced) {
    const board = els.board.getBoundingClientRect();
    let sx, sy, pose;
    if (move.origin) {
      const o = move.origin, horizontal = tile.width > tile.height, firstOnTop = tile.first === o.left;
      sx = o.x - board.left; sy = o.y - board.top;
      const angle = horizontal ? (firstOnTop ? 90 : -90) : firstOnTop ? 0 : 180;
      const scaleX = (horizontal ? o.height : o.width) / (tile.width * scene.scale);
      const scaleY = (horizontal ? o.width : o.height) / (tile.height * scene.scale);
      pose = `rotate(${angle}deg) scale(${scaleX}, ${scaleY})`;
    } else {
      const row = els.playersList.children[move.seat].getBoundingClientRect();
      const bound = (p, size, pad) => Math.max(pad, Math.min(size - pad, p));
      sx = bound(row.left + row.width / 2 - board.left, board.width, tile.width * scene.scale / 2 + 4);
      sy = bound(row.top + row.height / 2 - board.top, board.height, tile.height * scene.scale / 2 + 4);
      pose = `rotate(${sx < scene.offsetX + tile.cx * scene.scale ? -8 : 8}deg) scale(.94)`;
    }
    const dx = (sx - scene.offsetX) / scene.scale - tile.cx, dy = (sy - scene.offsetY) / scene.scale - tile.cy;
    move.flight = piece.animate([
      { transform: `translate(${dx}px, ${dy}px) ${pose}`, easing: "cubic-bezier(.24,.62,.28,1)" },
      { transform: "none", offset: 0.72 }, { transform: "none" },
    ], move.duration);
    move.flight.currentTime = elapsed;
  }
  const halo = piece.querySelector(".arrival-ring").animate(move.reduced
    ? [{opacity: 1}, {opacity: 1, offset: .6}, {opacity: 0}]
    : [{opacity: 0}, {opacity: 0, offset: .45}, {opacity: 1, offset: .72}, {opacity: 0}], move.duration);
  move.halo = halo;
  halo.currentTime = elapsed;
  halo.onfinish = () => { if (tileArrival === move && move.halo === halo) clearTileArrival(); };
}

function renderBoard(moves = selectedMoves(tileDrag?.ghost ? tileDrag.tileId : state.selectedId)) {
  const board = state.board;
  const w = els.board.clientWidth || 620, h = els.board.clientHeight || 360;
  const ends = {};
  els.boardTargets.innerHTML = "";
  els.emptyBoard.classList.toggle("hidden", Boolean(board.spinner) || moves.length > 0);
  if (!board.spinner) {
    clearTileArrival();
    els.boardArt.innerHTML = "";
    els.openingHint.textContent = state.round === 1 ? "The highest double opens the round." : "Any tile can open this round.";
    ends.right = { x: w / 2, y: h / 2 };
  } else {
    if (boardLayoutCache?.board !== board || boardLayoutCache.w !== w || boardLayoutCache.h !== h) {
      const sameTable = boardLayoutCache?.board.spinner === board.spinner
        && Math.abs(boardLayoutCache.w - w) < 36 && Math.abs(boardLayoutCache.h - h) < 80;
      boardLayoutCache = { board, w, h, scene: layoutBoard(board, w, h, sameTable ? boardLayoutCache.scene.route : null) };
    }
    const { scene } = boardLayoutCache;
    Object.assign(ends, scene.ends);
    const scoring = showScoringEnds ? scoringFaces(board) : [];
    const lines = moves.map(({ side }) => ends[side]).filter(Boolean).map(p =>
      `<path d="M${p.fromX} ${p.fromY}L${p.x} ${p.y}" stroke="#ffe28b" stroke-width="2" stroke-dasharray="3 2"/>`).join("");
    const arriving = tileArrival && scene.tiles.find(t => t.side === tileArrival.side && t.index === tileArrival.index);
    const settled = arriving ? scene.tiles.filter(t => t !== arriving) : scene.tiles;
    els.boardArt.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Played dominos"
      viewBox="0 0 ${w} ${h}" fill="#19201c">${lines}<g transform="translate(${scene.offsetX} ${scene.offsetY}) scale(${scene.scale})">
      ${settled.map(t => boardTileMarkup(t, scoring)).join("")}${arriving ? boardTileMarkup(arriving, scoring, true) : ""}</g></svg>`;
    animateTileArrival(scene, arriving);
  }
  for (const { side, points, label, tileId } of moves) {
    const end = ends[side];
    if (!end) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "board-end";
    button.dataset.side = side;
    button.style.left = end.x + "px";
    button.style.top = end.y + "px";
    button.setAttribute("aria-label", label + " on the board");
    button.title = label;
    button.textContent = points ? "+" + points : board.spinner ? "+" : "Open";
    button.addEventListener("click", () => playSelectedEnd(side, tileId));
    els.boardTargets.append(button);
  }
  if (tileDrag?.ghost) markDropTarget(tileDrag);
}

function renderSpinnerChoice() {
  const choosing = !state.needsHandoff && needsSpinnerChoice();
  els.boardActions.classList.toggle("hidden", choosing);
  els.spinnerChoice.classList.toggle("hidden", !choosing);
  els.spinnerOptions.innerHTML = "";
  if (!choosing) return;
  const board = state.board, waiting = waitingOnline();
  els.spinnerQuestion.textContent = waiting ? `Waiting for ${currentPlayer().name} to identify the spinner` : "Which double was played first?";
  for (const { side, index, tile } of legacySpinners(board)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "end-btn";
    button.textContent = `${tile.left}|${tile.right}`;
    button.setAttribute("aria-label", `Use ${button.textContent} as the spinner`);
    button.disabled = waiting;
    button.addEventListener("click", () => {
      if (state.board !== board || waitingOnline() || state.needsHandoff || !needsSpinnerChoice()) return;
      state.board = centerOnDouble(board, side, index);
      state.selectedId = null;
      render(`${tile.left}|${tile.right} is the spinner.`);
    });
    els.spinnerOptions.append(button);
  }
}

function renderHand() {
  if (!state.started) {
    renderedRack = null;
    els.hand.innerHTML = state.players.length
      ? '<div class="message">Start a new table when you are ready for a rematch.</div>'
      : '<div class="message">Sign in every player to start the table.</div>';
    return;
  }
  if (state.needsHandoff) {
    renderedRack = null;
    els.hand.innerHTML = '<div class="message">Hand hidden until the next player is ready.</div>';
    return;
  }

  const handOwner = state.computerGame ? state.players[0]
    : state.online.roomCode && state.sessionPlayer ? state.players[onlineSeat()] : currentPlayer();
  const hand = handOwner?.hand;
  if (!hand || renderedRack !== hand) {
    els.hand.innerHTML = "";
    renderedRack = hand || null;
  }
  if (!hand) return;
  // Keep tiles in place across opponent turns, including in a scrolled rack.
  const buttons = new Map([...els.hand.children].map(b => [b.dataset.tileId, b]));
  const ids = new Set(hand.map(t => t.id));
  for (const [id, button] of buttons) if (!ids.has(id)) button.remove();
  hand.forEach((tile, i) => {
    const playable = !state.roundPending && !isComputerTurn() && !waitingOnline() && canPlay(tile);
    const selected = tile.id === state.selectedId;
    let tileEl = buttons.get(tile.id);
    if (!tileEl) {
      tileEl = dominoElement(tile);
      tileEl.dataset.tileId = tile.id;
      tileEl.addEventListener("click", () => selectTile(tile));
      tileEl.addEventListener("pointerdown", event => beginTileGesture(event, tileEl, tile.id));
    }
    tileEl.className = `domino ${playable ? "selectable" : "muted"}${selected ? " selected" : ""}`;
    tileEl.setAttribute("aria-pressed", String(selected));
    tileEl.disabled = !playable;
    tileEl.draggable = playable;
    if (els.hand.children[i] !== tileEl) {
      els.hand.insertBefore(tileEl, els.hand.children[i] || null);
    }
  });
  updateHandScroll();
}

function selectedMoves(tileId = state.selectedId) {
  if (!state.started || state.needsHandoff || state.roundPending || isComputerTurn() || waitingOnline()) return [];
  const selected = currentPlayer()?.hand.find((tile) => tile.id === tileId);
  if (!selected) return [];
  const opening = !state.board.spinner;
  return (opening ? ["right"] : playableSides()).filter(side => canPlay(selected, side)).map(side => {
    const points = boardScore(boardAfterPlay(selected, side));
    const action = opening ? "Open round" : `Play ${side}`;
    return { side, points, tileId: selected.id, label: points ? `${action} for ${points} points` : action };
  });
}

function playSelectedEnd(side, tileId = state.selectedId) {
  if (state.selectedId === tileId) playHandEnd(tileId, side);
}

function handOrigin(tileId, drag) {
  const source = drag?.ghost || [...els.hand.children].find(b => b.dataset.tileId === tileId);
  const rect = source?.getBoundingClientRect?.();
  if (!rect?.width || !rect.height) return null;
  const tile = currentPlayer().hand.find(t => t.id === tileId);
  let x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  if (!drag) {
    // A selected tile may have scrolled out of the rack before the end was tapped.
    const rack = els.hand.getBoundingClientRect();
    x = Math.max(rack.left, Math.min(rack.right, x));
    y = Math.max(rack.top, Math.min(rack.bottom, y));
  }
  return { x, y, width:rect.width, height:rect.height, left:tile.left, right:tile.right, dropped:Boolean(drag) };
}

function playHandEnd(tileId, side, drag = null) {
  if (heldDrop || !selectedMoves(tileId).some(move => move.side === side)) return false;
  const reply = playTile(tileId, side, handOrigin(tileId, drag));
  if (reply && drag) {
    // Leave the lifted tile at the release point until the private table answers.
    heldDrop = drag;
    reply.finally(() => { if (heldDrop === drag) clearHeldDrop(); });
  }
  return true;
}

function renderActions(moves = selectedMoves()) {
  els.boardWrap.classList.toggle("has-moves", moves.length > 0);
  els.boardWrap.classList.toggle("choosing-spinner", needsSpinnerChoice());
  els.drawBtn.classList.toggle("hidden", state.roundPending);
  els.passBtn.classList.toggle("hidden", state.roundPending);
  const noGame = !state.started || state.needsHandoff || state.roundPending || isComputerTurn() || waitingOnline() || needsSpinnerChoice();
  const playerCanPlay = currentPlayer() ? hasPlayable(currentPlayer()) : false;
  els.drawBtn.disabled = noGame || playerCanPlay || state.boneyard.length === 0;
  els.passBtn.disabled = noGame || playerCanPlay || state.boneyard.length > 0;
  for (const side of tableSides) {
    const button = els[`${side}EndBtn`];
    const move = moves.find(m => m.side === side);
    button.disabled = !move;
    button.hidden = !move;
    button.textContent = !state.board.spinner && move ? "Open" : side[0].toUpperCase() + side.slice(1);
    button.dataset.points = move?.points ? `+${move.points}` : "";
    button.setAttribute("aria-label", move?.label || `Play ${side}`);
  }
}

function renderHandoff() {
  const ready = state.started && state.needsHandoff && !tileArrival?.origin;
  els.handoffOverlay.classList.toggle("hidden", !ready);
  els.handoffName.textContent = currentPlayer()?.name || "Next player";
  els.handoffError.textContent = "";
  if (ready) {
    els.handoffPassword.value = "";
    window.setTimeout(() => els.handoffPassword.focus(), 0);
  }
}

function renderChallenge() {
  els.challengeOverlay.classList.toggle("hidden", !state.challenge);
  els.challengePlayers.innerHTML = "";
  if (!state.challenge) return;

  const challenger = state.challenge.roster[0];
  const next = state.challenge.roster[state.challenge.nextIndex];
  els.challengeTitle.textContent = `${challenger.name} challenged you to ${shelfGameNames.dominoes}`;
  state.challenge.roster.forEach((player, index) => {
    const row = document.createElement("div");
    row.className = "challenge-row";
    const name = document.createElement("strong");
    name.textContent = player.name;
    const status = document.createElement("span");
    status.textContent = state.challenge.accepted[index] ? "Accepted" : "Pending";
    row.append(name, status);
    els.challengePlayers.append(row);
  });
  els.acceptChallengeBtn.textContent = next ? `${next.name} accepts` : "Start game";
}

function closeResultDialog() {
  if (els.rematchOverlay.open) els.rematchOverlay.close();
  els.rematchOverlay.classList.add("hidden");
  els.resultDetails.hidden = true;
  els.resultHands.innerHTML = "";
  displayedResultId = null;
  els.finalReviewError.hidden=true;
}

function acknowledgeDominoResult() {
  if(club?.match)return club.acknowledgeResult();
  if(currentDeviceResultId && state.sessionPlayer) {
    const key=deviceSeenKey(currentDeviceResultId);
    seenDeviceResults.add(key);
    try {localStorage.setItem(key,"1");} catch { /* Still acknowledged for this session. */ }
  }
  return true;
}

async function finishResult(replay=false,leave=resetToSetup) {
  if(!els.rematchOverlay.open || finishingResult)return;
  if(state.started) {if(!replay)leave();return;}
  if(!state.rematchAvailable && !state.quitBy || replay && (state.quitBy||archiveRematchBlocked()))return;
  dismissNextTurn();
  finishingResult=true;
  els.newSetupBtn.disabled=els.rematchBtn.disabled=true;
  if(els.resultShelfBtn)els.resultShelfBtn.disabled=true;
  els.finalReviewError.hidden=true;
  try {
    const acknowledged=acknowledgeDominoResult();
    if(acknowledged!==true && !await acknowledged)return;
    els.rematchBtn.disabled=false;
    if(replay)await startRematch();
    else leave();
  } catch(error) {
    els.finalReviewError.textContent=error.message;els.finalReviewError.hidden=false;
  } finally {
    finishingResult=false;els.newSetupBtn.disabled=els.rematchBtn.disabled=false;
    if(els.resultShelfBtn)els.resultShelfBtn.disabled=false;
  }
}

function renderRematch() {
  if (els.quitDialog.open) {
    if (state.started) return;
    els.quitDialog.close();
  }
  const final = state.rematchAvailable || !!state.quitBy;
  const round = final ? state.round : state.round - 1;
  const result = state.roundResult?.round === round ? state.roundResult : null;
  const review = state.started && (state.roundPending || result) && reviewedResultId !== (result?.id || String(round));
  els.nextRoundBtn.disabled = !review;
  if ((!final && !review) || (tileArrival && !els.rematchOverlay.open)) {
    closeResultDialog();
    return;
  }
  const winner = result ? result.hands[result.winner] : final && [...state.players].sort((a,b) => b.score-a.score)[0];
  els.resultRound.textContent = final ? `Table complete · Round ${round}` : `Round ${round} complete`;
  els.rematchTitle.textContent = final ? (winner ? `${winner.name} wins` : "Game over")
    : !result ? "Round complete" : result.ending === "blocked" ? `${winner.name} wins the blocked round` : `${winner.name} went out`;
  els.resultDetails.hidden = !result;
  const timeout=final && state.turnForfeit;
  els.timeoutReason.hidden=!timeout && !state.quitBy;
  if (timeout) {
    const names=state.players.filter((_,i)=>i!==timeout.loser).map(p=>p.name);
    els.rematchTitle.textContent=names.length===1 ? names[0]+" wins on time" : new Intl.ListFormat(undefined,{style:"long",type:"conjunction"}).format(names)+" share the win";
    els.timeoutReason.textContent=state.players[timeout.loser].name+" resigned after 72 hours without a move. No points were added.";
  }
  if(state.quitBy) {
    els.rematchTitle.textContent=state.quitBy===state.sessionPlayer?.name?"You quit the game":state.quitBy+" quit the game";
    els.timeoutReason.textContent="The game ended without a winner. No extra points were awarded.";
  }
  els.finalScores.hidden=!final;
  if(final){
    els.finalScoreList.replaceChildren();
    for(const p of state.players){
      const row=document.createElement("div"),name=document.createElement("dt"),score=document.createElement("dd");
      name.textContent=p.name;score.textContent=String(p.score);row.append(name,score);els.finalScoreList.append(row);
    }
    const last=state.lastPlay;
    els.finalMove.hidden=!last;
    if(last)els.finalMove.textContent=`Last play: ${last.name} played ${last.left}|${last.right}${last.points?" (+"+last.points+")":""}.`;
  }
  if (!result || result.id !== displayedResultId) els.resultHands.innerHTML = "";
  // Room updates can arrive while someone is reading. Leave the revealed racks in place.
  if (result && result.id !== displayedResultId) {
    const added = result.playPoints + result.bonus;
    const pips = result.hands.reduce((sum, hand, seat) => seat === result.winner ? sum
      : sum + (hand.tiles || []).reduce((total, tile) => total + tileValue(tile), 0), 0);
    els.resultPlayRow.hidden = result.ending === "blocked";
    els.resultPlay.textContent = `+${result.playPoints}`;
    els.resultBonusRow.hidden = result.ending === "target";
    els.resultBonusLabel.textContent = `Hand bonus (${pips} ${pips === 1 ? "pip" : "pips"}, rounded)`;
    els.resultBonus.textContent = `+${result.bonus}`;
    els.resultAdded.textContent = `+${added}`;
    els.resultScore.textContent = `${winner.name}'s match score: ${result.score - added} to ${result.score}`;
    result.hands.forEach((hand, seat) => {
      const row = document.createElement("div"), name = document.createElement("strong"), rack = document.createElement("div");
      row.className = "result-hand";
      const mine = state.computerGame ? seat === 0 : state.online.roomCode && state.sessionPlayer
        && accountKey(hand.name) === accountKey(state.sessionPlayer.name);
      name.textContent = hand.name + (mine ? " (you)" : "");
      rack.className = "result-rack";
      for (const tile of hand.tiles || []) {
        const face = dominoElement(tile, false);
        face.className = "domino result-tile";
        rack.append(face);
      }
      if (!hand.tiles?.length) rack.textContent = "No tiles left";
      row.append(name, rack);
      els.resultHands.append(row);
    });
  }
  displayedResultId = result?.id ?? null;
  els.newSetupBtn.textContent = final ? "Done" : "Save and leave";
  els.resultQuitBtn.hidden = final;
  els.nextRoundBtn.textContent = state.online.roomCode ? "Continue" : "Deal next round";
  els.nextRoundBtn.classList.toggle("hidden", final);
  els.rematchBtn.classList.toggle("hidden", !state.rematchAvailable || archiveRematchBlocked());
  els.rematchOverlay.classList.remove("hidden");
  closeTableDetails();
  placeTurnHistory(els.resultHistorySlot, round, !els.rematchOverlay.open);
  if (!els.rematchOverlay.open) els.rematchOverlay.showModal();
  placeNextTurnOffer();
}

function renderCredentials() {
  const count = Number(els.playerCount.value);
  const accounts = Object.values(readAccounts());
  const currentRows = [...els.playerCredentials.querySelectorAll(".credential-row")].map((row) => ({
    mode: row.querySelector("[data-field='mode']").value,
    name: row.querySelector("[data-field='name']").value,
    password: row.querySelector("[data-field='password']").value,
    email: row.querySelector("[data-field='email']").value,
  }));
  els.playerCredentials.innerHTML = "";

  for (let index = 0; index < count; index += 1) {
    const saved = accounts[index];
    const current = currentRows[index];
    const session = index === 0 ? state.sessionPlayer : null;
    const row = document.createElement("div");
    row.className = "credential-row";

    const title = document.createElement("div");
    title.className = "credential-title";
    title.textContent = `Player ${index + 1}`;

    const modeInput = document.createElement("select");
    modeInput.dataset.field = "mode";
    modeInput.innerHTML = `
      <option value="signin">Sign in</option>
      <option value="signup">Sign up</option>
    `;
    modeInput.value = current?.mode || (session || saved ? "signin" : "signup");

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = "Login name";
    nameInput.autocomplete = "username";
    nameInput.dataset.field = "name";
    nameInput.value = current?.name || session?.name || saved?.name || "";

    const passwordInput = document.createElement("input");
    passwordInput.type = "password";
    passwordInput.placeholder = "Password";
    passwordInput.autocomplete = "current-password";
    passwordInput.dataset.field = "password";
    passwordInput.value = current?.password || "";

    const emailInput = document.createElement("input");
    emailInput.type = "email";
    emailInput.placeholder = "Recovery email";
    emailInput.autocomplete = "email";
    emailInput.dataset.field = "email";
    emailInput.value = current?.email || (modeInput.value === "signup" ? saved?.email || "" : "");

    const resetButton = document.createElement("button");
    resetButton.type = "button";
    resetButton.className = "reset-btn";
    resetButton.textContent = "Forgot?";
    resetButton.addEventListener("click", () => requestPasswordReset(row));

    const syncMode = () => {
      const isSignup = modeInput.value === "signup";
      emailInput.classList.toggle("hidden", !isSignup);
      resetButton.classList.toggle("hidden", isSignup);
    };
    modeInput.addEventListener("change", syncMode);
    syncMode();

    row.append(title, modeInput, nameInput, passwordInput, emailInput, resetButton);
    els.playerCredentials.append(row);
  }
}

function renderSignedInSeat() {
  if (!els.signedInSeat) return;
  const playerName = state.sessionPlayer?.name || "Player 1";
  const seatCount = Number(els.playerCount.value);
  els.signedInSeat.innerHTML = "";
  const name = document.createElement("strong");
  name.textContent = playerName;
  const seats = document.createElement("span");
  const label = state.computerGame ? "computer opponent" : "open seat";
  seats.textContent = `${seatCount - 1} ${label}${seatCount === 2 ? "" : "s"}`;
  els.signedInSeat.append(name, seats);
}

function selectTile(tile) {
  if (!state.started || state.roundPending || isComputerTurn() || waitingOnline() || !canPlay(tile)) return;
  state.selectedId = state.selectedId === tile.id ? null : tile.id;
  render(state.selectedId ? `${currentPlayer().name}, choose an end for ${tile.left}|${tile.right}.` : "", false);
}

function handScrollAxis() {
  if (els.hand.scrollWidth > els.hand.clientWidth + 1) return "x";
  if (els.hand.scrollHeight > els.hand.clientHeight + 1) return "y";
  return null;
}

function updateHandScroll() {
  const scrolls = Boolean(handScrollAxis());
  els.hand.classList.toggle("hand-scrolls", scrolls);
  els.hand.tabIndex = scrolls ? 0 : -1;
}

function beginTileGesture(event, source, tileId) {
  if (tileDrag || heldDrop || event.isPrimary === false || event.button !== 0 || source.disabled) return;
  source.draggable = event.pointerType === "mouse";
  const drag = trackHandTile(source, tileId, event, event.pointerType, event.pointerId);
  if (drag?.type === "touch") {
    drag.hold = window.setTimeout(() => {
      if (tileDrag === drag && !drag.scrolling && currentDrag(drag)) liftHandTile(drag);
    }, 250);
  }
}

function trackHandTile(source, tileId, event, type, id) {
  const moves = selectedMoves(tileId);
  if (!moves.length) return null;
  return tileDrag = { id, type, source, tileId, moves,
    board: state.board, player: currentPlayer(), axis: handScrollAxis(),
    scrollLeft: els.hand.scrollLeft, scrollTop: els.hand.scrollTop,
    startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, ghost: null };
}

const ghostGap = 8;
const currentDrag = drag => drag.player === currentPlayer() && drag.board === state.board && !drag.source.disabled;

function clearTileHold(drag) {
  if (drag.hold != null) window.clearTimeout(drag.hold);
  drag.hold = null;
}

function liftHandTile(drag) {
  clearTileHold(drag);
  if (!drag.ghost) {
    const ghost = document.createElement("div");
    ghost.className = "domino drag-ghost";
    ghost.setAttribute("aria-hidden", "true");
    ghost.innerHTML = drag.source.innerHTML;
    document.body.append(ghost);
    drag.ghost = ghost;
  }
  if (drag.native) {
    // The browser draws the desktop drag image. Keep its measured twin for the landing animation.
    const rect = drag.source.getBoundingClientRect();
    drag.ghost.style.width = rect.width + "px";
    drag.ghost.style.height = rect.height + "px";
    drag.ghost.classList.add("native-preview");
    drag.source.classList.remove("drag-origin");
  } else {
    try { drag.source.setPointerCapture(drag.id); } catch { /* Window listeners still track this pointer. */ }
    drag.source.classList.add("drag-origin");
  }
  drag.lift = drag.type === "touch" ? drag.ghost.offsetHeight / 2 + ghostGap : 0;
  document.body.classList.add("dragging-domino");
  renderActions(drag.moves);
  renderBoard(drag.moves);
}

function boardDropSide(drag) {
  const rect = els.board.getBoundingClientRect();
  const sides = drag.moves.map(m => m.side);
  let x = drag.x - rect.left, y = drag.y - rect.top;
  if (x < 0 || x > rect.width || y < 0 || y > rect.height) {
    // Pointer capture reports the rack tile as the event target even while dragging over a control.
    const under = document.elementFromPoint?.(drag.x, drag.y);
    const button = under?.closest("button");
    if (button) return sides.find(s => els[s + "EndBtn"] === button) ?? null;
    if (!under || under.closest(".hand-zone")) return null;
    if (under.closest(".board-wrap")) {
      x = Math.max(0, Math.min(rect.width, x));
      y = Math.max(0, Math.min(rect.height, y));
    }
  }
  return dropSideAt(state.board, boardLayoutCache?.scene, sides, x, y, rect.width, rect.height,
    { lift: drag.lift, previous: drag.side });
}

function markDropTarget(drag) {
  drag.side = boardDropSide(drag);
  for (const button of els.boardTargets.children) {
    button.classList.toggle("drop-ready", button.dataset.side === drag.side);
  }
  drag.ghost.classList.toggle("over-end", Boolean(drag.side));
  const lift = drag.native ? "-50%" : drag.type === "touch" || drag.side ? `calc(-100% - ${ghostGap}px)` : "-65%";
  drag.ghost.style.transform = `translate3d(${drag.x}px, ${drag.y}px, 0) translate(-50%, ${lift})`;
}

function moveTileGesture(event) {
  const drag = tileDrag;
  if (!drag || drag.native || event.pointerId !== drag.id) return;
  if ((drag.type !== "touch" && !event.buttons) || !currentDrag(drag)) return endTileGesture();
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (!drag.ghost) {
    const dx = Math.abs(drag.x - drag.startX), dy = Math.abs(drag.y - drag.startY);
    if (!drag.scrolling && Math.hypot(dx, dy) < (drag.type === "touch" ? 9 : 5)) return;
    // A deliberate swipe scrolls the rack. A diagonal pull or a held tile belongs to the board.
    if (drag.scrolling || (drag.type === "touch" && (drag.axis === "x" && dx > dy * 1.5 || drag.axis === "y" && dy > dx * 1.5))) {
      clearTileHold(drag);
      drag.scrolling = true;
      els.hand.classList.add("hand-scrubbing");
      if (drag.axis === "x") els.hand.scrollLeft = drag.scrollLeft + drag.startX - drag.x;
      else els.hand.scrollTop = drag.scrollTop + drag.startY - drag.y;
    } else liftHandTile(drag);
  } else {
    markDropTarget(drag);
  }
  if (event.cancelable) event.preventDefault();
}

function clearHeldDrop() {
  if (!heldDrop) return;
  heldDrop.ghost.remove();
  heldDrop.source.classList.remove("drag-origin");
  heldDrop = null;
}

function endTileGesture(redraw = true, blockClick = true) {
  const drag = tileDrag;
  if (!drag) return;
  tileDrag = null;
  clearTileHold(drag);
  if (drag.scrolling) els.hand.classList.remove("hand-scrubbing");
  if (blockClick) ignoreDragClick = true;
  if (!drag.ghost) return;
  if (heldDrop !== drag) {
    drag.ghost.remove();
    drag.source.classList.remove("drag-origin");
  }
  document.body.classList.remove("dragging-domino");
  if (drag.id != null && drag.source.hasPointerCapture?.(drag.id)) drag.source.releasePointerCapture(drag.id);
  if (redraw) {
    const moves = selectedMoves();
    renderBoard(moves);
    renderActions(moves);
  }
}

function releaseTileGesture(event) {
  const drag = tileDrag;
  if (!drag || drag.native || drag.id !== event.pointerId) return;
  if (!drag.ghost) {
    const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    endTileGesture(false, drag.scrolling || moved >= (drag.type === "touch" ? 9 : 5));
    return;
  }
  finishTileDrop(drag, event);
}

function finishTileDrop(drag, event) {
  drag.x = event.clientX;
  drag.y = event.clientY;
  markDropTarget(drag);
  drag.ghost.classList.remove("native-preview");
  const played = currentDrag(drag) && drag.side && playHandEnd(drag.tileId, drag.side, drag);
  endTileGesture(!played || heldDrop === drag);
}

els.hand.addEventListener("dragstart", event => {
  const source = event.target.closest?.("[data-tile-id]");
  if (!source || !event.dataTransfer || !source.draggable || source.disabled || heldDrop ||
      (tileDrag && (tileDrag.source !== source || tileDrag.type !== "mouse"))) { event.preventDefault(); return; }
  const drag = tileDrag || trackHandTile(source, source.dataset.tileId, event, "mouse", null);
  if (!drag || !currentDrag(drag)) { event.preventDefault(); return; }
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("application/x-kevins-games-domino", drag.tileId);
  const rect = source.getBoundingClientRect();
  event.dataTransfer.setDragImage?.(source, rect.width / 2, rect.height / 2);
  drag.native = true;
  liftHandTile(drag);
});
window.addEventListener?.("dragover", event => {
  const drag = tileDrag;
  if (!drag?.native || !event.dataTransfer) return;
  if (!currentDrag(drag)) return endTileGesture();
  drag.x = event.clientX; drag.y = event.clientY;
  markDropTarget(drag);
  event.dataTransfer.dropEffect = drag.side ? "move" : "none";
  if (drag.side) event.preventDefault();
});
window.addEventListener?.("drop", event => {
  if (!tileDrag?.native) return;
  event.preventDefault();
  finishTileDrop(tileDrag, event);
});
els.hand.addEventListener("dragend", () => { if (tileDrag?.native) endTileGesture(); });
els.hand.addEventListener("contextmenu", event => { if (tileDrag?.type === "touch") event.preventDefault(); });

function dominoElement(tile, interactive = true) {
  const el = document.createElement(interactive ? "button" : "div");
  if (interactive) el.type = "button";
  else el.setAttribute("role", "img");
  el.setAttribute("aria-label", `Domino ${tile.left} ${tile.right}`);
  el.innerHTML = `
    ${halfMarkup(tile.left)}
    <div class="divider"></div>
    ${halfMarkup(tile.right)}
  `;
  return el;
}

function halfMarkup(value) {
  return `<div class="half">${pipMap[value].map((pos) => `<span class="pip ${pos}"></span>`).join("")}</div>`;
}

els.authMode.addEventListener("change", syncAuthMode);
els.authSubmitBtn.addEventListener("click", authenticateAppPlayer);
els.authPassword.addEventListener("keydown", (event) => {
  if (event.key === "Enter") els.authSubmitBtn.click();
});
els.chooseDominoesBtn.addEventListener("click", chooseDominoes);
document.querySelector("#chooseSolitaireBtn")?.addEventListener("click",chooseSolitaire);
els.stayAtTable.addEventListener("click",dismissNextTurn);
els.switchTable.addEventListener("click",switchToNextTurn);
document.querySelector("#nextTurnShelfBtn")?.addEventListener("click",()=>{
  if (!els.nextTurnDialog.open || !nextTurnOffer) return;
  if (nextTurnOffer.source.kind==="dominoes") dominoToShelf();
  else showLobby();
});
els.nextTurnDialog.addEventListener("cancel",event=>{event.preventDefault();dismissNextTurn();});
els.showAppQrBtn.addEventListener("click", showAppQRCode);
for(const [selector,kind] of [["#chooseCheckersBtn","checkers"],["#chooseChessBtn","chess"],["#chooseFourBtn","connectfour"],["#chooseFleetBtn","fleethunt"],["#chooseGinBtn","ginrummy"],["#chooseBackgammonBtn","backgammon"],["#chooseR500Btn","rummy500"],["#chooseMidnightBtn","midnight"],["#chooseSpadesBtn","spades"],["#chooseFarkleBtn","farkle"],["#chooseWordWeaveBtn","wordweave"],["#chooseHighFiveBtn","highfive"],["#chooseWildLadderBtn","wildladder"],["#chooseColorSwitchBtn","colorswitch"]])
  document.querySelector(selector)?.addEventListener("click",()=>chooseBoardGame(kind));
els.myTurnShelf.addEventListener("toggle",()=>{
  if(els.myTurnShelf.open && shelfVisible()){renderMyTurns();if(club?.user)club.refresh();}
});
els.hubInviteQrBtn?.addEventListener("click", showAppQRCode);
els.continueGameBtn.addEventListener("click", () => continueSavedGame());
window.addEventListener?.("storage", (event) => {
  if (event.key === accountStorageKey || event.key === null) checkDeviceLogin();
  if (state.started && !club?.user && event.key === currentSaveKey() && event.oldValue && event.newValue === null) {
    returnAfterQuit("This game ended in another tab.");
    return;
  }
  if (state.started && !state.online.roomCode && event.key===currentSaveKey() && event.newValue) {
    const saved=readSavedGame(event.key);
    if (saved?.turnForfeit && (saved.tableId||saved.roomCode)===state.tableId) { continueSavedGame(event.key);return; }
  }
  if (state.sessionPlayer && !els.gameHub.classList.contains("hidden")) renderGameHub();
  if (shelfVisible()) renderMyTurns();
});
window.addEventListener?.("pageshow", checkDeviceLogin);
els.startNewGameBtn.addEventListener("click", () => showNewGameSetup());
els.computerGameBtn.addEventListener("click", openComputerMatch);
els.cancelSetupBtn.addEventListener("click", resetToSetup);
els.leaveComputerBtn.addEventListener("click", resetToSetup);
els.tableDetailsBtn.addEventListener("click", openTableDetails);
els.turnHistory.addEventListener("toggle", renderTurnHistory);
els.historyRound.addEventListener("change", renderTurnHistory);
els.tableDialog.addEventListener("close", restoreRoomPanel);
els.tableLeaveBtn.addEventListener("click", resetToSetup);
for (const button of [els.dominoQuitBtn, els.tableQuitBtn, els.resultQuitBtn, els.handoffQuitBtn]) button?.addEventListener("click", requestQuitGame);
els.keepPlayingBtn.addEventListener("click", () => els.quitDialog.close());
els.confirmQuitBtn.addEventListener("click", confirmQuitGame);
els.quitDialog.addEventListener("cancel", event => { if (els.confirmQuitBtn.disabled) event.preventDefault(); });
els.quitDialog.addEventListener("close", () => {
  if (!state.started || els.quitDialog.open) return;
  renderRematch();
  if (isComputerTurn() && computerTimer === null) computerTimer = window.setTimeout(takeComputerTurn, 650);
});
els.backToShelfBtn.addEventListener("click", dominoToShelf);
for (const button of document.querySelectorAll("[data-domino-shelf]")) button.addEventListener("click",dominoToShelf);
els.gameHistoryBtn.addEventListener("click",showGameHistory);
els.gameHistoryDialog.addEventListener("close",()=>{
  if(state.gameChosen && !els.gameHub.classList.contains("hidden"))renderGameHub();
});
els.retryHistoryBtn.addEventListener("click",showGameHistory);
els.signOutBtn.addEventListener("click", signOut);
els.newGameBtn.addEventListener("click", startPlatformGame);
els.createOnlineRoomBtn.addEventListener("click", createOnlineRoom);
els.joinOnlineRoomBtn.addEventListener("click", joinOnlineRoom);
els.copyOnlineLinkBtn.addEventListener("click", copyOnlineLink);
els.showInviteQrBtn.addEventListener("click", showInviteQRCode);
els.shareLinkBtn.addEventListener("click", shareDisplayedLink);
els.closeQrBtn.addEventListener("click", () => els.qrOverlay.close());
els.playerCount.addEventListener("change", () => {
  renderSignedInSeat();
  club?.setup();
  if (els.playerCredentials.children.length) renderCredentials();
});
els.drawBtn.addEventListener("click", drawTile);
els.passBtn.addEventListener("click", passTurn);
els.nextRoundBtn.addEventListener("click", () => {
  if (!state.started || !els.rematchOverlay.open) return;
  dismissNextTurn();
  globalThis.GameAudio?.stop();
  reviewedResultId = state.roundResult?.id || String(state.round - 1);
  if (club?.match) {
    if (state.roundPending) { reviewedResultId=null; return club.move({type:"next"}); }
    club.review(reviewedResultId); renderRematch(); return;
  }
  if (state.roundPending && (!state.online.roomCode || (dealTimer === null && onlineSeat() === state.current))) startRound();
  else {
    saveCurrentGame();
    renderRematch();
  }
});
els.rematchOverlay.addEventListener("cancel", event => event.preventDefault());
window.addEventListener?.("pointerdown", event => {
  ignoreDragClick = false;
  if (tileDrag && tileDrag.id !== event.pointerId) endTileGesture();
}, true);
window.addEventListener?.("pointermove", moveTileGesture, { passive: false });
window.addEventListener?.("pointerup", releaseTileGesture);
const cancelPointer = event => { if (!tileDrag?.native && tileDrag?.id === event.pointerId) endTileGesture(); };
window.addEventListener?.("pointercancel", cancelPointer);
els.hand.addEventListener("lostpointercapture", cancelPointer);
window.addEventListener?.("blur", () => endTileGesture());
document.addEventListener?.("visibilitychange", () => {
  if (document.hidden) { clearTileArrival(); endTileGesture(); clearHeldDrop(); }
  else { checkDeviceLogin();checkDeviceTimeout();if (!els.gameHub.classList.contains("hidden")) renderGameHub();
    if (shelfVisible()) renderMyTurns(); }
});
window.addEventListener?.("keydown", event => {
  if (event.key === "Escape" && tileDrag) { event.preventDefault(); endTileGesture(); }
});
window.addEventListener?.("click", event => {
  if (ignoreDragClick && event.detail > 0) {
    ignoreDragClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);
for (const side of tableSides) els[side + "EndBtn"].addEventListener("click", () => playSelectedEnd(side));
els.scoreToggle.addEventListener("click", () => {
  if (!state.board.spinner) return;
  showScoringEnds = !showScoringEnds;
  renderBoardScore();
  renderBoard();
});
if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(() => { if (state.started && els.board.clientWidth) renderBoard(); }).observe(els.board);
  new ResizeObserver(updateHandScroll).observe(els.hand);
} else {
  window.addEventListener?.("resize", () => { if (state.started) { updateHandScroll(); renderBoard(); } });
}
els.revealBtn.addEventListener("click", async () => {
  const player = currentPlayer();
  const credential = player?.password ? {password:player.password} : player && readAccounts()[accountKey(player.name)];
  if (credential && !await deviceMatches(credential,els.handoffPassword.value).catch(()=>false)) {
    els.handoffError.textContent = "Password does not match.";
    els.handoffPassword.select();
    return;
  }
  dismissNextTurn();
  state.needsHandoff = false;
  render(`${currentPlayer().name}'s turn.`);
});
els.acceptChallengeBtn.addEventListener("click", acceptChallenge);
els.declineChallengeBtn.addEventListener("click", declineChallenge);
els.rematchBtn.addEventListener("click", () => finishResult(true));
els.newSetupBtn.addEventListener("click", () => finishResult());
els.resultShelfBtn?.addEventListener("click", () => finishResult(false,dominoToShelf));

els.handoffPassword.addEventListener("keydown", (event) => {
  if (event.key === "Enter") els.revealBtn.click();
});

renderSignedInSeat();
render("Sign in to choose a game.");
openPlatform();

if (typeof URL !== "undefined") {
  const inviteRoom = normalizeRoomCode(new URL(window.location.href || "http://localhost/").searchParams.get("room") || "");
  if (inviteRoom) {
    els.onlineRoomCode.value = inviteRoom;
  }
}
configureOnlineControls();

if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {
      // Offline support is best-effort when the app is opened from a local file.
    });
  });
}
