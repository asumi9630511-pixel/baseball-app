const app = {
  data: {
    players: JSON.parse(localStorage.getItem('bb_players') || '[]'),
    games: JSON.parse(localStorage.getItem('bb_games') || '[]'),
    results: JSON.parse(localStorage.getItem('bb_results') || '[]'),
    liveBook: JSON.parse(localStorage.getItem('bb_live_book') || 'null')
  },

  currentTab: 'games',

  init() {
    if (this.data.liveBook && this.data.liveBook.isActive) {
      this.renderScorebookGame();
    } else {
      this.switchTab('games');
    }
  },

  save() {
    localStorage.setItem('bb_players', JSON.stringify(this.data.players));
    localStorage.setItem('bb_games', JSON.stringify(this.data.games));
    localStorage.setItem('bb_results', JSON.stringify(this.data.results));
    if (this.data.liveBook) {
      localStorage.setItem('bb_live_book', JSON.stringify(this.data.liveBook));
    } else {
      localStorage.removeItem('bb_live_book');
    }
  },

  switchTab(tabId) {
    this.currentTab = tabId;
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.textContent.trim().includes(this.getTabText(tabId)));
    });

    const titleEl = document.getElementById('page-title');
    titleEl.textContent = this.getTabText(tabId);

    const content = document.getElementById('content');
    content.innerHTML = '';
    const template = document.getElementById(`tpl-${tabId}`);
    content.appendChild(template.content.cloneNode(true));

    if (tabId === 'games') this.renderGames();
    if (tabId === 'players') this.renderPlayers();
    if (tabId === 'stats') this.renderStats();
  },

  getTabText(tabId) {
    if (tabId === 'games') return '試合';
    if (tabId === 'players') return '選手';
    if (tabId === 'stats') return '成績';
    if (tabId === 'settings') return '設定';
    return '';
  },

  /* --- Data Management --- */
  exportData() {
    const backup = {
      version: 1,
      timestamp: Date.now(),
      data: this.data
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bb_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  importData(input) {
    const file = input.files[0];
    if (!file) return;

    if (!confirm('現在のデータは全て上書きされます。よろしいですか？')) {
      input.value = ''; // Reset
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result);
        if (!json.data || !Array.isArray(json.data.players)) {
          throw new Error('Invalid data format');
        }

        this.data = json.data;
        this.save();
        alert('データを復元しました');
        location.reload();
      } catch (err) {
        alert('ファイルの読み込みに失敗しました: ' + err.message);
      }
    };
    reader.readAsText(file);
  },

  /* --- Players --- */
  renderPlayers() {
    const list = document.getElementById('players-list');
    list.innerHTML = this.data.players.length ? '' : '<p style="text-align:center; color:var(--text-muted);">選手が登録されていません</p>';
    this.data.players.forEach(p => {
      const card = document.createElement('div');
      card.className = 'card';
      card.style.display = 'flex';
      card.style.justifyContent = 'space-between';
      card.style.alignItems = 'center';

      const num = p.number ? `<span style="color:var(--primary); margin-right:0.5rem;">#${p.number}</span>` : '';
      const th = p.throwHand || '右';
      const bh = p.batHand || '右';

      card.innerHTML = `
        <div>
          ${num}<strong>${p.name}</strong>
          <div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.25rem;">投:${th}  打:${bh}</div>
        </div>
        <div style="display:flex; gap:0.5rem;">
          <button class="btn" style="padding:0.25rem 0.5rem; font-size:0.8rem;" onclick="app.showEditPlayer(${p.id})">編集</button>
          <button class="btn btn-danger" style="padding:0.25rem 0.5rem; font-size:0.8rem;" onclick="app.deletePlayer(${p.id})">削除</button>
        </div>
      `;
      list.appendChild(card);
    });
  },

  showAddPlayer() {
    this.editingPlayerId = null; // Reset state
    const content = document.getElementById('content');
    content.innerHTML = `
      <div class="card">
        <h2 class="section-title">選手を追加</h2>
        <input type="text" id="p-name" placeholder="選手名 (必須)">
        <input type="number" id="p-number" placeholder="背番号">
        
        <div style="margin-bottom:1rem;">
          <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:0.5rem;">投</label>
          <div style="display:flex; gap:1rem;">
            <label><input type="radio" name="p-throw" value="右" checked> 右</label>
            <label><input type="radio" name="p-throw" value="左"> 左</label>
          </div>
        </div>

        <div style="margin-bottom:1rem;">
          <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:0.5rem;">打</label>
          <div style="display:flex; gap:1rem;">
            <label><input type="radio" name="p-bat" value="右" checked> 右</label>
            <label><input type="radio" name="p-bat" value="左"> 左</label>
            <label><input type="radio" name="p-bat" value="両"> 両</label>
          </div>
        </div>

        <div style="display:flex; gap:1rem; margin-top:1rem;">
          <button class="btn btn-block" onclick="app.switchTab('players')">キャンセル</button>
          <button class="btn btn-primary btn-block" id="btn-save-player" onclick="app.savePlayer()">保存</button>
        </div>
      </div>
    `;
    document.getElementById('page-title').textContent = '選手を追加';
  },

  showEditPlayer(id) {
    const p = this.data.players.find(x => x.id === id);
    if (!p) return;

    this.showAddPlayer(); // Load template

    this.editingPlayerId = id; // Set ID AFTER showAddPlayer resets it
    document.getElementById('page-title').textContent = '選手を編集';
    document.getElementById('btn-save-player').textContent = '更新'; // Change button text

    document.getElementById('p-name').value = p.name;
    document.getElementById('p-number').value = p.number;

    // Set Radio Buttons
    const throwRadios = document.getElementsByName('p-throw');
    throwRadios.forEach(r => { if (r.value === p.throwHand) r.checked = true; });

    const batRadios = document.getElementsByName('p-bat');
    batRadios.forEach(r => { if (r.value === p.batHand) r.checked = true; });
  },

  savePlayer() {
    const name = document.getElementById('p-name').value;
    const number = document.getElementById('p-number').value;
    const throwHand = document.querySelector('input[name="p-throw"]:checked').value;
    const batHand = document.querySelector('input[name="p-bat"]:checked').value;

    if (!name) return alert('選手名を入力してください');

    if (this.editingPlayerId) {
      // Update existing
      const p = this.data.players.find(x => x.id === this.editingPlayerId);
      if (p) {
        p.name = name;
        p.number = number;
        p.throwHand = throwHand;
        p.batHand = batHand;
      }
      this.editingPlayerId = null; // Reset
    } else {
      // Create new
      this.data.players.push({
        id: Date.now(),
        name,
        number,
        throwHand,
        batHand
      });
    }

    this.save();
    this.switchTab('players');
  },

  deletePlayer(id) {
    if (!confirm('この選手を削除します。紐づく成績も削除されます。よろしいですか？')) return;

    // Remove player
    this.data.players = this.data.players.filter(p => p.id !== id);

    // Cascade delete results
    this.data.results = this.data.results.filter(r => r.playerId !== id);

    this.save();
    this.renderPlayers();
    // Also update stats if we were on that tab, but simple re-render of current tab happens in switchTab or user navigation.
    // If we are on players tab, renderPlayers is sufficient.
  },

  /* --- Games --- */
  renderGames() {
    const list = document.getElementById('games-list');
    list.innerHTML = this.data.games.length ? '' : '<p style="text-align:center; color:var(--text-muted);">試合が登録されていません</p>';

    // Sort by date (newest first)
    const sortedGames = [...this.data.games].sort((a, b) => new Date(b.date) - new Date(a.date));

    sortedGames.forEach(g => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:0.8rem; color:var(--text-muted);">${g.date}</div>
            <div style="font-weight:700; margin:0.25rem 0;">vs ${g.opponentName || g.opponent || ''}</div>
          </div>
          <div style="font-size:1.5rem; font-weight:700;">${g.ourRuns} - ${g.oppRuns}</div>
        </div >
  <div style="display:flex; gap:0.5rem; margin-top:1rem;">
    <button class="btn btn-primary" style="flex:1; font-size:0.8rem;" onclick="app.showEntry(${g.id})">成績を入力</button>
    ${g.scorebookLogs ? `<button class="btn" style="flex:1; font-size:0.8rem; background:var(--accent); border-color:var(--accent);" onclick="app.loadScorebookForEdit(${g.id})">SB編集</button>` : ''}
    <button class="btn btn-danger" onclick="app.deleteGame(${g.id})">削除</button>
  </div>
`;
      list.appendChild(card);
    });
  },

  showAddGame() {
    const content = document.getElementById('content');
    content.innerHTML = `
      <div class="card">
        <h2 class="section-title">試合情報を入力</h2>
        <input type="date" id="g-date" value="${new Date().toISOString().split('T')[0]}">
        <input type="text" id="g-opp" placeholder="対戦相手チーム名">
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1rem;">
          <input type="number" id="g-our" placeholder="自チーム得点">
          <input type="number" id="g-opp-runs" placeholder="相手チーム得点">
        </div>
        <div style="display:flex; gap:1rem; margin-top:1rem;">
          <button class="btn btn-block" onclick="app.switchTab('games')">キャンセル</button>
          <button class="btn btn-primary btn-block" onclick="app.saveGame()">保存</button>
        </div>
      </div>
    `;
    document.getElementById('page-title').textContent = '試合を追加';
  },

  saveGame() {
    const date = document.getElementById('g-date').value;
    const opponentName = document.getElementById('g-opp').value;
    const ourRuns = document.getElementById('g-our').value || 0;
    const oppRuns = document.getElementById('g-opp-runs').value || 0;

    if (!opponentName) return alert('対戦相手を入力してください');

    const game = { id: Date.now(), date, opponentName, ourRuns, oppRuns };
    this.data.games.push(game);
    this.save();
    this.switchTab('games');
  },

  deleteGame(id) {
    if (!confirm('この試合を削除します。紐づく成績も削除されます。よろしいですか？')) return;

    // Remove game
    this.data.games = this.data.games.filter(g => g.id !== id);

    // Cascade delete results
    this.data.results = this.data.results.filter(r => r.gameId !== id);

    this.save();
    this.renderGames();
  },

  /* --- Entry Flow --- */
  showEntry(gameId) {
    if (this.data.players.length === 0) {
      return alert('先に選手を登録してください');
    }

    const content = document.getElementById('content');
    content.innerHTML = `
      <div class="card">
        <h2 class="section-title">参加選手を選択</h2>
        <div id="player-checklist" style="display:grid; gap:0.5rem; margin-bottom:1.5rem;">
          ${this.data.players.map(p => `
            <label class="card" style="display:flex; align-items:center; gap:1rem; margin-bottom:0; cursor:pointer;">
              <input type="checkbox" value="${p.id}" style="width:20px; height:20px; margin:0;">
              <span>${p.name}</span>
            </label>
          `).join('')}
        </div>
        <div style="display:flex; gap:1rem;">
          <button class="btn btn-block" onclick="app.switchTab('games')">戻る</button>
          <button class="btn btn-primary btn-block" onclick="app.startStatsEntry(${gameId})">次へ</button>
        </div>
      </div>
    `;
    document.getElementById('page-title').textContent = '成績入力 - STEP 1';
  },

  startStatsEntry(gameId) {
    const selectedIds = Array.from(document.querySelectorAll('#player-checklist input:checked')).map(el => parseInt(el.value));
    if (selectedIds.length === 0) return alert('選手を選択してください');

    this.entryStack = selectedIds;
    this.currentGameId = gameId;
    this.renderStep2();
  },

  renderStep2() {
    if (this.entryStack.length === 0) {
      this.switchTab('games');
      return;
    }

    const playerId = this.entryStack[0];
    const player = this.data.players.find(p => p.id === playerId);

    // Pre-fill Logic
    const existing = this.data.results.filter(r => r.gameId === this.currentGameId && r.playerId === playerId);

    let ab = 0, h = 0, rbi = 0, r = 0, bb = 0, hbp = 0, roe = 0, outs = 0, er = 0;
    let single = 0, double = 0, triple = 0, hr = 0;

    existing.forEach(evt => {
      if (['OUT', 'SINGLE', 'DOUBLE', 'TRIPLE', 'HR', 'ERROR'].includes(evt.type)) ab++;
      if (['SINGLE', 'DOUBLE', 'TRIPLE', 'HR'].includes(evt.type)) h++;

      if (evt.type === 'SINGLE') single++;
      if (evt.type === 'DOUBLE') double++;
      if (evt.type === 'TRIPLE') triple++;
      if (evt.type === 'HR') hr++;
      if (evt.type === 'ERROR') roe++;
      if (evt.type === 'BBHBP') bb++; // Cannot distinguish between BB/HBP in old schema, defaulting all to BB

      rbi += (evt.rbi || 0);
      r += (evt.r || 0);
      outs += (evt.outs || 0);
      er += (evt.er || 0);
    });

    const content = document.getElementById('content');
    content.innerHTML = `
      <div class="card">
        <h2 class="section-title">${player.name} の成績入力</h2>
        
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.75rem; margin-bottom:1rem;">
          <div>
            <label style="font-size:0.8rem; color:var(--text-muted);">打数 (AB)</label>
            <input type="number" id="e-ab" value="${ab}" min="0">
          </div>
          <div>
            <label style="font-size:0.8rem; color:var(--text-muted);">安打 (H)</label>
            <input type="number" id="e-h" value="${h}" min="0">
          </div>
        </div>

        <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:0.5rem;">安打内訳 (本数)</label>
        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:0.5rem; margin-bottom:1rem;">
          <div><label style="font-size:0.7rem;">二塁打</label><input type="number" id="e-2b" value="${double}" min="0"></div>
          <div><label style="font-size:0.7rem;">三塁打</label><input type="number" id="e-3b" value="${triple}" min="0"></div>
          <div><label style="font-size:0.7rem;">本塁打</label><input type="number" id="e-hr" value="${hr}" min="0"></div>
        </div>

        <label style="font-size:0.8rem; color:var(--text-muted); display:block; margin-bottom:0.5rem;">四死球・その他 (本数)</label>
        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:0.5rem; margin-bottom:1rem;">
          <div><label style="font-size:0.7rem;">四球</label><input type="number" id="e-bb" value="${bb}" min="0"></div>
          <div><label style="font-size:0.7rem;">死球</label><input type="number" id="e-hbp" value="${hbp}" min="0"></div>
          <div><label style="font-size:0.7rem;">エラー</label><input type="number" id="e-roe" value="${roe}" min="0"></div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.75rem; margin-bottom:1rem;">
          <div>
            <label style="font-size:0.8rem; color:var(--text-muted);">打点 (RBI)</label>
            <input type="number" id="e-rbi" value="${rbi}" min="0">
          </div>
          <div>
            <label style="font-size:0.8rem; color:var(--text-muted);">得点 (R)</label>
            <input type="number" id="e-r" value="${r}" min="0">
          </div>
        </div>

        <h2 class="section-title" style="margin-top:1rem; border-top:1px solid rgba(255,255,255,0.1); padding-top:1rem;">投手成績 (任意)</h2>
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.75rem;">
          <div>
            <label style="font-size:0.8rem; color:var(--text-muted);">アウト数</label>
            <input type="number" id="e-outs" placeholder="0" value="${outs > 0 ? outs : ''}" min="0">
          </div>
          <div>
            <label style="font-size:0.8rem; color:var(--text-muted);">自責点</label>
            <input type="number" id="e-er" placeholder="0" value="${er > 0 ? er : ''}" min="0">
          </div>
        </div>

        <div style="display:flex; gap:1rem; margin-top:1.5rem;">
          <button class="btn btn-primary btn-block" onclick="app.saveResult(${playerId})">保存して次へ</button>
        </div>
        <p style="text-align:center; font-size:0.8rem; color:var(--text-muted); margin-top:1rem;">残り ${this.entryStack.length} 人</p>
      </div>
    `;
    document.getElementById('page-title').textContent = '成績入力 - Summary';
  },

  /* Helper to generate N items */
  generateEvents(count, type, gameId, playerId, rbi = 0, r = 0) {
    const events = [];
    for (let i = 0; i < count; i++) {
      // Only attach RBI/R to the first item for now to avoid double counting, 
      // OR distribute them. Summary input has Total RBI/R.
      // We will sum them up in saveResult logic first, then create an event that holds the sums?
      // Wait, bb_results structure is array of objects. 
      // If I have 1 HR (1 RBI, 1 R). Event: type='HR', rbi=1, r=1.
      // If I have 2 1B (0 RBI, 0 R). Event 1: type='SINGLE', rbi=0...
      // The implementation below in saveResult handles distribution.
      events.push({
        id: Date.now() + Math.random(), // Ensure unique ID
        gameId,
        playerId,
        type,
        rbi: 0,
        r: 0,
        outs: 0,
        er: 0
      });
    }
    return events;
  },

  saveResult(playerId) {
    const ab = parseInt(document.getElementById('e-ab').value) || 0;
    const h = parseInt(document.getElementById('e-h').value) || 0;

    const double = parseInt(document.getElementById('e-2b').value) || 0;
    const triple = parseInt(document.getElementById('e-3b').value) || 0;
    const hr = parseInt(document.getElementById('e-hr').value) || 0;
    const single = h - double - triple - hr;

    const bb = parseInt(document.getElementById('e-bb').value) || 0;
    const hbp = parseInt(document.getElementById('e-hbp').value) || 0;
    const roe = parseInt(document.getElementById('e-roe').value) || 0;

    const rbi = parseInt(document.getElementById('e-rbi').value) || 0;
    const r = parseInt(document.getElementById('e-r').value) || 0;

    const outsPitched = parseInt(document.getElementById('e-outs').value) || 0;
    const er = parseInt(document.getElementById('e-er').value) || 0;

    // Validation
    if (single < 0) return alert('安打内訳の合計が安打数を超えています');
    if (ab < (h + roe)) return alert('打数が安打+エラーより少ないです (AB >= H + ROE)');

    // Generate Events for Batting
    const newEvents = [];

    // Add Hits
    for (let i = 0; i < hr; i++) newEvents.push({ type: 'HR' });
    for (let i = 0; i < triple; i++) newEvents.push({ type: 'TRIPLE' });
    for (let i = 0; i < double; i++) newEvents.push({ type: 'DOUBLE' });
    for (let i = 0; i < single; i++) newEvents.push({ type: 'SINGLE' });

    // Add ROE (Counts to AB)
    for (let i = 0; i < roe; i++) newEvents.push({ type: 'ERROR' });

    // Add Outs (Remaining AB)
    const outCount = ab - (h + roe);
    for (let i = 0; i < outCount; i++) newEvents.push({ type: 'OUT' });

    // Add Non-AB Events
    for (let i = 0; i < bb; i++) newEvents.push({ type: 'BBHBP' }); // Map BB to BBHBP per existing schema
    for (let i = 0; i < hbp; i++) newEvents.push({ type: 'BBHBP' }); // Map HBP to BBHBP per existing schema

    // If no events generated (e.g. 0 AB, 0 BB), create at least one dummy event if RBI/R exist?
    // Or if Pitching exists?
    // If absolutely nothing happened, do we save? Yes, to clear old data.

    // Assign stats (RBI, R, Pitching) to the first event if exists
    // If no events, create a dummy 'OUT' event? No, 0 AB 0 Stats is valid (did not play?).
    // But if they have RBI without AB (e.g. SF), we need an event.
    // SF is not in the schema. Usually counts as OUT in this simple schema (AB increases).
    // If user inputs RBI=1, AB=0. -> They must have had a PA.
    // For this simple app, we assume user enters AB=1 for SF (resulting in reduced AVG).
    // Or if they enter AB=0, RBI=1 -> We need a placeholder event?
    // Let's create a 'OUT' event if nothing else exists but stats do?
    // Actually, let's just create a special event type 'NOTE' or just attach to a dummy 'OUT' if needed.
    // However, simplest is: if newEvents is empty, but (rbi>0 || r>0 || outsPitched>0), create 1 'OUT' event (AB=1)?
    // No, that messes up AB.
    // If newEvents is empty, we just won't save batting stats. Pitching stats might need an event?
    // Let's ensure at least one object exists if there are *any* stats.
    if (newEvents.length === 0 && (outsPitched > 0 || er > 0)) {
      newEvents.push({ type: 'Generated_PitchingOnly' }); // Type logic handles only specific strings for BATTING stats
    }

    // Attach aggregated stats to the first event
    if (newEvents.length > 0) {
      newEvents[0].rbi = rbi;
      newEvents[0].r = r;
      newEvents[0].outs = outsPitched;
      newEvents[0].er = er;

      // Fill defaults for others
      for (let i = 1; i < newEvents.length; i++) {
        newEvents[i].rbi = 0;
        newEvents[i].r = 0;
        newEvents[i].outs = 0;
        newEvents[i].er = 0;
      }

      // Finalize objects
      const finalEvents = newEvents.map(evt => ({
        id: Date.now() + Math.random(),
        gameId: this.currentGameId,
        playerId: playerId,
        type: evt.type || 'OUT', // Fallback
        rbi: evt.rbi || 0,
        r: evt.r || 0,
        outs: evt.outs || 0,
        er: evt.er || 0
      }));

      // Remove OLD results for this player/game combo
      this.data.results = this.data.results.filter(r => !(r.gameId === this.currentGameId && r.playerId === playerId));

      // Add NEW results
      this.data.results.push(...finalEvents);
      this.save();
    }

    this.entryStack.shift();
    this.renderStep2();
  },

  /* --- Scorebook Mode Logic --- */

  startScorebookSetup() {
    this.currentTab = 'scorebook-setup';
    const content = document.getElementById('content');
    content.innerHTML = '';
    const template = document.getElementById('tpl-scorebook-setup');
    content.appendChild(template.content.cloneNode(true));
    document.getElementById('page-title').textContent = '試合開始 - メンバー選択';

    const list = document.getElementById('sb-player-select');
    list.innerHTML = this.data.players.map(p => `
      <label class="card" style="display:flex; align-items:center; gap:1rem; margin-bottom:0; cursor:pointer;">
        <input type="checkbox" value="${p.id}" style="width:20px; height:20px; margin:0;" 
          ${(this.data.liveBook && this.data.liveBook.orders && this.data.liveBook.orders.includes(p.id)) ? 'checked' : ''}>
        <span>${p.name} <small style="color:var(--text-muted); margin-left:0.5rem;">#${p.number || '-'}</small></span>
      </label>
    `).join('');
  },

  addTempPlayerSB() {
    const name = document.getElementById('sb-temp-player-name').value;
    if (!name) return alert('名前を入力してください');
    const newPlayer = { id: Date.now(), name, number: '', temp: true };
    this.data.players.push(newPlayer);
    this.save();
    this.startScorebookSetup();
  },

  proceedToOrderSB() {
    const selectedIds = Array.from(document.querySelectorAll('#sb-player-select input:checked')).map(el => parseInt(el.value));
    if (selectedIds.length < 9) {
      if (!confirm('メンバーが9人未満です。続行しますか？')) return;
    }
    this.tempOpponentName = document.getElementById('sb-opponent-name').value;
    this.tempOrderIds = selectedIds;
    this.renderScorebookOrder();
  },

  renderScorebookOrder() {
    this.currentTab = 'scorebook-order';
    const content = document.getElementById('content');
    content.innerHTML = '';
    const template = document.getElementById('tpl-scorebook-order');
    content.appendChild(template.content.cloneNode(true));
    document.getElementById('page-title').textContent = this.isEditingLiveOrder ? '打順変更' : '試合開始 - 打順決定';

    if (this.isEditingLiveOrder) {
      content.querySelector('.btn-primary').textContent = '変更を保存';
      content.querySelector('.btn-primary').onclick = () => app.startScorebookGame();
    }

    const list = document.getElementById('sb-order-list');
    list.innerHTML = this.tempOrderIds.map((pid, idx) => {
      const p = this.data.players.find(x => x.id === pid);
      return `
        <div class="order-item">
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <div class="order-num">${idx + 1}</div>
            <div>${p.name}</div>
          </div>
          <div class="order-ctrl">
            <button class="btn-xs" onclick="app.moveOrderSB(${idx}, -1)">▲</button>
            <button class="btn-xs" onclick="app.moveOrderSB(${idx}, 1)">▼</button>
          </div>
        </div>
      `;
    }).join('');
  },

  moveOrderSB(idx, dir) {
    if (idx + dir < 0 || idx + dir >= this.tempOrderIds.length) return;
    const item = this.tempOrderIds[idx];
    this.tempOrderIds.splice(idx, 1);
    this.tempOrderIds.splice(idx + dir, 0, item);
    this.renderScorebookOrder();
  },

  startScorebookGame() {
    if (this.isEditingLiveOrder) {
      // Just update orders and return
      if (this.data.liveBook) {
        this.data.liveBook.orders = [...this.tempOrderIds];
        this.save();
        this.isEditingLiveOrder = false;
        this.renderScorebookGame();
        return;
      }
    }

    if (this.data.liveBook && this.data.liveBook.isActive) {
      if (!confirm('進行中の試合データがあります。上書きして新しい試合を開始しますか？')) {
        this.renderScorebookGame();
        return;
      }
    }

    // Default New Game
    let gameId = Date.now();
    let score = { our: 0, opp: 0 };
    let logs = [];

    // If we are editing an EXISTING finalized game (Re-edit mode)
    if (this.reEditGameId) {
      gameId = this.reEditGameId;
      const existingGame = this.data.games.find(g => g.id === gameId);
      if (existingGame) {
        score = { our: existingGame.ourRuns, opp: existingGame.oppRuns };
        logs = existingGame.scorebookLogs || [];
      }
      this.reEditGameId = null; // Clear flag
    } else {
      // Create new Game Record immediately
      this.data.games.push({
        id: gameId,
        date: new Date().toISOString().split('T')[0],
        opponentName: this.tempOpponentName || 'SCOREBOOK LIVE',
        ourRuns: 0,
        oppRuns: 0
      });
    }

    this.data.liveBook = {
      isActive: true,
      id: gameId,
      startTime: Date.now(),
      orders: this.tempOrderIds,
      logs: logs,
      score: score,
      currentBatterIndex: 0
    };

    // Calculate current batter index based on logs if re-editing
    if (logs.length > 0) {
      const lastLog = logs[logs.length - 1];
      const lastIdx = this.data.liveBook.orders.indexOf(lastLog.playerId);
      if (lastIdx >= 0) {
        this.data.liveBook.currentBatterIndex = (lastIdx + 1) % this.data.liveBook.orders.length;
      }
    }

    this.save();
    this.renderScorebookGame();
  },

  renderScorebookGame() {
    if (!this.data.liveBook || !this.data.liveBook.isActive) {
      this.switchTab('games');
      return;
    }

    this.currentTab = 'scorebook-main';
    const content = document.getElementById('content');
    content.innerHTML = '';
    const template = document.getElementById('tpl-scorebook-main');
    content.appendChild(template.content.cloneNode(true));
    document.getElementById('page-title').textContent = 'スコアブック入力';

    this.updateScorebookTable();
    this.updateScorebookInfo();
  },

  updateScorebookInfo() {
    const book = this.data.liveBook;
    document.getElementById('sb-score-our').textContent = book.score.our;
    document.getElementById('sb-score-opp').textContent = book.score.opp;

    // Current Batter Info
    const batterId = book.orders[book.currentBatterIndex];
    if (batterId) {
      const p = this.data.players.find(x => x.id === batterId);
      document.getElementById('sb-current-batter-info').innerHTML =
        `<span style="color:var(--text-muted); font-size:0.8rem;">次:</span> ${book.currentBatterIndex + 1}. ${p.name}`;
    }
  },

  updateScore(deltaOur, deltaOpp) {
    const book = this.data.liveBook;
    book.score.our = Math.max(0, book.score.our + deltaOur);
    book.score.opp = Math.max(0, book.score.opp + deltaOpp);
    this.save();
    this.updateScorebookInfo();
  },

  updateScorebookTable() {
    const book = this.data.liveBook;
    const tableHead = document.getElementById('sb-table-head');
    const tableBody = document.getElementById('sb-table-body');

    // Dynamic Max Column
    let maxCol = 5;
    book.logs.forEach(l => {
      if (l.col >= maxCol) maxCol = l.col + 1;
    });
    // Ensure current batter's next slot is visible
    const currentBatterRuns = book.logs.filter(l => l.playerId === book.orders[book.currentBatterIndex]);
    const nextCol = currentBatterRuns.length > 0 ? Math.max(...currentBatterRuns.map(l => l.col)) + 1 : 1;
    if (nextCol > maxCol) maxCol = nextCol;

    // Header
    let headHtml = '<th class="sticky-col">打者</th>';
    for (let i = 1; i <= maxCol; i++) {
      headHtml += `<th>${i}</th>`;
    }
    tableHead.innerHTML = headHtml;

    // Body
    tableBody.innerHTML = book.orders.map((pid, idx) => {
      const p = this.data.players.find(x => x.id === pid);
      let rowHtml = `<tr><td class="sticky-col"><small>${idx + 1}.</small> ${p.name}</td>`;

      for (let i = 1; i <= maxCol; i++) {
        const log = book.logs.find(l => l.playerId === pid && l.col === i);

        const playerLogs = book.logs.filter(l => l.playerId === pid);
        const pNextCol = playerLogs.length > 0 ? Math.max(...playerLogs.map(l => l.col)) + 1 : 1;

        let cellClass = '';
        if (idx === book.currentBatterIndex && i === pNextCol) {
          cellClass = 'active-cell';
        }

        let content = '';
        if (log) {
          content = `<div style="font-weight:bold; color:${this.getResultColor(log.type)}">${this.getResultShort(log.type)}</div>`;
          if (log.rbi > 0) content += `<div style="font-size:0.7rem; color:var(--accent);">+${log.rbi}</div>`;
        }

        rowHtml += `<td class="${cellClass}" onclick="app.editScorebookCell(${pid}, ${i})">${content}</td>`;
      }
      rowHtml += '</tr>';
      return rowHtml;
    }).join('');

    // Auto Scroll to right if needed (e.g. col > 5)
    // const container = document.querySelector('.sb-table-container');
    // if(maxCol > 5) container.scrollLeft = container.scrollWidth;
  },

  getResultShort(type) {
    const map = {
      'SINGLE': 'H', 'DOUBLE': '2B', 'TRIPLE': '3B', 'HR': 'HR',
      'BB': 'BB', 'HBP': 'HBP', 'ERROR': 'E', 'ROE': 'ROE',
      'GO': 'GO', 'FO': 'FO', 'K': 'K', 'GIDP': 'DP',
      'SF': 'SF', 'SH': 'SH'
    };
    return map[type] || type;
  },

  getResultColor(type) {
    if (['SINGLE', '2B', '3B', 'HR'].includes(type)) return 'var(--accent)';
    if (['BB', 'HBP', 'E', 'ROE'].includes(type)) return 'var(--primary)';
    return 'var(--text-muted)';
  },

  handleInput(type) {
    this.pendingType = type;
    document.getElementById('sb-rbi-modal').style.display = 'flex';
  },

  commitRBI(rbi) {
    document.getElementById('sb-rbi-modal').style.display = 'none';
    const book = this.data.liveBook;
    const batterId = book.orders[book.currentBatterIndex];

    const playerLogs = book.logs.filter(l => l.playerId === batterId);
    const col = playerLogs.length > 0 ? Math.max(...playerLogs.map(l => l.col)) + 1 : 1;

    book.logs.push({
      playerId: batterId,
      col: col,
      type: this.pendingType,
      rbi: rbi,
      timestamp: Date.now()
    });

    book.currentBatterIndex = (book.currentBatterIndex + 1) % book.orders.length;

    this.save();
    this.updateScorebookTable();
    this.updateScorebookInfo();
  },

  undoLastLog() {
    const book = this.data.liveBook;
    if (book.logs.length === 0) return;

    book.logs.sort((a, b) => b.timestamp - a.timestamp);
    const last = book.logs.shift();

    const idx = book.orders.indexOf(last.playerId);
    if (idx >= 0) book.currentBatterIndex = idx;

    this.save();
    this.updateScorebookTable();
    this.updateScorebookInfo();
  },

  showScorebookMenu() {
    const action = prompt('メニュー:\n1. 試合終了 (確定)\n2. 打順変更\n3. キャンセル', '3');
    if (action === '1') {
      this.finalizeScorebookGame();
    } else if (action === '2') {
      this.editScorebookOrder();
    }
  },

  editScorebookOrder() {
    const book = this.data.liveBook;
    this.tempOrderIds = [...book.orders];
    this.isEditingLiveOrder = true;
    this.renderScorebookOrder();
  },

  finalizeScorebookGame() {
    if (!confirm('試合を終了し、結果を確定しますか？')) return;

    const book = this.data.liveBook;
    const gameId = book.id;

    // 1. Update Game Record (Score, Opponent, Logs)
    const game = this.data.games.find(g => g.id === gameId);
    if (game) {
      game.ourRuns = book.score.our;
      game.oppRuns = book.score.opp;
      game.scorebookLogs = book.logs; // Save Logs!
      game.orders = book.orders; // Save active orders too just in case
    } else {
      // Should exist, but if not
      this.data.games.push({
        id: gameId,
        date: new Date().toISOString().split('T')[0],
        opponentName: 'SCOREBOOK LIVE',
        ourRuns: book.score.our,
        oppRuns: book.score.opp,
        scorebookLogs: book.logs,
        orders: book.orders
      });
    }

    // 2. Clear OLD Results for this game (Re-aggregation)
    this.data.results = this.data.results.filter(r => r.gameId !== gameId);

    // 3. Aggregate Stats Loop
    const statsByPlayer = {};
    // Init stats for all players in order
    book.orders.forEach(pid => {
      statsByPlayer[pid] = {
        playerId: pid,
        gameId: gameId,
        ab: 0, h: 0, single: 0, double: 0, triple: 0, hr: 0,
        bb: 0, hbp: 0, roe: 0, e: 0,
        k: 0, go: 0, fo: 0,
        sf: 0, sh: 0, gidp: 0,
        rbi: 0
      };
    });

    book.logs.forEach(l => {
      if (!statsByPlayer[l.playerId]) {
        // Player might not be in initial orders if substituted (future proofing), init if needed
        statsByPlayer[l.playerId] = {
          playerId: l.playerId,
          gameId: gameId,
          ab: 0, h: 0, single: 0, double: 0, triple: 0, hr: 0,
          bb: 0, hbp: 0, roe: 0, e: 0,
          k: 0, go: 0, fo: 0,
          sf: 0, sh: 0, gidp: 0,
          rbi: 0
        };
      }

      const s = statsByPlayer[l.playerId];
      s.rbi += (l.rbi || 0);

      const t = l.type;
      // HITS
      if (['SINGLE', '2B', '3B', 'HR'].includes(t)) {
        s.ab++;
        s.h++;
        if (t === 'SINGLE') s.single++;
        if (t === '2B') s.double++;
        if (t === '3B') s.triple++;
        if (t === 'HR') s.hr++;
      }
      // OUTS that count for AB
      else if (['GO', 'FO', 'K', 'GIDP', 'ROE', 'E', 'ERROR'].includes(t)) {
        s.ab++;
        if (t === 'K') s.k++;
        if (t === 'GO') s.go++;
        if (t === 'FO') s.fo++;
        if (t === 'GIDP') s.gidp++;
        if (t === 'ROE' || t === 'E' || t === 'ERROR') { s.roe++; s.e++; } // Simple E/ROE mapping
      }
      // NON-AB
      else if (['BB', 'HBP', 'SF', 'SH'].includes(t)) {
        if (t === 'BB') s.bb++;
        if (t === 'HBP') s.hbp++;
        if (t === 'SF') s.sf++;
        if (t === 'SH') s.sh++;
      }
    });

    // 4. Convert to bb_results format (Events)
    const newResults = [];
    Object.values(statsByPlayer).forEach(s => {
      // Create dummy events to support existing schema (which is array of events)
      // We'll create one event per count to maintain compatibility with "count" logic if any
      for (let i = 0; i < s.hr; i++) newResults.push(this.createEvent(gameId, s.playerId, 'HR'));
      for (let i = 0; i < s.triple; i++) newResults.push(this.createEvent(gameId, s.playerId, 'TRIPLE'));
      for (let i = 0; i < s.double; i++) newResults.push(this.createEvent(gameId, s.playerId, 'DOUBLE'));
      for (let i = 0; i < s.single; i++) newResults.push(this.createEvent(gameId, s.playerId, 'SINGLE'));

      for (let i = 0; i < s.k; i++) newResults.push(this.createEvent(gameId, s.playerId, 'OUT'));
      for (let i = 0; i < s.go; i++) newResults.push(this.createEvent(gameId, s.playerId, 'OUT'));
      for (let i = 0; i < s.fo; i++) newResults.push(this.createEvent(gameId, s.playerId, 'OUT'));
      // GIDP is OUT for AVG, but separate recorded
      for (let i = 0; i < s.gidp; i++) newResults.push(this.createEvent(gameId, s.playerId, 'OUT'));

      for (let i = 0; i < s.roe; i++) newResults.push(this.createEvent(gameId, s.playerId, 'ERROR'));

      for (let i = 0; i < s.bb; i++) newResults.push(this.createEvent(gameId, s.playerId, 'BB'));
      for (let i = 0; i < s.hbp; i++) newResults.push(this.createEvent(gameId, s.playerId, 'HBP')); // Existing uses BBHBP? let's separate if supported or fallback
      // Prior logic mapped to BBHBP?
      // Let's use BBHBP for compatibility with existing `renderStats` if it expects that
      // Checking renderStats: keys on 'BBHBP'? No, it keys on r.type strings.
      // "if (['BB', 'HBP', ...].includes(r.type))" -> Wait, existing `saveResult` used 'BBHBP'.
      // `renderStats` in 946 doesn't seem to count BB/HBP for anything but display?
      // Wait, `renderStats` (line 927) doesn't calculate OBP. It just lists H and AVG.
      // It lists "PA" (Plate Appearances).
      // So we just need events that exist.

      for (let i = 0; i < s.sf; i++) newResults.push(this.createEvent(gameId, s.playerId, 'SF'));
      for (let i = 0; i < s.sh; i++) newResults.push(this.createEvent(gameId, s.playerId, 'SH'));

      // Attach total RBI to the first event of this player
      if (newResults.length > 0) {
        const pEvents = newResults.filter(e => e.playerId === s.playerId);
        if (pEvents.length > 0) pEvents[0].rbi = s.rbi;
      } else if (s.rbi > 0) {
        // If no events (e.g. only outs not recorded? no, OUT is recorded), but RBI exists?
        // Unlikely with AB counting.
        // Create a placeholder if needed.
      }
    });

    this.data.results.push(...newResults);

    // 5. Clean Up
    this.data.liveBook = null;
    this.save();
    alert('試合終了・保存しました');
    this.switchTab('games');
  },

  createEvent(gameId, playerId, type) {
    // Map internal types to schema types if needed
    // The current schema seems to use text like 'SINGLE' or 'OUT'
    return {
      id: Date.now() + Math.random(),
      gameId,
      playerId,
      type,
      rbi: 0, r: 0, outs: 0, er: 0
    };
  },

  editScorebookCell(playerId, col) {
    const book = this.data.liveBook;
    const log = book.logs.find(l => l.playerId === playerId && l.col === col);

    if (!log) return; // Can't edit empty cell yet, or maybe allow adding? "Input mode matches cell"? 
    // Requirement: "選択セルの 結果/打点 を編集・クリア"

    const action = prompt(`編集 (${this.getResultShort(log.type)})\n1. クリア (削除)\n2. 打点変更\n3. キャンセル`, '3');
    if (action === '1') {
      book.logs = book.logs.filter(l => l !== log);
      this.save();
      this.updateScorebookTable();
    } else if (action === '2') {
      const newRbi = prompt('打点 (0-4)', log.rbi);
      if (newRbi !== null) {
        log.rbi = parseInt(newRbi) || 0;
        this.save();
        this.updateScorebookTable();
      }
    }
  },

  loadScorebookForEdit(gameId) {
    const game = this.data.games.find(g => g.id === gameId);
    if (!game) return;
    if (!game.scorebookLogs) return alert('この試合にはスコアブック詳細データがありません');

    this.reEditGameId = gameId; // Flag to tell startScorebookGame to load existing

    // We also need orders.
    this.tempOrderIds = game.orders || [];
    // If no orders saved (legacy), we can't easily reconstruction without guessing.
    // But we just added orders saving.

    if (this.tempOrderIds.length === 0) return alert('打順データが見つかりません');

    this.currentTab = 'scorebook-setup'; // or order?
    // Let's go straight to Order screen to confirm/edit order?
    this.isEditingLiveOrder = false; // Reset
    this.renderScorebookOrder(); // Allow reordering if really needed, then Start
  },

  /* --- Stats --- */
  renderStats() {
    const bTable = document.querySelector('#batting-stats tbody');
    const pTable = document.querySelector('#pitching-stats tbody');
    bTable.innerHTML = '';
    pTable.innerHTML = '';

    const playerStats = {};

    this.data.results.forEach(r => {
      if (!playerStats[r.playerId]) {
        playerStats[r.playerId] = {
          name: this.data.players.find(p => p.id === r.playerId)?.name || '不明',
          pa: 0, ab: 0, h: 0, hr: 0, bb: 0, hbp: 0, tb: 0, rbi: 0, outs: 0, er: 0
        };
      }
      const s = playerStats[r.playerId];
      s.pa++;

      const isAB = ['OUT', 'SINGLE', 'DOUBLE', 'TRIPLE', 'HR', 'ERROR'].includes(r.type);
      if (isAB) s.ab++;

      if (r.type === 'SINGLE') { s.h++; s.tb += 1; }
      if (r.type === 'DOUBLE') { s.h++; s.tb += 2; }
      if (r.type === 'TRIPLE') { s.h++; s.tb += 3; }
      if (r.type === 'HR') { s.h++; s.hr++; s.tb += 4; }

      if (r.type === 'BB') s.bb++;
      if (r.type === 'HBP') s.hbp++;
      if (r.type === 'BBHBP') s.bb++; // Legacy support: Treat all generic BBHBP as BB

      s.rbi += (r.rbi || 0);
      s.outs += (r.outs || 0);
      s.er += (r.er || 0);
    });

    Object.values(playerStats).forEach(s => {
      // Batting Row
      const avg = s.ab > 0 ? (s.h / s.ab).toFixed(3).replace(/^0/, '') : '.000';
      const slg = s.ab > 0 ? (s.tb / s.ab).toFixed(3).replace(/^0/, '') : '.000';
      const walkHbp = s.bb + s.hbp;
      const bRow = `<tr>
        <td>${s.name}</td>
        <td>${avg}</td>
        <td>${s.pa}</td>
        <td>${s.h}</td>
        <td>${s.hr}</td>
        <td>${s.bb}</td>
        <td>${walkHbp}</td>
        <td>${slg}</td>
        <td>${s.rbi}</td>
      </tr>`;
      bTable.innerHTML += bRow;

      // Pitching Row (only if they pitched)
      if (s.outs > 0) {
        const era = (s.er * 27 / s.outs).toFixed(2);
        const pRow = `<tr><td>${s.name}</td><td>${era}</td><td>${s.outs}</td><td>${s.er}</td></tr>`;
        pTable.innerHTML += pRow;
      }
    });

    if (!Object.keys(playerStats).length) {
      bTable.innerHTML = '<tr><td colspan="5" style="text-align:center;">成績データがありません</td></tr>';
      pTable.innerHTML = '<tr><td colspan="4" style="text-align:center;">成績データがありません</td></tr>';
    }
  }
};

app.init();
window.app = app;
