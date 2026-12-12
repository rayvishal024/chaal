import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, Clock3,
  Crown, History, House, Info, Medal, Minus, Pencil, Plus, RotateCcw,
  ShieldCheck, Sparkles, Spade, Trash2, Trophy, X,
} from 'lucide-react';
import { useGame, type GameController } from './hooks/useGame';
import { getLeaderboard, getWinners, formatRoundScore } from './features/game/game.scoring';
import { validateGameSetup } from './features/game/game.validation';
import type { Game, Round, RoundInput } from './types/game';
import type { RoundDraft } from './types/storage';
import { dateText, clockText, initials } from './lib/format';
import './index.css';

type Screen = 'home' | 'setup' | 'game' | 'history' | 'detail';
const COLORS = ['mint', 'blue', 'orange', 'purple'] as const;
const PRESET_ROUNDS = [3, 5, 7, 10, 15, 20];

function PlayerAvatar({ name, index, size = '' }: { name: string; index: number; size?: string }) {
  return <span className={`avatar avatar-${COLORS[index % 4]} ${size}`} aria-hidden="true">{initials(name)}</span>;
}
function Brand() {
  return <span className="brand-lockup"><span className="brand-icon"><Spade size={21} fill="currentColor" strokeWidth={1.6} /></span><span>CHAAL<span className="brand-period">.</span></span></span>;
}
function Label({ children }: { children: ReactNode }) { return <span className="eyebrow">{children}</span>; }
function Points({ value, big = false }: { value: number; big?: boolean }) {
  return <span className={`${value < 0 ? 'negative' : 'positive'} ${big ? 'points-big' : ''} tabular`}>{value > 0 ? '+' : ''}{value.toFixed(1)}</span>;
}
function Counter({ value, onChange, min, max, big = false }: { value: number; onChange: (n: number) => void; min: number; max: number; big?: boolean }) {
  return <div className={`counter ${big ? 'counter-big' : ''}`}>
    <button type="button" aria-label="Decrease" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}><Minus size={17} /></button>
    <span className="counter-number tabular">{value}</span>
    <button type="button" aria-label="Increase" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}><Plus size={17} /></button>
  </div>;
}
function App() {
  const game = useGame();
  const [screen, setScreen] = useState<Screen>('home');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ game: Game; round: Round } | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; description: string; action: () => Promise<void>; danger?: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);
  const inform = (text: string) => {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 3800);
  };
  const execute = async (action: () => Promise<void>, after?: () => void) => {
    try { await action(); after?.(); } catch (e) { inform(e instanceof Error ? e.message : 'Something went wrong.'); }
  };
  const openDetail = (id: string) => { setDetailId(id); setScreen('detail'); window.scrollTo(0, 0); };
  const navigate = (next: Screen) => { setScreen(next); window.scrollTo(0, 0); };
  const selected = detailId && (game.state.history.find(g => g.id === detailId) || (game.state.activeGame?.id === detailId ? game.state.activeGame : null));

  if (game.loading) return <div className="splash"><Brand/><span className="loader"/><p>Setting up your table…</p></div>;
  if (game.storageError?.includes('Could not read')) return <div className="splash"><Brand/><div className="empty-icon"><Info/></div><h2>Couldn't open saved data</h2><p>{game.storageError}</p><p>Please restart the application. We won't overwrite your existing games.</p></div>;

  return <div className="app-shell">
    <div className="ambient-light" aria-hidden="true" />
    <main className="app-main">
      {screen === 'home' && <Home game={game} onNew={() => navigate('setup')} onResume={() => navigate('game')} onHistory={() => navigate('history')} onDetail={openDetail}/>}
      {screen === 'setup' && <Setup game={game} onBack={() => navigate('home')} onStart={(names, rounds) => execute(() => game.start(names, rounds), () => navigate('game'))}/>}
      {screen === 'game' && (game.state.activeGame
        ? <GameScreen key={game.state.activeGame.id} game={game.state.activeGame} draft={game.state.roundDraft} controller={game} onBack={() => navigate('home')} onFinish={openDetail} onEdit={(round) => setEditing({ game: game.state.activeGame!, round })} onUndo={() => setConfirm({ title: 'Undo last round?', description: 'This removes the last completed round. You can enter it again.', action: game.undo })} onDiscard={() => setConfirm({ title: 'Discard this game?', description: 'All rounds and scores for this game will be permanently deleted.', action: game.discard, danger: true })} inform={inform}/>
        : <Empty title="No active game" description="Start a game to keep score." action="Start a game" onAction={() => navigate('setup')}/>)}
      {screen === 'history' && <HistoryScreen games={game.state.history} onDetail={openDetail} onBack={() => navigate('home')}/>}
      {screen === 'detail' && (selected
        ? <DetailScreen game={selected} onBack={() => navigate(selected.status === 'completed' ? 'history' : 'game')} onEdit={round => setEditing({ game: selected, round })} onReplay={() => execute(() => game.replay(selected), () => navigate('game'))} onDelete={() => setConfirm({ title: 'Delete this game?', description: 'This game and all its scores will be permanently removed.', action: () => game.remove(selected.id), danger: true })} canReplay={!game.state.activeGame}/>
        : <Empty title="Game not found" description="This game may have been deleted." action="Go home" onAction={() => navigate('home')}/>)}
      {game.storageError && <div className="storage-banner"><span>{game.storageError}</span><button onClick={() => execute(game.retry)}>Retry save</button></div>}
    </main>
    {screen !== 'setup' && <nav className="bottom-nav" aria-label="Main navigation">
      <button className={screen === 'home' ? 'active' : ''} onClick={() => navigate('home')}><House size={21}/><span>Home</span></button>
      <button className={screen === 'game' ? 'active' : ''} onClick={() => navigate(game.state.activeGame ? 'game' : 'setup')}><Spade size={21}/><span>{game.state.activeGame ? 'Game' : 'New game'}</span></button>
      <button className={screen === 'history' || screen === 'detail' ? 'active' : ''} onClick={() => navigate('history')}><History size={21}/><span>History</span></button>
    </nav>}
    {notice && <div role="status" className="toast"><Info size={17}/>{notice}<button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15}/></button></div>}
    {editing && <EditModal game={editing.game} round={editing.round} onClose={() => setEditing(null)} onSave={inputs => execute(() => game.edit(editing.game.id, editing.round.id, inputs), () => { setEditing(null); inform('Round updated. Scores recalculated.'); })}/>}
    {confirm && <div className="modal-overlay" role="presentation" onClick={() => setConfirm(null)}><section className="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={e => e.stopPropagation()}><div className="modal-handle"/><div className="confirm-icon"><Info size={24}/></div><h2 id="confirm-title">{confirm.title}</h2><p>{confirm.description}</p><div className="confirm-actions"><button className="button button-ghost" onClick={() => setConfirm(null)}>Cancel</button><button className={`button ${confirm.danger ? 'button-danger' : 'button-primary'}`} onClick={() => { const action = confirm.action; const wasDelete = confirm.title.startsWith('Delete'); const wasDiscard = confirm.title.startsWith('Discard'); setConfirm(null); void execute(action, () => { if (wasDelete || wasDiscard) navigate('home'); }); }}>Confirm</button></div></section></div>}
  </div>;
}

