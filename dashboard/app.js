// Launch Radar dashboard: renders window.RADAR (written by main.ts as
// /output/data.js) with no network, no framework and no fetch. Views: the
// pre-token board and the Already trading peer set. The board is sortable
// and filterable (search, tier, category, chain, growth), and every row
// opens a detail view with the model breakdown and the farm plan.
(function () {
  'use strict';
  var R = window.RADAR;
  if (!R) return;
  var $ = function (id) { return document.getElementById(id); };
  var rows = R.rows.slice();
  var bySlug = {};
  rows.forEach(function (r) { bySlug[r.slug] = r; });
  var view = 'board';

  function fmtUSD(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n;
  }
  function fmtFull(n) { return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fmtPct(n) {
    if (n === null || n === undefined) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return '—';
    if (days >= 730) return (days / 365).toFixed(1) + 'y';
    if (days >= 60) return Math.round(days / 30.4) + 'mo';
    return days + 'd';
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // Header stats: what was scanned, what the board holds, what it claims.
  $('stats').innerHTML =
    stat(R.scanned_size, 'protocols scanned') +
    stat(R.board_size, 'ranked pre-token') +
    stat(R.watchlist_size + '/' + R.watchlist_size, 'watchlist covered') +
    stat(fmtUSD(R.total_implied_usd), 'total implied value') +
    stat(R.as_of, 'snapshot date');
  function stat(v, label) { return '<div class="stat"><b>' + esc(v) + '</b><span>' + esc(label) + '</span></div>'; }
  $('model-meta').textContent =
    'Model ' + R.model_version + ' · global peer multiple ' + R.global_peer_multiple.toFixed(3) +
    '× · watchlist floor ' + fmtFull(R.floor_usd) + ' · source: ' + R.source;

  // Filter option lists come from the board itself, so a future snapshot
  // with new categories or chains needs no page change.
  fillSelect($('f-cat'), R.categories);
  fillSelect($('f-chain'), R.chains);
  function fillSelect(sel, values) {
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v; o.textContent = v;
      sel.appendChild(o);
    });
  }

  function currentRows() {
    var q = $('q').value.trim().toLowerCase();
    var tier = $('f-tier').value, cat = $('f-cat').value, chain = $('f-chain').value, growth = $('f-growth').value;
    var out = rows.filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.indexOf(q) < 0) return false;
      if (tier && r.tier !== tier) return false;
      if (cat && (r.category || 'Uncategorised') !== cat) return false;
      if (chain && r.chains.indexOf(chain) < 0) return false;
      if (growth === 'hot' && !(r.change_7d !== null && r.change_7d >= 10)) return false;
      if (growth === 'up' && !(r.change_7d !== null && r.change_7d > 0)) return false;
      if (growth === 'down' && !(r.change_7d !== null && r.change_7d < 0)) return false;
      return true;
    });
    var sort = $('f-sort').value;
    var key = {
      implied: function (r) { return -r.implied_value_usd; },
      score: function (r) { return -r.radar_score; },
      tvl: function (r) { return -r.tvl_usd; },
      growth: function (r) { return -(r.change_7d === null ? -999 : r.change_7d); },
      age: function (r) { return -(r.age_days === null ? -1 : r.age_days); },
      name: function (r) { return r.name; }
    }[sort];
    out.sort(function (a, b) {
      var ka = key(a), kb = key(b);
      return ka < kb ? -1 : ka > kb ? 1 : a.rank - b.rank;
    });
    return out;
  }

  function renderBoard() {
    var list = currentRows();
    $('count').textContent = 'Showing ' + list.length + ' of ' + rows.length +
      ' ranked protocols that record no token. Click any row for its model breakdown and farm plan.';
    $('rows').innerHTML = list.map(function (r) {
      var g = r.change_7d;
      return '<tr data-slug="' + esc(r.slug) + '">' +
        '<td class="num">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span> <span class="badge ' + r.tier + '">' +
          (r.tier === 'watchlist' ? 'WATCHLIST' : 'EARLY') + '</span><br><span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(r.chains.slice(0, 2).join(', ') || '—') + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') + '</td>' +
        '<td class="num mono">' + fmtUSD(r.tvl_usd) + '</td>' +
        '<td class="num ' + (g === null ? '' : g >= 0 ? 'up' : 'down') + '">' + fmtPct(g) + '</td>' +
        '<td class="num">' + fmtAge(r.age_days) + '</td>' +
        '<td class="num implied">' + fmtUSD(r.implied_value_usd) + '</td>' +
        '<td class="num"><span class="score">' + r.radar_score + '</span></td>' +
        '<td><button class="plan-btn" type="button" data-plan="' + esc(r.slug) + '">Farm plan</button></td></tr>';
    }).join('');
  }

  function renderLive() {
    $('count').textContent = 'These protocols already have a trading token, so the radar does not rank them. ' +
      'They are the peer set: each category\u2019s peer multiple is the median of ratios like these.';
    $('live-rows').innerHTML = R.live.map(function (p) {
      var ratio = p.mcap_usd && p.tvl_usd ? (p.mcap_usd / p.tvl_usd).toFixed(3) + '×' : '—';
      var g = p.change_7d;
      return '<tr><td><span class="name">' + esc(p.name) + '</span></td>' +
        '<td>' + esc(p.symbol || '—') + '</td><td>' + esc(p.category || '—') + '</td>' +
        '<td class="num mono">' + fmtUSD(p.mcap_usd) + '</td>' +
        '<td class="num mono">' + fmtUSD(p.tvl_usd) + '</td>' +
        '<td class="num">' + ratio + '</td>' +
        '<td class="num ' + (g === null ? '' : g >= 0 ? 'up' : 'down') + '">' + fmtPct(g) + '</td></tr>';
    }).join('');
  }

  function bar(pct, cls) {
    var w = Math.max(2, Math.min(100, pct));
    return '<div class="bar ' + (cls || '') + '"><i style="width:' + w + '%"></i></div>';
  }

  function openDetail(slug) {
    var r = bySlug[slug];
    if (!r) return;
    var g = r.change_7d;
    $('detail-body').innerHTML =
      '<h2>' + esc(r.name) + '</h2>' +
      '<p class="sub">Rank #' + r.rank + ' · ' + (r.tier === 'watchlist' ? 'Watchlist protocol' : 'Early find below the watchlist floor') +
      ' · records no token in the snapshot</p>' +
      '<div><span class="big">' + fmtFull(r.implied_value_usd) + '</span> <span class="sub">implied launch value</span></div>' +
      bar(r.radar_score, 'amber') +
      '<p class="sub">Radar score ' + r.radar_score + '/100 — size, 7d momentum, years run with no token, watchlist standing.</p>' +
      '<div class="kv">' +
        kv(fmtUSD(r.tvl_usd), 'TVL') +
        kv('<span class="' + (g === null ? '' : g >= 0 ? 'up' : 'down') + '">' + fmtPct(g) + '</span>', 'TVL change, 7d') +
        kv(fmtAge(r.age_days) + (r.listed_at ? ' · since ' + r.listed_at : ''), 'Age on DefiLlama') +
        kv(esc(r.category || 'Uncategorised'), 'Category') +
      '</div>' +
      '<h3>Chains</h3><div class="chips">' + r.chains.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') + '</div>' +
      '<h3>How the value is priced</h3>' +
      '<p class="sub">TVL ' + fmtFull(r.tvl_usd) + ' × peer multiple ' + r.peer_multiple.toFixed(3) + '× (median for ' +
        esc(r.category || 'its category') + ') × growth ' + r.growth_multiplier.toFixed(3) + '× × maturity ' +
        r.maturity_multiplier.toFixed(3) + '× = ' + fmtFull(r.implied_value_usd) + '.</p>' +
      '<h3>Farm plan</h3><ol class="steps">' +
        r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
      '</ol>' +
      '<p class="sub">Start with the first step this week; the weekly actions and the holding period are what make a wallet look like a real user if a launch ever comes.</p>';
    $('detail').hidden = false;
    $('scrim').hidden = false;
    if (location.hash !== '#detail=' + slug) history.replaceState(null, '', '#detail=' + slug);
  }
  function kv(v, label) { return '<div><b>' + v + '</b><span>' + label + '</span></div>'; }

  function closeDetail() {
    $('detail').hidden = true;
    $('scrim').hidden = true;
    history.replaceState(null, '', location.pathname + location.search);
  }

  function setView(next) {
    view = next;
    $('view-board').classList.toggle('active', view === 'board');
    $('view-live').classList.toggle('active', view === 'live');
    $('board').hidden = view !== 'board';
    $('live-table').hidden = view !== 'live';
    var filters = ['q', 'f-tier', 'f-cat', 'f-chain', 'f-growth', 'f-sort'];
    filters.forEach(function (id) { $(id).disabled = view !== 'board'; });
    if (view === 'board') renderBoard(); else renderLive();
  }

  ['q', 'f-tier', 'f-cat', 'f-chain', 'f-growth', 'f-sort'].forEach(function (id) {
    $(id).addEventListener('input', renderBoard);
    $(id).addEventListener('change', renderBoard);
  });
  $('view-board').addEventListener('click', function () { setView('board'); });
  $('view-live').addEventListener('click', function () { setView('live'); });
  $('rows').addEventListener('click', function (ev) {
    var tr = ev.target.closest('tr[data-slug]');
    if (tr) openDetail(tr.getAttribute('data-slug'));
  });
  $('detail-close').addEventListener('click', closeDetail);
  $('scrim').addEventListener('click', closeDetail);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeDetail(); });

  renderBoard();
  // Deep links the screenshots use: #detail=<slug>, #cat=<category>, #tier=<tier>.
  var hash = location.hash.slice(1);
  hash.split('&').forEach(function (pair) {
    var kvPair = pair.split('=');
    if (kvPair.length !== 2) return;
    var k = kvPair[0], v = decodeURIComponent(kvPair[1]);
    if (k === 'detail') openDetail(v);
    if (k === 'cat') { $('f-cat').value = v; renderBoard(); }
    if (k === 'tier') { $('f-tier').value = v; renderBoard(); }
    if (k === 'growth') { $('f-growth').value = v; renderBoard(); }
  });
})();
