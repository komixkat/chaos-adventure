(() => {
  'use strict';

  const STORE_KEY = 'chaos_offline_save_v1';

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return { ballNum: 0, cleared: [], sessions: {} };
  }

  function saveState(state) {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  }

  function now() {
    return Date.now();
  }

  function iso(ms) {
    const d = new Date(ms + 8 * 3600 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) +
      'T' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + '+08:00';
  }

  function jsonResponse(obj, status) {
    return new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function emptyOk() {
    return jsonResponse({});
  }

  const LEVELS = [
    { name: '关卡1', level: 1, code: 'level1' },
    { name: '关卡2', level: 2, code: 'level2' },
    { name: '关卡3', level: 3, code: 'level3' },
    { name: '关卡4', level: 4, code: 'level4' },
    { name: '无尽关卡', level: 5 }
  ];

  function levelList(state) {
    const t = now() - 86400000;
    return LEVELS.map((l) => {
      const row = {
        name: l.name,
        level: l.level,
        status: (l.level < 5 && state.cleared.indexOf(l.level) !== -1) ? 3 : 1,
        unlock_time: t
      };
      if (l.code) row.code = l.code;
      return row;
    });
  }

  async function handleApi(path, req) {
    const state = loadState();
    const t = now();
    let body = {};
    try {
      if (req && req.method === 'POST') {
        const text = await req.clone().text();
        if (text) body = JSON.parse(text);
      }
    } catch {}

    if (path === '/api/activity/info') {
      return jsonResponse({
        code: 0, msg: 'success', request_id: 'offline',
        data: {
          current_time: t,
          current_time_str: iso(t),
          start_time: t - 86400000,
          start_time_str: iso(t - 86400000),
          end_time: t + 10 * 365 * 86400000,
          end_time_str: iso(t + 10 * 365 * 86400000),
          gateway: '',
          status: 1
        }
      });
    }

    if (path === '/api/auth/sdklogin') {
      return jsonResponse({
        code: 0, msg: 'success', request_id: 'offline',
        data: { token: 'offline-token', token_ttl: 365 * 86400 }
      });
    }

    if (path === '/api/user/info') {
      return jsonResponse({
        code: 0, msg: 'success', request_id: 'offline',
        data: {
          avatar: '',
          ball_num: state.ballNum || 0,
          donate_ball_num: 0,
          role_id: '1',
          role_name: 'Player'
        }
      });
    }

    if (path === '/api/level/list') {
      return jsonResponse({ code: 0, msg: 'success', request_id: 'offline', data: levelList(state) });
    }

    if (path === '/api/reward/list') {
      return jsonResponse({ code: 0, msg: 'success', request_id: 'offline', data: [] });
    }

    if (path === '/api/level/start') {
      const sid = 's_' + t + '_' + Math.random().toString(16).slice(2);
      state.sessions = state.sessions || {};
      state.sessions[sid] = { level: Number(body.level) || 0, start: t };
      saveState(state);
      return jsonResponse({ code: 0, msg: 'success', request_id: 'offline', data: { session_id: sid, start_time: t } });
    }

    if (path === '/api/level/submit') {
      const level = Number(body.level) || 0;
      const balls = Math.max(0, Number(body.ball_num) || 0);
      state.ballNum = (Number(state.ballNum) || 0) + balls;
      if (Number(body.status) === 1 && level > 0 && level < 5) {
        state.cleared = Array.isArray(state.cleared) ? state.cleared : [];
        if (state.cleared.indexOf(level) === -1) state.cleared.push(level);
      }
      saveState(state);
      return jsonResponse({ code: 0, msg: 'success', request_id: 'offline', data: {} });
    }

    if (path === '/api/activity/activityProgress') {
      return jsonResponse({ code: 0, msg: 'success', request_id: 'offline', data: { total: 0, list: [] } });
    }

    return jsonResponse({ code: 0, msg: 'success', request_id: 'offline', data: {} });
  }

  function handleSdk(path, req) {
    const t = now();
    if (path.endsWith('/sys/conf.lg')) {
      const off = { enabled: 0 };
      const names = ['preambleCodeLogin','wechat','qq','phone','phoneQk','tourist','accLogin','accReg','apple','qrLogin','emailReg','fbLogin','gcLogin','googleLogin','lineLogin','twitterLogin','naverLogin','psnLogin','steamLogin','pgsLogin'];
      const thirdLogin = {};
      names.forEach((n) => { thirdLogin[n] = Object.assign({}, off); });
      thirdLogin.emailLogin = { enabled: 1 };
      return jsonResponse({ data: { thirdLogin: thirdLogin, heartFreq: 5, heartEnable: 0, pwdLife: '30d', uagr: '', pagr: '', childArgUrl: '', clientUrl: {}, clientSwitch: {}, regionMinAge: 13, ageCheckBox: false, needAgeConfirm: false, geetestSwitch: false, audioSwitch: false }, code: 0, msg: 'success.', timestamp: t });
    }
    if (path.endsWith('/login/emailPwd.lg')) {
      return jsonResponse({ data: { username: 'U000000001A', sdkuserid: 'U000000001A', id: 1, loginType: 13, code: 'offline-code', temp_token: 'offline-temp', idStat: 0, userType: 18, cuid: '10000001', showPaw: false, bindDevStat: 0, bindDevSwitch: false, autoToken: '1.offline', thirdNickName: 'Player', firstLgn: 0, email: 'player@offline.local', bind: 1 }, code: 0, msg: 'success.', timestamp: t });
    }
    if (path.endsWith('/auth/getToken.lg')) {
      return jsonResponse({ data: { access_token: 'offline-access-token', expires_in: 259200 }, code: 0, msg: 'success.', timestamp: t });
    }
    if (path.endsWith('/logout.lg')) {
      return jsonResponse({ data: {}, code: 0, msg: 'success.', timestamp: t });
    }
    return jsonResponse({ data: {}, code: 0, msg: 'success.', timestamp: t });
  }

  const originalFetch = window.fetch.bind(window);
  function normalizePath(pathname) {
    const apiIdx = pathname.indexOf('/api/');
    if (apiIdx !== -1) return pathname.slice(apiIdx);
    const sdkIdx = pathname.indexOf('/sdkcom/');
    if (sdkIdx !== -1) return pathname.slice(sdkIdx);
    if (pathname.endsWith('/sync_js') || pathname.indexOf('/sync_js') !== -1) return '/sync_js';
    return pathname;
  }

  window.fetch = async function(input, init) {
    const req = new Request(input, init);
    const url = new URL(req.url, location.href);
    const path = normalizePath(url.pathname);

    if (path.startsWith('/api/')) {
      return handleApi(path, req);
    }
    if (path.startsWith('/sdkcom/')) {
      return handleSdk(path, req);
    }
    if (path.startsWith('/sync_js')) {
      return emptyOk();
    }
    return originalFetch(input, init);
  };

  const OrigXHR = window.XMLHttpRequest;
  function FakeXHR() {
    const xhr = new OrigXHR();
    let target = '';
    let method = '';
    let body = null;
    let reqHeaders = {};
    let self = this;
    this._xhr = xhr;
    this.readyState = 0;
    this.status = 0;
    this.statusText = '';
    this.responseText = '';
    this.response = '';
    this.responseType = '';
    this.onload = null;
    this.onerror = null;
    this.onreadystatechange = null;
    this._listeners = {};
    this.open = function(m, u) { method = m; target = u; this.readyState = 1; };
    this.setRequestHeader = function(k, v) { reqHeaders[k] = v; };
    this.addEventListener = function(k, fn) { (self._listeners[k] = self._listeners[k] || []).push(fn); };
    this.getAllResponseHeaders = function() { return 'content-type: application/json; charset=utf-8'; };
    this.getResponseHeader = function(k) { return k.toLowerCase() === 'content-type' ? 'application/json; charset=utf-8' : null; };
    this.overrideMimeType = function() { return null; };
    this.abort = function() { try { xhr.abort(); } catch(e) {} };
    this.responseURL = '';
    function fire(type) {
      if (typeof self['on' + type] === 'function') self['on' + type]();
      (self._listeners[type] || []).forEach((fn) => fn());
    }
    function done(status, text) {
      self.status = status;
      self.statusText = status === 200 ? 'OK' : 'ERR';
      self.responseText = text;
      self.response = self.responseType === 'json' ? JSON.parse(text) : text;
      self.readyState = 4;
      fire('readystatechange');
      fire('load');
      fire('loadend');
    }
    this.send = function(b) {
      body = b;
      let path = '';
      try { path = normalizePath(new URL(target, location.href).pathname); } catch { path = target; }
      if (path.startsWith('/api/') || path.startsWith('/sdkcom/') || path.startsWith('/sync_js')) {
        const fakeReq = { method: method, clone: () => ({ text: async () => body || '' }) };
        const p = path.startsWith('/sdkcom/') ? handleSdk(path, fakeReq) : handleApi(path, fakeReq);
        Promise.resolve(p).then(r => r.text()).then(text => done(200, text)).catch(() => done(200, JSON.stringify({code:0,msg:'success',data:{}})));
        return;
      }
      // passthrough
      xhr.open(method, target, true);
      try { xhr.responseType = self.responseType; } catch {}
      for (const k in reqHeaders) xhr.setRequestHeader(k, reqHeaders[k]);
      xhr.onload = function() { self.status = xhr.status; self.statusText = xhr.statusText; self.responseText = xhr.responseText; self.response = xhr.response; self.readyState = 4; fire('readystatechange'); fire('load'); fire('loadend'); };
      xhr.onerror = function() { fire('error'); };
      xhr.onreadystatechange = function() { self.readyState = xhr.readyState; fire('readystatechange'); };
      xhr.send(body);
    };
  }
  window.XMLHttpRequest = FakeXHR;

  function seedSession() {
    const token = 'offline-token';
    const nowSec = Math.floor(Date.now() / 1000);
    const session = {
      token: token,
      region: 'overseas',
      expiresAt: nowSec + 365 * 86400,
      cuid: '10000001',
      shareLanguage: 'en'
    };
    const encoded = encodeURIComponent(JSON.stringify(session));
    // Write to any activitySession_* key that exists, and also common ones.
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf('activitySession_') === 0) keys.push(k);
      }
      if (keys.length === 0) {
        keys.push('activitySession_overseas');
        keys.push('activitySession_');
      }
      keys.forEach((k) => localStorage.setItem(k, encoded));
    } catch {}

    // Also set a cookie the app may read
    try {
      document.cookie = 'activitySession_overseas=' + encoded + '; path=/; max-age=31536000';
    } catch {}
  }

  seedSession();
  // Reseed in case the app clears it before our patched init runs
  setTimeout(seedSession, 500);
  setTimeout(seedSession, 1500);
})();


  window.addEventListener('error', function(e) {
    console.error('[offline]', e.message, e.filename, e.lineno);
  });
  window.addEventListener('unhandledrejection', function(e) {
    console.error('[offline rejection]', e.reason);
  });