function Home({ game, onNew, onResume, onHistory, onDetail }: { game: GameController; onNew: () => void; onResume: () => void; onHistory: () => void; onDetail: (id: string) => void }) {
  const active = game.state.activeGame;
  const completed = game.state.history;
  const totalRounds = completed.reduce((a, g) => a + g.rounds.length, 0) + (active?.rounds.length ?? 0);
  const recent = completed.slice(0, 2);
  return <>
    <header className="topbar"><Brand/><span className="offline-pill"><span/> Offline & private</span></header>
    <section className="hero-section"><div className="hero-kicker"><Sparkles size={14}/> THE BETTER WAY TO KEEP SCORE</div><h1>More cards.<br/><em>Less counting.</em></h1><p>Every chaal, every hand, every point. All in one place. Just play.</p><div className="hero-decor" aria-hidden="true"><span className="suit suit-one">♠</span><span className="suit suit-two">♥</span><span className="suit suit-three">♣</span></div></section>
    <button className="button button-primary button-block start-button" onClick={onNew} disabled={!!active}><span className="start-symbol"><Plus size={20}/></span>Start new game<ArrowRight size={19}/></button>
    {!!active && <p className="under-button-hint">Finish your current game before starting another.</p>}
    {active ? <section className="section-block"><div className="section-heading"><Label>YOUR TABLE</Label><span className="live-status"><i/> In progress</span></div><article className="active-card" onClick={onResume}><div className="active-top"><span className="card-mini-icon"><Spade size={18} fill="currentColor"/></span><div><h2>Game in progress</h2><p>Started {dateText(active.createdAt)} · {clockText(active.createdAt)}</p></div><ChevronRight size={20}/></div><div className="active-progress"><div><b>Round {Math.min(active.rounds.length + 1, active.totalRounds)} of {active.totalRounds}</b><span>{active.rounds.length} completed</span></div><div className="track"><span style={{ width: `${(active.rounds.length / active.totalRounds) * 100}%` }}/></div></div><div className="avatar-stack">{active.players.map((p, i) => <PlayerAvatar name={p.name} index={i} key={p.id}/>)}<span className="stack-caption">4 players at the table</span></div><div className="card-continue">Continue playing <ArrowRight size={17}/></div></article></section> : <section className="welcome-card"><div className="welcome-icon"><Spade fill="currentColor"/></div><div><h3>Your table awaits</h3><p>Create a game, invite your friends, and leave the calculations to CHAAL.</p></div></section>}
    <section className="stats-grid"><div className="stat-card"><span className="stat-icon"><Trophy size={19}/></span><b className="stat-number tabular">{completed.length}</b><span>Games played</span></div><div className="stat-card"><span className="stat-icon"><ShieldCheck size={19}/></span><b className="stat-number tabular">{totalRounds}</b><span>Rounds scored</span></div></section>
    <section className="section-block"><div className="section-heading"><Label>RECENT GAMES</Label><button className="text-link" onClick={onHistory}>View all <ArrowRight size={15}/></button></div>{recent.length ? <div className="recent-list">{recent.map(g => { const leaders = getWinners(g); return <button className="recent-item" key={g.id} onClick={() => onDetail(g.id)}><span className="recent-trophy"><Trophy size={20}/></span><span className="recent-main"><b>{leaders.length === 1 ? `${leaders[0].name} won` : `${leaders.length} players tied`}</b><small>{dateText(g.createdAt)} · {g.totalRounds} rounds</small></span><ChevronRight size={18}/></button>; })}</div> : <div className="no-games"><span>♠</span><p>No games recorded yet.<br/>Your first win starts here.</p></div>}</section>
    <footer className="home-footer">Made for game nights · No internet needed ♠</footer>
  </>;
}

