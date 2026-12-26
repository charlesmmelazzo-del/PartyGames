/* global io, GameViews */
(() => {
  const SESSION_KEY = 'pg:session';
  const app = document.getElementById('app');
  const socket = io();

  let state = null; // latest snapshot from the server
  let clockOffset = 0; // serverTime - Date.now()
  let hostTab = 'play'; // a host who also plays: 'play' (their game screen) or 'host' (host menu)
  const drafts = {}; // text typed into inputs, kept across re-renders (keyed by element id)
  let lastHtml = null; // what's on screen now, so unchanged updates don't rebuild the page
  let picking = null; // open chooser: 'cashOut:<teamId>' | 'switch' | 'hostSwitch' | null
  let dismissedAnnouncement = null; // id of the announcement whose display time is over
  let announceTimer = null;

  // ---------- session (keeps a phone locked to its team) ----------
  const loadSession = () => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
    } catch {
      return null;
    }
  };
  const saveSession = (s) => {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch {}
  };
  const clearSession = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {}
  };

  // ---------- helpers ----------
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const NO_CONNECTION = 'No connection, try again';
  const ROTATE_MINUTES = [30, 45, 60, 90];
  const send = (event, msg) =>
    new Promise((resolve) => socket.timeout(8000).emit(event, msg, (err, res) => resolve(err ? { error: NO_CONNECTION } : res)));

  // After a dropped connection, socket.io sends whatever was tapped meanwhile the moment it
  // reconnects, before this phone has rejoined its game, so the server would turn those taps
  // away. In-game actions only go out while connected and rejoined.
  let rejoinDone = false;
  let markRejoined;
  let rejoined = new Promise((resolve) => (markRejoined = resolve));
  socket.on('disconnect', () => {
    rejoinDone = false;
    rejoined = new Promise((resolve) => (markRejoined = resolve));
  });
  const IN_GAME = new Set(['player:action', 'host:action']);

  // A tap that was mid-send when the connection dropped is sent again once the phone is back.
  // The request id lets the server spot the repeat if the first one did get through.
  async function call(event, msg) {
    if (!IN_GAME.has(event)) return send(event, msg);
    const req = { ...msg, rid: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` };
    const giveUp = Date.now() + 15000;
    for (let attempt = 0; ; attempt++) {
      while (!(socket.connected && rejoinDone)) {
        const left = giveUp - Date.now();
        if (left <= 0) return { error: NO_CONNECTION };
        await Promise.race([rejoined, new Promise((r) => setTimeout(r, left))]);
      }
      const res = await send(event, req);
      if (res.error !== NO_CONNECTION || attempt === 2) return res;
    }
  }

  let toastTimer;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 3000);
  }

  const fmtElapsed = (ms) => {
    const m = Math.max(0, Math.floor(ms / 60000));
    return m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`;
  };

  const team = (id) => state.teams.find((t) => t.id === id);
  const joinUrl = () => `${location.origin}/?code=${state.code}`;

  // ---------- views ----------
  // The front door: pick a section. Everyone Vs. Mike is its own game with its own look; the
  // classic party games (teams, rotation, shop) are the other.
  function renderChooser() {
    const art = GameViews.evm.art;
    app.innerHTML = `
      <section class="evm-home chooser">
        <button class="evm-tile" id="go-evm">
          <div class="evm-logo"><span>Everyone</span><i>VS.</i><span>Mike</span></div>
          <div class="duo">${art.mike(150)}${art.river(56)}</div>
          <div class="evm-btn big go">Play</div>
        </button>
        <button class="evm-tile plain" id="go-classic"><b>Party Games</b><small>Team games: Cards Against Humanity, Taboo, Trivia, Catchphrase, Pictionary</small></button>
      </section>`;
    document.getElementById('go-evm').onclick = () => renderHome('', 'evm');
    document.getElementById('go-classic').onclick = () => renderHome('', 'classic');
  }

  // Everyone Vs. Mike's own front page: start it on the TV, or join from a phone with a character.
  function renderEvmHome(prefill = '') {
    const art = GameViews.evm.art;
    const pick = { who: 'crowd', g: 'boy', a: Math.floor(Math.random() * art.LOOKS.length) };
    app.innerHTML = `
      <section class="evm-home">
        <div class="evm-logo"><span>Everyone</span><i>VS.</i><span>Mike</span></div>
        <form id="evm-join" class="evm-card" autocomplete="off">
          <h2>📱 Join on your phone</h2>
          <label>Code on the TV<input name="code" required autocapitalize="characters" spellcheck="false" value="${esc(prefill)}" placeholder="e.g. MANGO"></label>
          <label>Your name<input name="name" required maxlength="20" placeholder="Your name"></label>
          <div id="evm-pick"></div>
          <button class="evm-btn big go">Join the game</button>
        </form>
        <div class="evm-card tv-card" ${prefill ? 'hidden' : ''}>
          <h2>📺 Setting up the TV?</h2>
          <p>Open this page on the TV (or a laptop plugged into it) and start the game there. The board lives on the TV, and everybody plays on their phones.</p>
          <button id="evm-host" class="evm-btn big">Start a game on this screen</button>
          <button id="evm-watch" class="evm-btn ghost">Show a game that's already running</button>
        </div>
        <button class="evm-btn ghost" id="evm-back">← All party games</button>
      </section>`;
    const form = document.getElementById('evm-join');
    const box = document.getElementById('evm-pick');
    const draw = () => {
      box.innerHTML = `
        <div class="evm-segs">
          <button type="button" class="evm-seg ${pick.who === 'crowd' ? 'on' : ''}" data-who="crowd">👥 I'm everyone else</button>
          <button type="button" class="evm-seg ${pick.who === 'one' ? 'on' : ''}" data-who="one">💪 I'm Mike</button>
        </div>
        ${pick.who === 'one'
          ? `<div class="evm-me"><div class="duo">${art.mike(150)}${art.river(56)}</div></div><p class="center">Big, strong, mustache. Comes with Frankie, the baby king on his shoulder, and River, who never stops jumping.</p>`
          : `<div class="evm-segs">
              <button type="button" class="evm-seg ${pick.g === 'boy' ? 'on' : ''}" data-g="boy">👦 Boy</button>
              <button type="button" class="evm-seg ${pick.g === 'girl' ? 'on' : ''}" data-g="girl">👧 Girl</button>
            </div>
            <p class="center small">Pick your character</p>
            <div class="evm-looks">${art.LOOKS.map((_, a) => `<button type="button" class="look ${pick.a === a ? 'on' : ''}" data-a="${a}">${art.crowd({ g: pick.g, a }, 58)}</button>`).join('')}</div>`}`;
    };
    box.onclick = (e) => {
      const b = e.target.closest('[data-who], [data-g], [data-a]');
      if (!b) return;
      if (b.dataset.who) {
        pick.who = b.dataset.who;
        if (pick.who === 'one' && !form.name.value.trim()) form.name.value = 'Mike';
      }
      if (b.dataset.g) pick.g = b.dataset.g;
      if (b.dataset.a) pick.a = Number(b.dataset.a);
      draw();
    };
    draw();
    if (prefill) form.name.focus();
    form.onsubmit = async (e) => {
      e.preventDefault();
      const res = await call('player:join', { code: form.code.value, name: form.name.value, avatar: { g: pick.g, a: pick.a } });
      if (res.error) return toast(res.error);
      saveSession({ code: res.code, playerId: res.playerId, playerToken: res.playerToken });
      history.replaceState(null, '', '/');
      if (pick.who === 'one') call('player:action', { action: 'claim' }).then(handleResult);
    };
    document.getElementById('evm-host').onclick = async () => {
      const res = await call('host:create', { mode: 'evm' });
      if (res.error) return toast(res.error);
      saveSession({ code: res.code, hostToken: res.hostToken });
    };
    document.getElementById('evm-watch').onclick = async () => {
      const code = form.code.value || prompt('Code word for the game to show:');
      if (!code) return;
      const res = await call('tv:watch', { code });
      if (res.error) return toast(res.error);
      history.replaceState(null, '', `/?tv=${res.code}`);
    };
    document.getElementById('evm-back').onclick = () => renderHome();
  }

  function renderHome(prefill = '', section = null) {
    state = null;
    lastHtml = null;
    document.body.style.removeProperty('--team');
    document.body.className = section === 'classic' ? '' : 'evm arcade';
    if (section === 'evm') return renderEvmHome(prefill);
    if (section !== 'classic') return renderChooser();
    app.innerHTML = `
      <section class="home">
        <h1>Party&nbsp;Games</h1>
        <form id="join" class="card" autocomplete="off">
          <h2>Join a game</h2>
          <label>Code word<input name="code" required autocapitalize="characters" spellcheck="false" value="${esc(prefill)}" placeholder="e.g. MANGO"></label>
          <label>Your name<input name="name" required maxlength="20" placeholder="Your name"></label>
          <button class="big">Join</button>
        </form>
        <div class="card">
          <h2>Running the party?</h2>
          <label>Your name<input id="host-name" maxlength="20" placeholder="Your name"></label>
          <label class="check"><input type="checkbox" id="host-plays" checked> I'm playing too</label>
          <div id="plan-setup"></div>
          <button id="create" class="big secondary">Host a new game</button>
          <button id="tv" class="link">Show a game on a TV / shared screen</button>
        </div>
        <button id="all-games" class="link">← Everyone Vs. Mike and other games</button>
      </section>`;
    document.getElementById('all-games').onclick = () => renderHome();

    const form = document.getElementById('join');
    if (prefill) form.name.focus();
    form.onsubmit = async (e) => {
      e.preventDefault();
      const res = await call('player:join', { code: form.code.value, name: form.name.value });
      if (res.error) return toast(res.error);
      saveSession({ code: res.code, playerId: res.playerId, playerToken: res.playerToken });
    };
    const plays = document.getElementById('host-plays');
    const hostName = document.getElementById('host-name');
    plays.onchange = () => (hostName.closest('label').hidden = !plays.checked);
    // Tonight's game plan: rotate through a set of games on a clock, or one game all night.
    const setup = { type: 'rotation', games: null, minutes: 60, single: null, cahScoring: 'teams', list: [] };
    const planBox = document.getElementById('plan-setup');
    const drawPlan = () => {
      if (!setup.list.length) return;
      const on = (id) => !setup.games || setup.games.includes(id);
      planBox.innerHTML = `
        <p class="field-label">Games tonight</p>
        <div class="seg">
          <button type="button" class="pill ${setup.type === 'rotation' ? 'active' : ''}" data-plan-type="rotation">🔄 Rotate games</button>
          <button type="button" class="pill ${setup.type === 'single' ? 'active' : ''}" data-plan-type="single">🎯 One game</button>
        </div>
        ${setup.type === 'rotation'
          ? `<div class="plan-games">${setup.list
              .map((g) => `<label class="check"><input type="checkbox" data-plan-game="${g.id}" ${on(g.id) ? 'checked' : ''}> ${esc(g.name)}</label>`)
              .join('')}</div>
            <div class="row"><span class="grow small">Switch every</span>${ROTATE_MINUTES.map(
              (m) => `<button type="button" class="pill ${setup.minutes === m ? 'active' : ''}" data-plan-minutes="${m}">${m}m</button>`,
            ).join('')}</div>`
          : `<div class="plan-games">${setup.list
              .map((g) => `<label class="check"><input type="radio" name="single-game" data-single-game="${g.id}" ${setup.single === g.id ? 'checked' : ''}> ${esc(g.name)}</label>`)
              .join('')}</div>
            ${setup.single === 'cah'
              ? `<p class="field-label">Scoring</p>
                <div class="seg">
                  <button type="button" class="pill ${setup.cahScoring === 'teams' ? 'active' : ''}" data-cah-scoring="teams">👥 Teams</button>
                  <button type="button" class="pill ${setup.cahScoring === 'solo' ? 'active' : ''}" data-cah-scoring="solo">🙋 Every player for themselves</button>
                </div>`
              : ''}`}`;
    };
    planBox.onclick = (e) => {
      const b = e.target.closest('[data-plan-type], [data-plan-minutes], [data-cah-scoring]');
      if (!b) return;
      if (b.dataset.planType) setup.type = b.dataset.planType;
      if (b.dataset.cahScoring) setup.cahScoring = b.dataset.cahScoring;
      if (b.dataset.planMinutes) setup.minutes = Number(b.dataset.planMinutes);
      drawPlan();
    };
    planBox.onchange = (e) => {
      if (e.target.dataset.singleGame) {
        setup.single = e.target.dataset.singleGame;
        drawPlan(); // Cards Against Humanity offers teams or every player for themselves
      }
      if (e.target.dataset.planGame) setup.games = [...planBox.querySelectorAll('[data-plan-game]:checked')].map((x) => x.dataset.planGame);
    };
    fetch('/games.json')
      .then((r) => r.json())
      .then((list) => {
        setup.list = list;
        setup.single = list[0] && list[0].id;
        drawPlan();
      })
      .catch(() => {}); // without the list, the room starts with every game rotating

    document.getElementById('create').onclick = async () => {
      const name = hostName.value.trim();
      if (plays.checked && !name) {
        hostName.focus();
        return toast("Enter your name, or untick \"I'm playing too\" to just run the game");
      }
      const plan =
        setup.type === 'single'
          ? { type: 'single', game: setup.single, ...(setup.single === 'cah' ? { cahScoring: setup.cahScoring } : {}) }
          : { type: 'rotation', games: setup.games && setup.games.length === setup.list.length ? null : setup.games, minutes: setup.minutes };
      if (plan.type === 'rotation' && plan.games && plan.games.length < 2) return toast('Tick at least two games to rotate, or pick One game');
      const res = await call('host:create', { plan });
      if (res.error) return toast(res.error);
      saveSession({ code: res.code, hostToken: res.hostToken });
      if (!plays.checked) return;
      // The host joins a team like everyone else; host controls live in the Host menu.
      const joined = await call('player:join', { code: res.code, name });
      if (joined.error) return toast(joined.error);
      hostTab = 'play';
      saveSession({ code: res.code, hostToken: res.hostToken, playerId: joined.playerId, playerToken: joined.playerToken });
    };
    document.getElementById('tv').onclick = async () => {
      const code = form.code.value || prompt('Code word for the game to show:');
      if (!code) return;
      const res = await call('tv:watch', { code });
      if (res.error) return toast(res.error);
      history.replaceState(null, '', `/?tv=${res.code}`);
    };
  }

  // A game played every player for themselves (e.g. Cards Against Humanity in solo mode)
  // shows a player leaderboard instead of team scores.
  const soloOf = () => (state.game && state.game.view && state.game.view.solo) || null;
  const ordinal = (n) => {
    const tens = n % 100;
    const ones = n % 10;
    return n + (tens >= 11 && tens <= 13 ? 'th' : ones === 1 ? 'st' : ones === 2 ? 'nd' : ones === 3 ? 'rd' : 'th');
  };
  function soloBoard(max = 10) {
    const solo = soloOf();
    const mine = state.me && state.me.id;
    const rows = solo.leaders.slice(0, max);
    if (mine && !rows.some((l) => l.id === mine)) rows.push(...solo.leaders.filter((l) => l.id === mine));
    return `<div class="solo-board">
      <div class="solo-title">🙋 Every player for themselves</div>
      <ol>${rows
        .map((l) => `<li class="${l.id === mine ? 'me' : ''}"><span class="place">${ordinal(l.place)}</span><span class="grow">${esc(l.name)}</span><b>${l.points}</b></li>`)
        .join('')}</ol>
      ${solo.leaders.length > rows.length ? `<div class="muted small">+${solo.leaders.length - rows.length} more</div>` : ''}
    </div>`;
  }

  function scoreboard({ big = false } = {}) {
    return `<div class="scoreboard ${big ? 'big' : ''}">${state.teams
      .map(
        (t) => `<div class="score" style="--c:${t.color}">
          <div class="team-name">${esc(t.name)}</div>
          <div class="points">${t.score}</div>
          <div class="muted small">${t.players.length} player${t.players.length === 1 ? '' : 's'}</div>
          ${t.cashOuts ? `<div class="banked small">💰 ${t.cashOuts} cash-out${t.cashOuts === 1 ? '' : 's'} · ${t.banked} banked</div>` : ''}
        </div>`,
      )
      .join('')}</div>`;
  }

  function gameHeader() {
    if (!state.game) return `<div class="game-header"><strong>Intermission</strong><span class="muted">Waiting for the host to start a game</span></div>`;
    const p = state.plan;
    const next = p && p.nextAt && p.next ? ` · next up: ${esc(p.next.name)} in <span data-until="${p.nextAt}"></span>` : '';
    return `<div class="game-header"><strong>Round ${state.game.round}: ${esc(state.game.name)}</strong>
      <span class="muted">running <span data-since="${state.game.startedAt}"></span>${next}</span></div>`;
  }

  function gameBody(role) {
    if (!state.game) return '';
    const view = GameViews[state.game.id];
    if (!view || !view[role]) return `<p class="muted">This game has no ${role} screen.</p>`;
    // The host tab is for running the game: always show the referee screen with host controls,
    // even when the host is also playing (they take their own turns from the "My team" tab).
    // The server still decides what this viewer may see, so nothing secret can leak here.
    const v = role === 'host' && state.me ? { ...state.game.view, role: 'referee', amPicker: false, canVote: false } : state.game.view;
    return view[role](v, gameCtx(role));
  }

  // The leading team (or the host for them) writes a dare for the other team.
  function dareComposer(send, teamId) {
    const other = state.teams.find((t) => t.id !== teamId);
    return `<div class="dare-picker">
      <div class="dare-title">💰 Cash out</div>
      <p class="small">Write a dare for <strong>${esc(other.name)}</strong>. They vote to accept or reject it. If they accept and do it, ${send === 'host' ? 'the leading team' : 'your'} lead is banked and the score is tied.</p>
      <textarea id="dare-input" maxlength="120" rows="3" placeholder="e.g. Whole team does the worm across the room">${esc(drafts['dare-input'] || '')}</textarea>
      <button class="big" data-act="send-dare" data-who="${send}" data-team="${teamId}">Send the dare</button>
      <button class="link" data-pick="">Never mind</button>
    </div>`;
  }

  // Host menu: tonight's game plan (rotation or one game), editable mid-party.
  function planCard() {
    const p = state.plan;
    const hostBtn = (type, payload, label, cls = 'pill') =>
      `<button class="${cls}" data-send="host" data-type="${type}" data-payload='${JSON.stringify(payload)}'>${label}</button>`;
    const setPlan = (plan) => ({ plan });
    const rotation = { type: 'rotation', games: p.games, minutes: p.minutes };
    let body;
    if (p.type === 'single') {
      body = `<p>Playing <strong>${esc(state.game ? state.game.name : '…')}</strong> all night. Pick another game below to change it.</p>
        ${hostBtn('setPlan', setPlan({ type: 'rotation', games: null, minutes: p.minutes }), '🔄 Rotate all games instead', 'secondary')}`;
    } else {
      const toggled = (id) => (p.games.includes(id) ? p.games.filter((g) => g !== id) : state.allGames.map((g) => g.id).filter((g) => g === id || p.games.includes(g)));
      body = `<p class="small muted">${p.paused ? 'Rotation paused.' : p.nextAt ? `Next up: <strong>${esc(p.next.name)}</strong> in <span data-until="${p.nextAt}"></span>` : ''}</p>
        <p class="small muted">Tap a game to add it to or drop it from the rotation.</p>
        <div class="row wrap">${state.allGames
          .map((g) => {
            const on = p.games.includes(g.id);
            const next = toggled(g.id);
            return next.length < 2
              ? `<button class="pill active" disabled title="Keep at least two">${esc(g.name)}</button>`
              : hostBtn('setPlan', setPlan({ ...rotation, games: next }), esc(g.name), `pill ${on ? 'active' : ''}`);
          })
          .join('')}</div>
        <div class="row"><span class="grow small">Switch every</span>${ROTATE_MINUTES.map((m) =>
          hostBtn('setPlan', setPlan({ ...rotation, minutes: m }), `${m}m`, `pill ${p.minutes === m ? 'active' : ''}`),
        ).join('')}</div>
        <div class="row">
          ${hostBtn('pauseRotation', { paused: !p.paused }, p.paused ? 'Resume rotation' : 'Pause rotation', 'secondary')}
          ${p.next ? hostBtn('rotateNow', {}, `⏭ Skip to ${esc(p.next.name)}`, 'secondary') : ''}
        </div>
        ${state.game ? hostBtn('setPlan', setPlan({ type: 'single', game: state.game.id }), `🎯 Just play ${esc(state.game.name)} all night`, 'link') : ''}`;
    }
    return `<div class="card plan-card"><h2>Game plan: ${p.type === 'single' ? 'one game' : 'rotating'}</h2>${body}</div>`;
  }

  // Game list for buying a switch (player) or the host's quick switch.
  function gamePicker(send) {
    const pool = send === 'host' ? null : state.plan.games; // teams pick from tonight's rotation
    const others = state.allGames.filter((g) => (!state.game || g.id !== state.game.id) && (!pool || pool.includes(g.id)));
    const btn = (gameId, label, cls) =>
      send === 'host'
        ? `<button class="${cls}" data-send="host" data-type="setGame" data-payload='${JSON.stringify({ gameId })}'>${label}</button>`
        : `<button class="${cls}" data-send="player" data-payload='${JSON.stringify({ action: 'switchGame', payload: { gameId } })}'>${label}</button>`;
    return `<div class="dare-picker">
      <p class="small muted">${send === 'host' ? 'Switch to:' : `Spend ${state.switchPrice} points to switch to:`}</p>
      ${send === 'host' ? '' : btn('random', '🎲 Random game', 'big')}
      ${others.map((g) => btn(g.id, esc(g.name), 'dare')).join('')}
      <button class="link" data-pick="">Never mind</button>
    </div>`;
  }

  // Banner shown to everyone while a cash out is pending: first the dared team votes, then does it.
  function cashOutBanner(myTeamId) {
    const c = state.cashOut;
    if (!c) return '';
    const winners = team(c.teamId);
    const losers = team(c.owedBy);
    const lead = Math.max(0, winners.score - losers.score);
    const t = c.tally;
    const tally = `<div class="small tally">✓ ${t.accept} accept · ✗ ${t.reject} reject · ${t.needed} of ${t.eligible} needed to accept</div>`;
    if (c.status === 'voting') {
      if (myTeamId === c.owedBy) {
        const btn = (accept, label, cls) =>
          `<button class="big ${cls} ${c.myVote === accept ? 'active' : ''}" data-send="player" data-payload='${JSON.stringify({ action: 'dareVote', payload: { accept } })}'>${label}</button>`;
        return `<div class="cash-banner" style="--c:${winners.color}">
          <div class="dare-title">🎯 ${esc(winners.name)} dares your team:</div>
          <div class="dare-text">${esc(c.dare)}</div>
          <div class="small">Accept it and do it, and their ${lead}-point lead gets wiped to a tie. Reject it and they have to write another.</div>
          <div class="row vote-row">${btn(true, 'Accept ✓', 'good')}${btn(false, 'Reject ✗', 'danger')}</div>
          ${c.myVote === null ? '' : '<div class="small">Voted! You can change your vote until it\'s decided.</div>'}
          ${tally}<div class="small">Voting closes in <span data-until="${c.deadline}"></span></div>
        </div>`;
      }
      const head = myTeamId === c.teamId ? `Dare sent! Waiting for ${esc(losers.name)} to vote…` : `${esc(winners.name)} dares ${esc(losers.name)}:`;
      return `<div class="cash-banner" style="--c:${winners.color}">
        <div class="dare-title">${head}</div>
        <div class="dare-text">${esc(c.dare)}</div>
        ${tally}<div class="small">Voting closes in <span data-until="${c.deadline}"></span></div>
      </div>`;
    }
    let line;
    if (myTeamId === c.owedBy) line = 'Your team accepted the dare. Do it!';
    else if (myTeamId === c.teamId) line = `${esc(losers.name)} accepted your dare!`;
    else line = `${esc(losers.name)} accepted the dare!`;
    return `<div class="cash-banner" style="--c:${losers.color}">
      <div class="dare-title">${line}</div>
      <div class="dare-text">${esc(c.dare)}</div>
      <div class="small">Once it's done, ${esc(winners.name)}'s ${lead}-point lead is banked and the score is tied. The host confirms.</div>
    </div>`;
  }

  // Everything a team can spend its lead on. Open by default when something is affordable.
  function teamShop() {
    const items = state.shop;
    if (picking === `cashOut:${state.me.teamId}`) return `<div class="card cash-offer">${dareComposer('player', state.me.teamId)}</div>`;
    if (picking === 'switch') return `<div class="card cash-offer">${gamePicker('player')}</div>`;
    const any = items.some((i) => i.available);
    const { leader, lead } = leadInfo();
    const headline = any
      ? `💰 You're up by ${lead}! Spend it?`
      : `💰 Team shop${leader.id === state.me.teamId && lead > 0 ? ` · up by ${lead}` : ''}`;
    const pickKey = { cashOut: `cashOut:${state.me.teamId}`, switchGame: 'switch' };
    return `<details class="card shop ${any ? 'cash-offer' : ''}" ${any ? 'open' : ''}>
      <summary class="dare-title">${headline}</summary>
      ${items
        .map(
          (i) => `<div class="shop-item">
            <div class="grow"><strong>${esc(i.name)}</strong> <span class="price">${esc(i.cost)}</span>
              <div class="small muted">${esc(i.what)}</div>
              ${i.available ? '' : `<div class="small why">${esc(i.reason)}</div>`}
            </div>
            <button data-pick="${pickKey[i.id]}" ${i.available ? '' : 'disabled'}>Buy</button>
          </div>`,
        )
        .join('')}
    </details>`;
  }

  function announcementBanner() {
    const a = state.announcement;
    if (!a || a.id === dismissedAnnouncement) return '';
    const t = a.teamId && team(a.teamId);
    return `<div class="announce" style="--c:${t ? t.color : 'var(--accent)'}">${esc(a.text)}</div>`;
  }

  function leadInfo() {
    const [a, b] = [...state.teams].sort((x, y) => y.score - x.score);
    return { leader: a, lead: a.score - b.score };
  }

  // What game screens get to work with.
  const gameCtx = (role) => ({
    state,
    esc,
    team,
    role,
    stream: (msg) => socket.emit('game:stream', msg),
    // For games that run on the phone itself and send a result in when they're done.
    act: (action, payload) => call('player:action', { action, payload }).then(handleResult),
    now: () => Date.now() + clockOffset,
  });

  // Everyone Vs. Mike has its own look and no teams: phones are controllers, and any screen
  // that isn't a player (the host's TV, or an extra TV) shows the board.
  const evmRole = () => (state.me ? 'player' : state.isHost ? 'host' : 'tv');
  function evmHtml() {
    document.body.style.removeProperty('--team');
    const look = state.game && state.game.view.settings.look === 'cartoon' ? '' : ' arcade';
    document.body.className = (state.me ? 'evm' : 'evm evm-big') + look;
    if (!state.game || !GameViews.evm) return '';
    return GameViews.evm[evmRole()](state.game.view, gameCtx(evmRole()));
  }

  function playerHtml() {
    const me = state.me;
    const myTeam = team(me.teamId);
    document.body.style.setProperty('--team', myTeam.color);
    // While a game runs, team + score shrink to one bar so the game sits at the top of the screen.
    const solo = soloOf();
    const top = state.game
      ? `<div class="mini-head">
          ${solo
            ? `<span class="team-pill solo">🙋 ${esc(me.name)}</span>
               <span class="mini-score">${solo.me ? `<b>${solo.me.points}</b> pt${solo.me.points === 1 ? '' : 's'} · ${ordinal(solo.me.place)} of ${solo.me.of}` : ''}</span>`
            : `<span class="team-pill">🔒 ${esc(myTeam.name)} · ${esc(me.name)}</span>
               <span class="mini-score">${state.teams.map((t) => `<b style="color:${t.color}">${t.score}</b>`).join(' – ')}</span>`}
        </div>
        <div class="mini-game muted small">Round ${state.game.round}: ${esc(state.game.name)} · game ${esc(state.code)}${
          state.plan.nextAt && state.plan.next ? `<br>Next up: ${esc(state.plan.next.name)} in <span data-until="${state.plan.nextAt}"></span>` : ''
        }</div>`
      : `<div class="team-banner">
          <div class="small">🔒 You're on</div>
          <div class="team-name">${esc(myTeam.name)}</div>
          <div class="small">${esc(me.name)} · game <strong>${esc(state.code)}</strong></div>
        </div>
        ${scoreboard()}
        ${gameHeader()}`;
    return `
      <section class="player">
        ${top}
        ${cashOutBanner(me.teamId)}
        ${!solo && (state.shop.some((i) => i.available) || !state.game) ? teamShop() : ''}
        <div class="game">${gameBody('player')}</div>
        ${solo ? `<details class="card roster"><summary>Leaderboard</summary>${soloBoard()}</details>` : ''}
        ${!solo && state.game && !state.shop.some((i) => i.available) ? teamShop() : ''}
        ${solo ? '' : `<details class="card roster"><summary>Your teammates (${myTeam.players.length})</summary>
          <ul>${myTeam.players.map((p) => `<li class="${p.connected ? '' : 'muted'}">${esc(p.name)}</li>`).join('')}</ul>
        </details>`}
      </section>`;
  }

  function hostCashOut() {
    const c = state.cashOut;
    if (c && c.status === 'voting') {
      return `<div class="card">
        ${cashOutBanner()}
        <p class="small muted">Written by ${esc(c.by)}. Nobody voting? Decide for them:</p>
        <div class="row">
          <button class="good" data-send="host" data-type="dareAccept">Accept for them</button>
          <button class="danger" data-send="host" data-type="dareReject">Reject for them</button>
          <button class="secondary" data-send="host" data-type="cashOutCancel">Cancel</button>
        </div>
      </div>`;
    }
    if (c) {
      return `<div class="card">
        ${cashOutBanner()}
        <div class="row">
          <button class="big good" data-send="host" data-type="cashOutDone">Dare done ✓</button>
          <button class="big secondary" data-send="host" data-type="cashOutCancel">Cancel</button>
        </div>
      </div>`;
    }
    const eligible = state.canCashOut.host;
    if (!eligible.length) return '';
    const t = team(eligible[0]);
    if (picking === `cashOut:${t.id}`) return `<div class="card">${dareComposer('host', t.id)}</div>`;
    return `<div class="card cash-offer"><div class="row">
      <span class="grow">💰 ${esc(t.name)} can cash out (up by ${leadInfo().lead})</span>
      <button data-pick="cashOut:${t.id}">Cash out for them</button>
    </div></div>`;
  }

  // Does the host need to look at the menu? (Shown as a dot on the menu button.)
  const hostNeeded = () => !!state.cashOut;

  function hostHtml() {
    // A host who plays sees their normal player screen with a slim bar to open the host menu.
    if (state.me && hostTab === 'play') {
      return `<div class="host-bar">
          <span class="small muted">You're the host</span>
          <button class="host-menu-btn" data-tab="host">⚙️ Host menu${hostNeeded() ? '<span class="attn"></span>' : ''}</button>
        </div>${playerHtml()}`;
    }
    const bar = state.me
      ? `<div class="host-bar sticky"><strong>⚙️ Host menu</strong><button class="host-menu-btn back" data-tab="play">← Back to the game</button></div>`
      : '';
    document.body.style.removeProperty('--team');
    const running = state.game && Date.now() + clockOffset - state.game.startedAt;
    return `
      ${bar}
      <section class="host">
        <div class="card code-card">
          <div class="muted small">Code word</div>
          <div class="code">${esc(state.code)}</div>
          <div class="muted small">Players go to <strong>${esc(location.host)}</strong> and enter this code</div>
          <img class="qr" src="/qr/${esc(state.code)}.svg" alt="QR code to join">
        </div>

        ${soloOf() ? `<div class="card">${soloBoard(20)}</div><p class="muted small">Team scores (kept as they are while it's every player for themselves):</p>` : ''}
        ${scoreboard()}

        ${hostCashOut()}

        <div class="card">
          <h2>Points</h2>
          ${state.teams
            .map(
              (t) => `<div class="row" style="--c:${t.color}">
                <span class="dot"></span><span class="grow">${esc(t.name)}</span>
                ${[-1, 1, 5]
                  .map((n) => `<button class="pill" data-send="host" data-type="addPoints" data-payload='${JSON.stringify({ teamId: t.id, points: n })}'>${n > 0 ? '+' : ''}${n}</button>`)
                  .join('')}
              </div>`,
            )
            .join('')}
        </div>

        <div class="card">
          ${gameHeader()}
          ${running > 60 * 60 * 1000 ? '<p class="nudge">This game has been going over an hour. Time for a new one?</p>' : ''}
          <div class="game">${gameBody('host')}</div>
          ${picking === 'hostSwitch'
            ? gamePicker('host')
            : `<div class="row quick-switch">
                <span class="grow small muted">Crowd bored?</span>
                <button class="secondary" data-send="host" data-type="randomGame" ${state.allGames.length > (state.game ? 1 : 0) ? '' : 'disabled'}>🎲 Random game</button>
                <button class="secondary" data-pick="hostSwitch">Switch…</button>
              </div>`}
        </div>

        ${planCard()}

        <div class="card">
          <h2>Pick the next game</h2>
          ${state.games
            .map(
              (g) => `<div class="game-pick">
                <div class="grow"><strong>${esc(g.name)}</strong><div class="muted small">${esc(g.description)}</div></div>
                <button data-send="host" data-type="setGame" data-payload='${JSON.stringify({ gameId: g.id })}' ${state.game && state.game.id === g.id ? 'disabled' : ''}>${state.game && state.game.id === g.id ? 'Playing' : 'Start'}</button>
              </div>`,
            )
            .join('')}
          ${state.game ? `<button class="link" data-send="host" data-type="setGame" data-payload='{"gameId":null}'>Stop game (intermission)</button>` : ''}
        </div>

        <div class="card">
          <h2>Teams</h2>
          <div class="teams">
            ${state.teams
              .map(
                (t) => `<div class="team-list" style="--c:${t.color}">
                  <div class="row"><strong class="grow">${esc(t.name)}</strong><button class="link" data-rename="${t.id}">rename</button></div>
                  <ul>${t.players
                    .map(
                      (p) => `<li class="${p.connected ? '' : 'muted'}">${esc(p.name)}${p.connected ? '' : ' (away)'}
                        <button class="x" title="Remove" data-remove="${p.id}" data-name="${esc(p.name)}">×</button></li>`,
                    )
                    .join('') || '<li class="muted">Nobody yet</li>'}</ul>
                </div>`,
              )
              .join('')}
          </div>
          ${state.me ? '' : '<button id="host-join" class="secondary" data-act="host-join">Join a team myself</button>'}
        </div>

        ${state.log.length ? `<div class="card"><h2>Recent points</h2><ul class="log">${state.log
          .map((l) => `<li><span class="dot" style="--c:${team(l.teamId).color}"></span>${l.points > 0 ? '+' : ''}${l.points} ${esc(team(l.teamId).name)} <span class="muted">${esc(l.reason)}</span></li>`)
          .join('')}</ul></div>` : ''}

        <div class="card">
          <h2>Team shop prices</h2>
          <div class="row"><span class="grow">Switch game costs</span>
            ${[10, 15, 20, 30]
              .map((n) => `<button class="pill ${state.switchPrice === n ? 'active' : ''}" data-send="host" data-type="setSwitchPrice" data-payload='{"price":${n}}'>${n}</button>`)
              .join('')}
          </div>
          <div class="row"><span class="grow">Teams can't switch until a game has run</span>
            ${[0, 10, 20, 30]
              .map((n) => `<button class="pill ${state.switchMinMinutes === n ? 'active' : ''}" data-send="host" data-type="setSwitchMinMinutes" data-payload='{"minutes":${n}}'>${n}m</button>`)
              .join('')}
          </div>
          <div class="row"><span class="grow">Lead needed to cash out</span>
            ${[5, 10, 15, 20]
              .map((n) => `<button class="pill ${state.cashOutLead === n ? 'active' : ''}" data-send="host" data-type="setCashOutLead" data-payload='{"lead":${n}}'>${n}</button>`)
              .join('')}
            <button class="pill ${[5, 10, 15, 20].includes(state.cashOutLead) ? '' : 'active'}" id="custom-lead" data-act="custom-lead">${[5, 10, 15, 20].includes(state.cashOutLead) ? '…' : state.cashOutLead}</button>
          </div>
        </div>

        <div class="card danger-zone">
          <h2>Wrap up</h2>
          <button id="reset-scores" class="secondary" data-act="reset-scores">Reset scores to 0</button>
          <button id="end-game" class="danger" data-act="end-game">End game for everyone</button>
          <p class="muted small">Ending the game unlocks everyone's phones so they can join a fresh game.</p>
        </div>
      </section>`;
  }

  function tvHtml() {
    document.body.className = 'tv-mode';
    return `
      <section class="tv">
        <header>
          <div><span class="muted">Join at</span> <strong>${esc(location.host)}</strong> <span class="muted">code</span> <strong class="code">${esc(state.code)}</strong></div>
          <img class="qr" src="/qr/${esc(state.code)}.svg" alt="">
        </header>
        ${soloOf() ? soloBoard(8) : scoreboard({ big: !state.game })}
        ${cashOutBanner()}
        ${gameHeader()}
        <div class="game">${gameBody('tv')}</div>
      </section>`;
  }

  function screenHtml() {
    if (state.mode === 'evm') return evmHtml();
    if (state.role === 'tv') return tvHtml();
    if (state.isHost) return hostHtml();
    if (state.me) return playerHtml();
    return '';
  }

  // A redraw between finger-down and finger-up swaps the button out from under the tap and
  // the browser drops it, so updates that land mid-tap wait until the tap has gone through.
  let pressing = false;
  let renderPending = false;
  let pressTimer = null;
  function releasePress() {
    clearTimeout(pressTimer);
    if (!pressing) return;
    pressing = false;
    if (renderPending) {
      renderPending = false;
      setTimeout(render, 0);
    }
  }
  app.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target.closest('canvas')) return; // drawing keeps its own canvas across redraws
      pressing = true;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(releasePress, 1500); // a long press or drag shouldn't freeze the screen
    },
    true
  );
  app.addEventListener('click', releasePress, true);
  // If no click follows (tap on blank space, a scroll), let go shortly after the finger lifts.
  for (const type of ['pointerup', 'pointercancel'])
    window.addEventListener(type, () => {
      if (!pressing) return;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(releasePress, 300);
    });

  function render() {
    if (!state) return;
    if (pressing) {
      renderPending = true;
      return;
    }
    renderGame();
    // Let the current game hook into the fresh DOM (e.g. re-attach a drawing canvas).
    const view = state.game && GameViews[state.game.id];
    if (view && view.mounted) view.mounted(state.game.view, gameCtx(state.mode === 'evm' ? evmRole() : state.role === 'tv' ? 'tv' : state.isHost && hostTab === 'host' ? 'host' : 'player'));
  }

  function renderGame() {
    const a = state.announcement;
    const html = (a && a.id !== dismissedAnnouncement ? announcementBanner() : '') + screenHtml();
    if (a && a.id !== dismissedAnnouncement && !announceTimer)
      announceTimer = setTimeout(() => {
        dismissedAnnouncement = a.id;
        announceTimer = null;
        render();
      }, Math.max(1000, 8000 - (Date.now() + clockOffset - a.at)));
    if (html === lastHtml) return;
    lastHtml = html;
    const focused = document.activeElement && document.activeElement.id && app.contains(document.activeElement) ? document.activeElement : null;
    const sel = focused && 'selectionStart' in focused ? [focused.selectionStart, focused.selectionEnd] : null;
    app.innerHTML = html;
    if (focused) {
      const el = document.getElementById(focused.id);
      if (el) {
        el.focus({ preventScroll: true });
        if (sel) el.setSelectionRange(sel[0], sel[1]);
      }
    }
  }

  // ---------- events ----------
  const handleResult = (res) => res && res.error && toast(res.error);

  // Pressing Enter in a text box clicks its submit button.
  app.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.id) return;
    const btn = document.querySelector(`[data-submit="${e.target.id}"]`);
    if (btn) {
      e.preventDefault();
      btn.click();
    }
  });

  app.addEventListener('input', (e) => {
    if (e.target.id) drafts[e.target.id] = e.target.value;
  });

  app.addEventListener('click', async (e) => {
    // A button that sends what was typed into a text box as a game action, then clears it.
    const submit = e.target.closest('[data-submit]');
    if (submit) {
      const id = submit.dataset.submit;
      const text = (drafts[id] || '').trim();
      if (!text) return;
      drafts[id] = '';
      const res = await call('player:action', { action: submit.dataset.action, payload: { text } });
      if (res.error) toast(res.error);
      const input = document.getElementById(id);
      if (input) {
        input.value = '';
        input.focus();
      }
      return;
    }
    const hostAct = e.target.closest('[data-act="host-join"], [data-act="custom-lead"], [data-act="reset-scores"], [data-act="end-game"]');
    if (hostAct) {
      const what = hostAct.dataset.act;
      if (what === 'host-join') {
        const name = prompt('Your name:');
        if (!name) return;
        const res = await call('player:join', { code: state.code, name });
        if (res.error) return toast(res.error);
        saveSession({ ...loadSession(), playerId: res.playerId, playerToken: res.playerToken });
        hostTab = 'play';
      } else if (what === 'custom-lead') {
        const lead = prompt('Lead needed to cash out:', state.cashOutLead);
        if (lead) call('host:action', { type: 'setCashOutLead', lead: Number(lead) }).then(handleResult);
      } else if (what === 'reset-scores') {
        if (confirm('Reset both scores to 0?')) call('host:action', { type: 'resetScores' }).then(handleResult);
      } else if (confirm('End the game for everyone? Teams and scores will be wiped.')) call('host:action', { type: 'endGame' });
      return;
    }
    const act = e.target.closest('[data-act="send-dare"]');
    if (act) {
      const dare = (drafts['dare-input'] || '').trim();
      const res =
        act.dataset.who === 'host'
          ? await call('host:action', { type: 'cashOut', teamId: act.dataset.team, dare })
          : await call('player:action', { action: 'cashOut', payload: { dare } });
      if (res.error) return toast(res.error);
      drafts['dare-input'] = '';
      picking = null;
      return render();
    }
    // Taps a game handles on the phone itself (e.g. choosing cards before submitting).
    const local = e.target.closest('[data-local]');
    if (local && state && state.game) {
      const view = GameViews[state.game.id];
      if (view && view.local) view.local(local.dataset, state.game.view);
      return render();
    }
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      hostTab = tab.dataset.tab;
      render();
      window.scrollTo(0, 0); // switching between the game and the host menu starts at the top
      return;
    }
    const pick = e.target.closest('[data-pick]');
    if (pick) {
      picking = pick.dataset.pick || null;
      return render();
    }
    const send = e.target.closest('[data-send]');
    if (send) {
      if (send.closest('.dare-picker')) picking = null;
      const payload = JSON.parse(send.dataset.payload || '{}');
      if (navigator.vibrate && send.dataset.vibrate) navigator.vibrate(60);
      if (send.dataset.send === 'host') call('host:action', { type: send.dataset.type, ...payload }).then(handleResult);
      else call('player:action', payload).then(handleResult);
      return;
    }
    const rename = e.target.closest('[data-rename]');
    if (rename) {
      const name = prompt('New team name:', team(rename.dataset.rename).name);
      if (name) call('host:action', { type: 'renameTeam', teamId: rename.dataset.rename, name }).then(handleResult);
      return;
    }
    const remove = e.target.closest('[data-remove]');
    if (remove && confirm(`Remove ${remove.dataset.name} from the game?`)) {
      call('host:action', { type: 'removePlayer', playerId: remove.dataset.remove }).then(handleResult);
    }
  });

  socket.on('state', (s) => {
    const prev = state;
    state = s;
    // Buzz the dared team's phones when a dare arrives.
    if (s.cashOut && !(prev && prev.cashOut) && s.me && s.me.teamId === s.cashOut.owedBy && navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (s.cashOut) picking = null;
    clockOffset = s.serverTime - Date.now();
    render();
  });

  socket.on('game:stream', (msg) => {
    const view = state && state.game && GameViews[state.game.id];
    if (view && view.onStream) view.onStream(msg, state.game.view);
  });

  socket.on('room:closed', () => {
    clearSession();
    history.replaceState(null, '', '/');
    renderHome();
    toast('The host ended the game');
  });

  socket.on('player:removed', () => {
    const s = loadSession();
    if (s && s.hostToken) {
      saveSession({ code: s.code, hostToken: s.hostToken });
      hostTab = 'host';
      return;
    }
    clearSession();
    renderHome();
    toast('The host removed you from the game');
  });

  // On every (re)connect, rejoin whatever this phone was part of.
  socket.on('connect', () =>
    rejoin().finally(() => {
      rejoinDone = true;
      markRejoined();
    })
  );
  async function rejoin() {
    const params = new URLSearchParams(location.search);
    const session = loadSession();
    if (session) {
      const res = await call('session:resume', session);
      if (!res.error) {
        // The player record may be gone (e.g. host removed us) while host access remains.
        if (!res.isPlayer && session.playerId) saveSession({ code: session.code, hostToken: session.hostToken });
        return;
      }
      if (res.error === NO_CONNECTION) return; // try again on the next reconnect; don't forget the game
      clearSession();
    }
    if (params.get('tv')) {
      const res = await call('tv:watch', { code: params.get('tv') });
      if (!res.error) return;
      toast(res.error);
    }
    if (!document.getElementById('join') && !document.getElementById('evm-join')) renderHome(params.get('code') || '', params.get('g') === 'evm' ? 'evm' : params.get('code') || params.has('classic') ? 'classic' : null);
  }

  const fmtLeft = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  function tick(onlyEmpty) {
    const now = Date.now() + clockOffset;
    for (const el of document.querySelectorAll(`[data-since]${onlyEmpty ? ':empty' : ''}`)) el.textContent = fmtElapsed(now - Number(el.dataset.since));
    for (const el of document.querySelectorAll(`[data-until]${onlyEmpty ? ':empty' : ''}`)) {
      const left = Number(el.dataset.until) - now;
      el.textContent = fmtLeft(left);
      el.classList.toggle('urgent', left < 10000);
    }
  }
  setInterval(() => tick(false), 1000);
  // Fill timers immediately after each render too.
  new MutationObserver(() => tick(true)).observe(app, { childList: true, subtree: true });
})();