function Setup({ game, onBack, onStart }: { game: GameController; onBack: () => void; onStart: (names: string[], rounds: number) => void }) {
  const [names, setNames] = useState<string[]>(() => Array.from({ length: 4 }, (_, i) => game.state.recentPlayers[i] ?? ''));
  const [rounds, setRounds] = useState(game.state.preferredRounds);
  const [custom, setCustom] = useState(!PRESET_ROUNDS.includes(game.state.preferredRounds));
  const error = validateGameSetup(names, rounds);
  return <>
    <header className="page-header"><button className="icon-button" aria-label="Back" onClick={onBack}><ArrowLeft size={21}/></button><span>New game</span><span className="header-spacer"/></header>
    <div className="setup-heading"><div className="setup-step">01 / SET UP THE TABLE</div><h1>Who's playing?</h1><p>Four friends. One champion. Let's get the table ready.</p></div>
    <section className="section-block"><div className="section-heading"><Label>YOUR PLAYERS</Label><span className="helper-label">4 players required</span></div><div className="setup-players">{names.map((name, i) => <label className="player-input-card" key={i}><PlayerAvatar name={name || `P${i + 1}`} index={i} size="avatar-medium"/><div className="player-input-main"><small>PLAYER {String(i + 1).padStart(2, '0')}</small><input autoComplete="off" maxLength={30} placeholder={`Player ${i + 1} name`} value={name} onChange={e => setNames(prev => prev.map((n, index) => index === i ? e.target.value : n))}/></div><Pencil size={16}/></label>)}</div></section>
    <section className="section-block"><div className="section-heading"><Label>NUMBER OF ROUNDS</Label><span className="helper-label">Choose your game length</span></div><div className="rounds-grid">{PRESET_ROUNDS.map(n => <button type="button" key={n} className={`round-choice ${!custom && rounds === n ? 'selected' : ''}`} onClick={() => { setRounds(n); setCustom(false); }}>{n}{!custom && rounds === n && <Check size={14}/>}</button>)}<button type="button" className={`round-choice custom-choice ${custom ? 'selected' : ''}`} onClick={() => setCustom(true)}>Custom <ChevronDown size={15}/></button></div>{custom && <div className="custom-rounds"><label htmlFor="custom-rounds">Rounds (1–100)</label><input id="custom-rounds" type="number" inputMode="numeric" min={1} max={100} value={rounds} onChange={e => setRounds(Number(e.target.value))}/></div>}</section>
    <div className="info-note"><Info size={17}/><p>Standard Call Break: 13 hands per round. The highest total score wins. Everything stays on your device.</p></div>
    <div className="setup-footer"><button className="button button-primary button-block" disabled={!!error} onClick={() => onStart(names, rounds)}>Create table <ArrowRight size={19}/></button>{error && <small className="validation-hint">{error}</small>}</div>
  </>;
}

function GameScreen({ game, draft, controller, onBack, onFinish, onEdit, onUndo, onDiscard, inform }: { game: Game; draft: RoundDraft | null; controller: GameController; onBack: () => void; onFinish: (id: string) => void; onEdit: (round: Round) => void; onUndo: () => void; onDiscard: () => void; inform: (s: string) => void }) {
  const [showScorecard, setShowScorecard] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const board = getLeaderboard(game);
  return <>
    <header className="page-header"><button className="icon-button" aria-label="Back to home" onClick={onBack}><ArrowLeft size={21}/></button><span>Game table</span><button className="menu-button" onClick={() => setMenuOpen(!menuOpen)}>•••</button></header>
    {menuOpen && <div className="overflow-menu"><button onClick={() => { setShowScorecard(true); setMenuOpen(false); }}>View scorecard</button><button disabled={!game.rounds.length} onClick={() => { onUndo(); setMenuOpen(false); }}>Undo last round</button><button className="danger-text" onClick={() => { onDiscard(); setMenuOpen(false); }}>Discard game</button></div>}
    <div className="game-header"><div className="game-kicker"><span className="live-dot"/> GAME IN PROGRESS</div><h1>Round {game.rounds.length + 1}<span className="muted-title"> / {game.totalRounds}</span></h1><div className="game-progress-track"><span style={{ width: `${100 * game.rounds.length / game.totalRounds}%` }}/></div><div className="progress-caption"><span>{game.rounds.length} rounds played</span><span>{game.totalRounds - game.rounds.length} remaining</span></div></div>
    <section className="leader-card"><div className="section-heading"><Label>LIVE LEADERBOARD</Label><Crown size={18} className="gold-icon"/></div>{board.map((row, i) => <div className="leader-row" key={row.playerId}><span className="rank-number">{row.rank.toString().padStart(2, '0')}</span><PlayerAvatar name={row.name} index={game.players.findIndex(p => p.id === row.playerId)}/><span className="leader-name">{row.name}{i === 0 && game.rounds.length > 0 && <Crown size={13} className="gold-icon"/>}</span><span className="leader-points tabular">{row.totalScore.toFixed(1)}</span></div>)}</section>
    <RoundEntry key={`${game.id}-${game.rounds.length}`} game={game} savedDraft={draft} controller={controller} inform={inform} onFinish={onFinish}/>
    <section className="section-block"><div className="section-heading"><Label>ROUND HISTORY</Label><button className="text-link" onClick={() => setShowScorecard(!showScorecard)}>{showScorecard ? 'Hide' : 'Show all'} <ChevronDown size={15}/></button></div>{game.rounds.length === 0 ? <div className="no-rounds">Complete your first round to see scores here.</div> : (showScorecard ? game.rounds : game.rounds.slice(-1)).slice().reverse().map(round => <RoundHistoryCard key={round.id} game={game} round={round} onEdit={() => onEdit(round)}/>)}</section>
  </>;
}

function RoundEntry({ game, savedDraft, controller, onFinish, inform }: { game: Game; savedDraft: RoundDraft | null; controller: GameController; onFinish: (id: string) => void; inform: (s: string) => void }) {
  const currentDraft = savedDraft?.gameId === game.id && savedDraft.roundNumber === game.rounds.length + 1 ? savedDraft : null;
  const [bids, setBids] = useState<Record<string, number>>(() => Object.fromEntries(game.players.map(p => [p.id, currentDraft?.bids[p.id] ?? 0])));
  const [wins, setWins] = useState<Record<string, number>>(() => Object.fromEntries(game.players.map(p => [p.id, currentDraft?.wins[p.id] ?? 0])));
  const bidsRef = useRef(bids); const winsRef = useRef(wins);
  const [stage, setStage] = useState<'calls' | 'results'>(() => currentDraft && game.players.every(p => (currentDraft.bids[p.id] ?? 0) > 0) ? 'results' : 'calls');
  const [submitting, setSubmitting] = useState(false);
  const updateBid = (id: string, value: number) => { const next = { ...bidsRef.current, [id]: value }; bidsRef.current = next; setBids(next); void controller.draft(next, winsRef.current).catch(() => inform('Unable to save this call.')); };
  const updateWon = (id: string, value: number) => { const next = { ...winsRef.current, [id]: value }; winsRef.current = next; setWins(next); void controller.draft(bidsRef.current, next).catch(() => inform('Unable to save this result.')); };
  const validCalls = game.players.every(p => Number.isInteger(bids[p.id]) && bids[p.id] >= 1 && bids[p.id] <= 13);
  const totalWon = game.players.reduce((sum, p) => sum + wins[p.id], 0);
  const validWins = totalWon === 13 && game.players.every(p => Number.isInteger(wins[p.id]) && wins[p.id] >= 0 && wins[p.id] <= 13);
  const saveRound = async () => {
    if (!validCalls || !validWins || submitting) return;
    setSubmitting(true);
    try {
      await controller.submit(game.players.map(p => ({ playerId: p.id, bid: bidsRef.current[p.id], won: winsRef.current[p.id] })));
      if (game.rounds.length + 1 === game.totalRounds) onFinish(game.id);
      else inform(`Round ${game.rounds.length + 1} saved!`);
    } catch (err) { inform(err instanceof Error ? err.message : 'Unable to save round.'); }
    finally { setSubmitting(false); }
  };
  return <section className="round-entry-card"><div className="round-card-top"><div><Label>ROUND {String(game.rounds.length + 1).padStart(2, '0')}</Label><h2>{stage === 'calls' ? 'Set your calls' : 'Count the hands'}</h2><p>{stage === 'calls' ? 'Enter how many hands each player calls.' : 'How many hands did each player actually win?'}</p></div><span className="round-suit">♠</span></div><div className="stage-tabs"><button className={stage === 'calls' ? 'stage-active' : ''} onClick={() => setStage('calls')}><span>1</span> Calls</button><button className={stage === 'results' ? 'stage-active' : ''} disabled={!validCalls} onClick={() => setStage('results')}><span>2</span> Results</button></div>
    <div className="entry-list">{game.players.map((p, i) => <div className="entry-row" key={p.id}><div className="entry-player"><PlayerAvatar name={p.name} index={i}/><div><b>{p.name}</b><small>{stage === 'results' ? `Called ${bids[p.id]}` : `Player ${i + 1}`}</small></div></div><Counter value={stage === 'calls' ? bids[p.id] : wins[p.id]} min={stage === 'calls' ? 0 : 0} max={13} onChange={v => stage === 'calls' ? updateBid(p.id, v) : updateWon(p.id, v)}/></div>)}</div>
    {stage === 'results' && <div className={`hands-total ${totalWon === 13 ? 'hands-complete' : totalWon > 13 ? 'hands-over' : ''}`}><div><span>Total hands won</span><b className="tabular">{totalWon} <span>/ 13</span></b></div><div className="track"><span style={{ width: `${Math.min(totalWon / 13, 1) * 100}%` }}/></div><small>{totalWon === 13 ? 'Perfect! All 13 hands accounted for.' : totalWon > 13 ? `${totalWon - 13} too many hands. Check the results.` : `${13 - totalWon} hands left to account for.`}</small></div>}
    {stage === 'results' && validWins && <div className="round-preview"><Label>THIS ROUND'S POINTS</Label>{game.players.map(p => { const score = wins[p.id] < bids[p.id] ? -bids[p.id] : (bids[p.id] * 10 + wins[p.id] - bids[p.id]) / 10; return <div key={p.id}><span>{p.name}</span><Points value={score}/></div>; })}</div>}
    {stage === 'calls' ? <button className="button button-primary button-block" disabled={!validCalls} onClick={() => setStage('results')}>Calls locked in <ArrowRight size={19}/></button> : <button className="button button-primary button-block" disabled={!validWins || submitting} onClick={() => void saveRound()}>{submitting ? 'Saving…' : game.rounds.length + 1 === game.totalRounds ? 'Finish game' : 'Save round & continue'} <Check size={19}/></button>}
    <p className="autosave-note"><ShieldCheck size={14}/> Your entries are saved automatically</p>
  </section>;
}

function RoundHistoryCard({ game, round, onEdit }: { game: Game; round: Round; onEdit: () => void }) {
  const [expanded, setExpanded] = useState(false);
  return <article className="round-history-card"><button className="round-history-head" onClick={() => setExpanded(!expanded)}><span className="history-round-icon">{round.roundNumber.toString().padStart(2, '0')}</span><span className="recent-main"><b>Round {round.roundNumber}</b><small>{clockText(round.completedAt)}</small></span><ChevronDown className={expanded ? 'rotated' : ''} size={18}/></button>{expanded && <div className="round-history-body"><div className="history-grid-head"><span>Player</span><span>Call / Won</span><span>Points</span></div>{game.players.map(p => { const r = round.results.find(v => v.playerId === p.id); return <div className="history-grid-row" key={p.id}><span>{p.name}</span><span className="tabular">{r?.bid} / {r?.won}</span><span className={r && r.score < 0 ? 'negative' : 'positive'}>{r ? formatRoundScore(r.score) : '—'}</span></div>; })}<button className="edit-round-button" onClick={onEdit}><Pencil size={15}/> Edit this round</button></div>}</article>;
}

function HistoryScreen({ games, onDetail, onBack }: { games: Game[]; onDetail: (id: string) => void; onBack: () => void }) {
  return <><header className="page-header"><button className="icon-button" onClick={onBack} aria-label="Back"><ArrowLeft size={21}/></button><span>Game history</span><span className="header-spacer"/></header><section className="history-title"><Label>ALL THE MEMORIES</Label><h1>Past games<span className="green-period">.</span></h1><p>{games.length} completed {games.length === 1 ? 'game' : 'games'}, all saved on this phone.</p></section>{games.length ? <div className="history-list">{games.map(g => { const winners = getWinners(g); return <button className="history-tile" key={g.id} onClick={() => onDetail(g.id)}><div className="history-tile-top"><span className="history-date"><Clock3 size={14}/>{dateText(g.createdAt)}</span><span className="rounds-badge">{g.totalRounds} rounds</span></div><div className="history-winner"><span className="winner-symbol"><Trophy size={22}/></span><span><small>WINNER</small><b>{winners.map(w => w.name).join(' & ')}</b></span><ChevronRight size={20}/></div><div className="avatar-stack">{g.players.map((p, i) => <PlayerAvatar key={p.id} name={p.name} index={i}/>)}<span className="stack-caption">View full scorecard</span></div></button>; })}</div> : <Empty title="No games yet" description="Once you finish a game, its scores and winner will appear here." action="Go home" onAction={onBack}/>}</>;
}

function DetailScreen({ game, onBack, onEdit, onReplay, onDelete, canReplay }: { game: Game; onBack: () => void; onEdit: (round: Round) => void; onReplay: () => void; onDelete: () => void; canReplay: boolean }) {
  const board = getLeaderboard(game);
  const winners = game.status === 'completed' ? getWinners(game) : [];
  return <><header className="page-header"><button className="icon-button" onClick={onBack} aria-label="Back"><ArrowLeft size={21}/></button><span>Game results</span><span className="header-spacer"/></header><section className="result-hero"><div className="result-sparkle">✦</div><span className="result-trophy"><Trophy size={40}/></span><Label>{game.status === 'completed' ? 'GAME COMPLETE' : 'CURRENT SCORES'}</Label><h1>{winners.length ? winners.map(w => w.name).join(' & ') : 'The table'}<br/><em>{winners.length > 1 ? 'tied!' : winners.length ? 'wins!' : 'is live.'}</em></h1><p>{dateText(game.createdAt)} · {game.rounds.length} of {game.totalRounds} rounds</p></section><section className="section-block"><div className="section-heading"><Label>FINAL STANDINGS</Label><Medal size={18} className="gold-icon"/></div><div className="standings-list">{board.map((row) => <div className={`standing-row ${row.rank === 1 ? 'standing-first' : ''}`} key={row.playerId}><span className="standing-rank">#{row.rank}</span><PlayerAvatar name={row.name} index={game.players.findIndex(p => p.id === row.playerId)}/><span className="standing-name"><b>{row.name}</b><small>{row.successfulRounds} successful calls</small></span><span className="standing-points tabular">{row.totalScore.toFixed(1)}<small>PTS</small></span></div>)}</div></section><section className="section-block"><div className="section-heading"><Label>ROUND BY ROUND</Label><span className="helper-label">Tap a round to expand</span></div><div className="round-history-list">{game.rounds.map(r => <RoundHistoryCard key={r.id} game={game} round={r} onEdit={() => onEdit(r)}/>)}</div></section><div className="result-actions"><button className="button button-primary button-block" disabled={!canReplay} onClick={onReplay}><RotateCcw size={18}/> Play again with this table</button><button className="button button-outline button-block danger-text" onClick={onDelete}><Trash2 size={17}/> Delete this game</button></div></>;
}

function EditModal({ game, round, onClose, onSave }: { game: Game; round: Round; onClose: () => void; onSave: (inputs: RoundInput[]) => void }) {
  const [inputs, setInputs] = useState<RoundInput[]>(round.results.map(r => ({ playerId: r.playerId, bid: r.bid, won: r.won })));
  const change = (id: string, field: 'bid' | 'won', value: number) => setInputs(old => old.map(r => r.playerId === id ? { ...r, [field]: value } : r));
  const total = inputs.reduce((a, r) => a + r.won, 0);
  const valid = total === 13 && inputs.every(r => Number.isInteger(r.bid) && r.bid >= 1 && r.bid <= 13 && Number.isInteger(r.won) && r.won >= 0 && r.won <= 13);
  return <div className="modal-overlay" role="presentation" onClick={onClose}><section className="modal edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-heading" onClick={e => e.stopPropagation()}><div className="modal-handle"/><div className="edit-top"><div><Label>MAKE A CORRECTION</Label><h2 id="edit-heading">Edit round {round.roundNumber}</h2></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={20}/></button></div><div className="edit-labels"><span>Player</span><span>Called</span><span>Won</span></div>{game.players.map((p, index) => { const item = inputs.find(r => r.playerId === p.id)!; return <div className="edit-row" key={p.id}><div className="edit-name"><PlayerAvatar name={p.name} index={index}/><span>{p.name}</span></div><Counter value={item.bid} min={1} max={13} onChange={v => change(p.id, 'bid', v)}/><Counter value={item.won} min={0} max={13} onChange={v => change(p.id, 'won', v)}/></div>; })}<div className={`edit-total ${total === 13 ? 'positive' : 'negative'}`}>Hands accounted for <strong>{total} / 13</strong></div><button disabled={!valid} className="button button-primary button-block" onClick={() => onSave(inputs)}>Save corrections <Check size={18}/></button></section></div>;
}

function Empty({ title, description, action, onAction }: { title: string; description: string; action: string; onAction: () => void }) {
  return <section className="empty-page"><div className="empty-icon"><Spade size={32}/></div><h2>{title}</h2><p>{description}</p><button className="button button-primary" onClick={onAction}>{action}<ArrowRight size={17}/></button></section>;
}

export default App;
