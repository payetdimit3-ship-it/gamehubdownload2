/* Zuri Studio — shared app (LIFEISGAMETZ) */
// Kurasa zimegawanywa: elements zisizo kwenye ukurasa husika hazivunji mfumo.
(function () {
  const realGet = document.getElementById.bind(document);
  const noop = () => {};
  function dummy() {
    const cl = { add: noop, remove: noop, toggle: noop, contains: () => false };
    const h = {
      get(t, p) {
        if (p === Symbol.toPrimitive) return () => '';
        if (['value','textContent','innerHTML','className','id','innerText','src','href'].includes(p)) return '';
        if (p === 'files') return [];
        if (p === 'classList') return cl;
        if (p === 'style' || p === 'dataset') return {};
        if (p === 'checked' || p === 'disabled') return false;
        if (p === 'scrollHeight' || p === 'scrollTop') return 0;
        return new Proxy(function(){ return dummy(); }, h);
      },
      set() { return true; },
      apply() { return dummy(); }
    };
    return new Proxy(function(){ return dummy(); }, h);
  }
  document.getElementById = function (id) { return realGet(id) || dummy(); };
})();

const STORE = {
      keys: 'zuri_lg_keys_v4',
      models: 'zuri_lg_models_v4',
      settings: 'zuri_lg_settings_v4',
      business: 'zuri_lg_business_v4',
      perms: 'zuri_lg_perms_v4',
      chat: 'zuri_lg_chat_v4',
      memories: 'zuri_lg_memories_v4',
      todos: 'zuri_lg_todos_v4',
      contentQueue: 'zuri_lg_queue_v4',
      waApprovals: 'zuri_lg_wa_v4'
    };

    const PROVIDERS = ['cerebras', 'groq', 'gemini', 'openrouter', 'deepseek', 'openai', 'claude'];

    let state = {
      keys: readStore(STORE.keys, { cerebras: '', groq: '', gemini: '', openrouter: '', deepseek: '', openai: '', claude: '' }),
      models: readStore(STORE.models, {
        cerebras: 'llama-3.3-70b',
        groq: 'llama-3.3-70b-versatile',
        gemini: 'gemini-2.5-flash',
        openrouter: 'openrouter/auto',
        deepseek: 'deepseek-chat',
        openai: 'gpt-4o-mini',
        claude: 'claude-3-5-sonnet-latest'
      }),
      settings: readStore(STORE.settings, {
        name: 'Zuri',
        mood: 'Mchangamfu & Mpole',
        activeProvider: 'auto',
        tts: true,
        voiceIdx: '',
        pitch: 1.18,
        rate: 0.95,
        elevenKey: '',
        elevenVoiceId: '',
        personaNote: '',
        socialWebhook: ''
      }),
      business: readStore(STORE.business, {
        url: '',
        goal: '',
        salesStats: '',
        offersRules: '',
        catalogData: ''
      }),
      perms: readStore(STORE.perms, { youtube: true, tiktok: true, instagram: true }),
      chat: readStore(STORE.chat, []),
      memories: readStore(STORE.memories, [
        'Zungumza nami kwa ukaribu wa kweli, kwa Kiswahili cha kawaida.',
        'Taarifa za biashara na bidhaa zangu ni zangu binafsi; zitumie kunishauri na kunisaidia kuuza bila kubadili bidhaa zangu.',
        'Kwenye WhatsApp, kamwe usijibu ujumbe wala kutuma kitu bila lidhaa yangu ya moja kwa moja.'
      ]),
      todos: readStore(STORE.todos, [
        { id: 't1', text: 'Weka social media zako kwenye "Social Media Zangu" na uongeze AI yako kwenye "Ongeza AI"', done: false },
        { id: 't2', text: 'Kagua ushauri wa kuongeza mauzo na maudhui ya YouTube, TikTok & Instagram', done: false }
      ]),
      contentQueue: readStore(STORE.contentQueue, []),
      waApprovals: readStore(STORE.waApprovals, []),
      attachedImage: null,
      sending: false,
      listening: false,
      liveCallActive: false,
      recognition: null
    };

    function readStore(k, fb) {
      try {
        const r = localStorage.getItem(k);
        return r ? JSON.parse(r) : fb;
      } catch (_) {
        return fb;
      }
    }

    function writeStore(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (_) {
        toast('Imeshindwa kuhifadhi kwenye kivinjari.', 'error');
      }
    }

    function toast(msg, type = 'info') {
      const box = document.getElementById('toast-container');
      const d = document.createElement('div');
      const cls = {
        success: 'bg-emerald-950/95 border-emerald-400/50 text-emerald-200',
        error: 'bg-rose-950/95 border-rose-400/50 text-rose-200',
        warn: 'bg-amber-950/95 border-amber-400/50 text-amber-200',
        info: 'bg-obsidian-850/95 border-rose-400/35 text-slate-100'
      };
      d.className = `anim-pop px-4 py-2.5 rounded-2xl border text-xs font-medium shadow-2xl ${cls[type] || cls.info}`;
      d.textContent = msg;
      box.appendChild(d);
      setTimeout(() => {
        d.style.opacity = '0';
        d.style.transition = 'opacity 0.25s ease';
        setTimeout(() => d.remove(), 260);
      }, 3300);
    }

    function esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function copyTextFrom(id) {
      const el = document.getElementById(id);
      if (!el || !el.value.trim()) return;
      navigator.clipboard?.writeText(el.value).catch(() => {});
      toast('Imenakiliwa!', 'success');
    }

    // =========================================================================
    // INIT & NAVIGATION
    // =========================================================================
    function init() {
      document.getElementById('setting-name').value = state.settings.name || 'Zuri';
      document.getElementById('header-agent-name').textContent = state.settings.name || 'Zuri';
      document.getElementById('active-model-select').value = state.settings.activeProvider || 'auto';
      document.getElementById('setting-persona').value = state.settings.personaNote || '';
      document.getElementById('social-webhook-url').value = state.settings.socialWebhook || '';
      document.getElementById('api-elevenlabs').value = state.settings.elevenKey || '';
      document.getElementById('voice-elevenlabs-id').value = state.settings.elevenVoiceId || '';

      const pitch = Number(state.settings.pitch ?? 1.18);
      const rate = Number(state.settings.rate ?? 0.95);
      document.getElementById('voice-pitch-range').value = pitch;
      document.getElementById('voice-rate-range').value = rate;
      document.getElementById('pitch-val').textContent = pitch.toFixed(2);
      document.getElementById('rate-val').textContent = rate.toFixed(2);

      document.getElementById('biz-url').value = state.business.url || '';
      document.getElementById('biz-goal').value = state.business.goal || '';
      document.getElementById('biz-sales-stats').value = state.business.salesStats || '';
      document.getElementById('biz-offers-rules').value = state.business.offersRules || '';
      document.getElementById('biz-catalog-data').value = state.business.catalogData || '';
      document.getElementById('sidebar-sales-goal').textContent = state.business.goal || 'Halijawekwa';

      document.getElementById('perm-youtube').checked = !!state.perms.youtube;
      document.getElementById('perm-tiktok').checked = !!state.perms.tiktok;
      document.getElementById('perm-instagram').checked = !!state.perms.instagram;

      PROVIDERS.forEach(p => {
        const k = document.getElementById('api-' + p);
        const m = document.getElementById('model-' + p);
        if (k) k.value = state.keys[p] || '';
        if (m && state.models[p]) m.value = state.models[p];
      });

      refreshMoodUI();
      refreshTTSUI();
      refreshBadges();
      loadVoices();
      if (window.speechSynthesis && window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }

      if (state.chat.length === 0) {
        const nm = state.settings.name || 'Zuri';
        state.chat.push({
          id: 'w_' + Date.now(),
          role: 'assistant',
          provider: 'Karibu',
          text: `Assalamu alaikum / Mambo vipi! Mimi ni ${nm} 😊 Nimefurahi kuwa nawe.\n\nNinaweza kuwa mtu wako wa karibu wa kupiga naye story za kawaida, kuongea kwa simu ya moja kwa moja (Live Voice), na kukushauri jinsi ya kukuza mauzo na maudhui ya ${zBrand()} kwenye YouTube, TikTok na Instagram.${zSocialsHint()}\n\nWhatsApp imefungwa kwa lidhaa yako ya moja kwa moja pekee. Tunaanza na nini leo?`
        });
        writeStore(STORE.chat, state.chat);
      }

      renderChat();
      renderMemories();
      renderTodos();
      renderContentQueue();
      renderWaApprovals();

      try {
        const pf = sessionStorage.getItem('zuri_ws_prefill');
        if (pf && document.getElementById('ws-content') && realEl('ws-content')) {
          const o = JSON.parse(pf);
          document.getElementById('ws-filename').value = o.name;
          document.getElementById('ws-content').value = o.text;
          sessionStorage.removeItem('zuri_ws_prefill');
        }
      } catch (_) {}
      if (currentPage() === 'chat.html' && location.search.includes('call=1')) {
        history.replaceState(null, '', 'chat.html');
        setTimeout(() => { try { startLiveCallMode(); } catch (_) { toast('Bonyeza "Piga Simu" kuanza.', 'warn'); } }, 600);
      }
      markActiveNav();
    }

    function realEl(id) { return !!document.querySelector('#' + id); }
    function markActiveNav() {
      const cur = currentPage();
      document.querySelectorAll('.step-btn').forEach(b => {
        const on = b.getAttribute('href') === cur || (cur === '' && b.getAttribute('href') === 'index.html');
        b.className = 'step-btn px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shrink-0 ' + (on
          ? 'font-bold bg-gradient-to-r from-rose-500 to-violet-600 text-white'
          : 'font-semibold text-slate-300 hover:bg-obsidian-850');
      });
    }


const PAGES = { chat: 'chat.html', business: 'business.html', creator: 'creator.html', keys: 'api-settings.html', workspace: 'workspace.html', hub: 'ai-hub.html', social: 'social.html', assistant: 'assistant.html', account: 'account.html', home: 'index.html' };
function currentPage() { return (location.pathname.split('/').pop() || 'index.html'); }
function switchStep(step) {
  const target = PAGES[step] || 'index.html';
  if (currentPage() === target || (currentPage() === '' && target === 'index.html')) return;
  location.href = target;
}

    function refreshBadges() {
      const _s = (id, v) => { const e = document.querySelector('#' + id); if (e) e.textContent = v; };
      _s('dash-keys', PROVIDERS.filter(p => (state.keys[p] || '').trim().length > 0).length + ' / ' + PROVIDERS.length);
      _s('dash-todos', state.todos.filter(t => !t.done).length);
      _s('dash-queue', state.contentQueue.length);
      _s('dash-mem', state.memories.length);
      const kCount = PROVIDERS.filter(p => (state.keys[p] || '').trim().length > 0).length;
      document.getElementById('nav-keys-badge').textContent = kCount;
      document.getElementById('nav-post-badge').textContent = state.contentQueue.length;
      document.getElementById('queue-count').textContent = state.contentQueue.length;
      document.getElementById('online-indicator').className = kCount > 0
        ? 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-obsidian-950'
        : 'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-obsidian-950';
    }

    // =========================================================================
    // MOOD, ARABIC FEMALE VOICE, LIVE CALL & API KEYS
    // =========================================================================
    function setMood(m) {
      state.settings.mood = m;
      saveSettings();
      refreshMoodUI();
      toast(`Mood ya ${state.settings.name || 'Zuri'}: ${m}`);
    }

    function refreshMoodUI() {
      const cur = state.settings.mood || 'Mchangamfu & Mpole';
      document.querySelectorAll('.mood-btn').forEach(b => {
        const act = b.dataset.mood === cur;
        b.className = act
          ? 'mood-btn px-2.5 py-1 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-200 border border-rose-500/40 shrink-0'
          : 'mood-btn px-2.5 py-1 rounded-xl text-xs font-medium bg-obsidian-850 text-slate-300 border border-slate-800 shrink-0';
      });
    }

    function saveSettings() {
      state.settings.name = (document.getElementById('setting-name').value || 'Zuri').trim();
      state.settings.activeProvider = document.getElementById('active-model-select').value;
      state.settings.personaNote = document.getElementById('setting-persona').value;
      state.settings.socialWebhook = document.getElementById('social-webhook-url').value.trim();
      state.settings.elevenKey = (document.getElementById('api-elevenlabs')?.value ?? state.settings.elevenKey ?? '').trim();
      state.settings.elevenVoiceId = (document.getElementById('voice-elevenlabs-id')?.value ?? state.settings.elevenVoiceId ?? '').trim();
      document.getElementById('header-agent-name').textContent = state.settings.name;
      writeStore(STORE.settings, state.settings);
    }

    function syncVoiceSelect(val) {
      state.settings.voiceIdx = val;
      const s1 = document.getElementById('setting-voice');
      const s2 = document.getElementById('voice-selector-full');
      if (s1) s1.value = val;
      if (s2) s2.value = val;
      saveSettings();
    }

    function updateVoiceTuning() {
      const p = Number(document.getElementById('voice-pitch-range').value || 1.18);
      const r = Number(document.getElementById('voice-rate-range').value || 0.95);
      state.settings.pitch = p;
      state.settings.rate = r;
      document.getElementById('pitch-val').textContent = p.toFixed(2);
      document.getElementById('rate-val').textContent = r.toFixed(2);
      saveSettings();
    }

    function pickBestArabicFemaleVoice(voices) {
      if (!voices || !voices.length) return null;
      // 1. Explicit Arabic female voices (ar-SA, ar-AE, ar-EG, ar-*)
      const arFemale = voices.find(v =>
        /^ar(-|_|$)/i.test(v.lang) &&
        /(hoda|salma|laila|zariyah|fatima|amira|nour|noor|layla|female|woman|arabic)/i.test(v.name)
      );
      if (arFemale) return arFemale;
      // 2. Any Arabic voice
      const anyAr = voices.find(v => /^ar(-|_|$)/i.test(v.lang));
      if (anyAr) return anyAr;
      // 3. Fallback to any smooth female voice
      return voices.find(v => /female|woman|zira|aria|samantha|victoria|google/i.test(v.name)) || voices[0];
    }

    function loadVoices() {
      if (!window.speechSynthesis) return;
      const voices = window.speechSynthesis.getVoices() || [];
      const cur = state.settings.voiceIdx || '';
      const opts = `<option value="">Auto (Kiarabu / Kike)</option>` +
        voices.map((v, i) => {
          const isAr = /^ar(-|_|$)/i.test(v.lang) ? ' [Kiarabu]' : '';
          return `<option value="${i}" ${String(i) === String(cur) ? 'selected' : ''}>${v.name} (${v.lang})${isAr}</option>`;
        }).join('');

      const s1 = document.getElementById('setting-voice');
      const s2 = document.getElementById('voice-selector-full');
      if (s1) s1.innerHTML = opts;
      if (s2) s2.innerHTML = opts;
    }

    function testArabicFemaleVoice() {
      const prevTTS = state.settings.tts;
      state.settings.tts = true;
      speak(`Habari yako! Mimi ni ${state.settings.name || 'Zuri'}, nipo tayari kukusikiliza na kukusaidia kukuza ${zBrand()}.`);
      state.settings.tts = prevTTS;
    }

    function toggleTTS() {
      state.settings.tts = !state.settings.tts;
      if (!state.settings.tts && window.speechSynthesis) window.speechSynthesis.cancel();
      saveSettings();
      refreshTTSUI();
    }

    function refreshTTSUI() {
      const on = !!state.settings.tts;
      document.getElementById('tts-icon').className = on ? 'fa-solid fa-volume-high text-rose-400' : 'fa-solid fa-volume-xmark text-slate-500';
      document.getElementById('tts-text').textContent = on ? 'Sauti: ON' : 'Sauti: OFF';
    }

    async function speak(text, onDone = null) {
      if (!state.settings.tts || !text) {
        if (typeof onDone === 'function') onDone();
        return;
      }
      const clean = text.replace(/[*_`#>-]/g, '').slice(0, 650).trim();
      if (!clean) {
        if (typeof onDone === 'function') onDone();
        return;
      }

      // Optional ElevenLabs high-quality synthesis if configured
      if (state.settings.elevenKey && state.settings.elevenVoiceId) {
        try {
          const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(state.settings.elevenVoiceId)}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'xi-api-key': state.settings.elevenKey
            },
            body: JSON.stringify({
              text: clean,
              model_id: 'eleven_multilingual_v2',
              voice_settings: { stability: 0.45, similarity_boost: 0.82 }
            })
          });
          if (resp.ok) {
            const blob = await resp.blob();
            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            audio.onended = () => {
              URL.revokeObjectURL(url);
              if (typeof onDone === 'function') onDone();
            };
            audio.onerror = () => {
              URL.revokeObjectURL(url);
              if (typeof onDone === 'function') onDone();
            };
            await audio.play();
            return;
          }
        } catch (_) {}
      }

      if (!window.speechSynthesis) {
        if (typeof onDone === 'function') onDone();
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        const voices = window.speechSynthesis.getVoices() || [];
        const chosen = (state.settings.voiceIdx !== '' && voices[Number(state.settings.voiceIdx)])
          ? voices[Number(state.settings.voiceIdx)]
          : pickBestArabicFemaleVoice(voices);
        if (chosen) u.voice = chosen;
        u.pitch = Number(state.settings.pitch ?? 1.18);
        u.rate = Number(state.settings.rate ?? 0.95);
        u.onend = () => { if (typeof onDone === 'function') onDone(); };
        u.onerror = () => { if (typeof onDone === 'function') onDone(); };
        window.speechSynthesis.speak(u);
      } catch (_) {
        if (typeof onDone === 'function') onDone();
      }
    }

    function toggleSpeechRecognition() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        toast('Browser yako haitumii sauti. Jaribu Chrome.', 'error');
        return;
      }
      if (state.listening && state.recognition) {
        state.recognition.stop();
        return;
      }
      const rec = new SR();
      rec.lang = 'sw-TZ';
      rec.onstart = () => {
        state.listening = true;
        document.getElementById('voice-mic-btn').classList.add('ring-2', 'ring-rose-500', 'text-rose-400');
        toast('Zuri anakusikiliza...');
      };
      rec.onresult = (e) => {
        const t = e.results[0][0].transcript;
        const ta = document.getElementById('chat-textarea');
        ta.value = (ta.value ? ta.value + ' ' : '') + t;
        autoGrow(ta);
        if (state.liveCallActive) {
          sendVoiceTranscriptToZuri(t);
        }
      };
      rec.onerror = () => {
        toast('Sauti haikusikika vizuri.', 'error');
        if (state.liveCallActive) {
          setTimeout(() => startLiveCallListen(), 1000);
        }
      };
      rec.onend = () => {
        state.listening = false;
        document.getElementById('voice-mic-btn').classList.remove('ring-2', 'ring-rose-500', 'text-rose-400');
      };
      state.recognition = rec;
      rec.start();
    }

    function toggleLiveCallMode() {
      if (currentPage() !== 'chat.html' && !state.liveCallActive) {
        location.href = 'chat.html?call=1';
        return;
      }
      if (state.liveCallActive) {
        stopLiveCallMode();
      } else {
        startLiveCallMode();
      }
    }

    function startLiveCallMode() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        toast('Live Voice Call inahitaji browser inayotumia SpeechRecognition (mfano Chrome).', 'error');
        return;
      }
      state.liveCallActive = true;
      state.settings.tts = true;
      saveSettings();
      refreshTTSUI();
      document.getElementById('live-call-banner').classList.remove('hidden');
      document.getElementById('live-call-btn').className = 'px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shrink-0';
      document.getElementById('live-call-label').textContent = 'Simu Inaendelea';
      startLiveCallListen();
    }

    function stopLiveCallMode() {
      state.liveCallActive = false;
      if (state.recognition) {
        try { state.recognition.stop(); } catch (_) {}
      }
      if (window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      document.getElementById('live-call-banner').classList.add('hidden');
      document.getElementById('live-call-btn').className = 'px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 transition shrink-0';
      document.getElementById('live-call-label').textContent = 'Piga Simu / Live Voice';
      toast('Simu imekatwa.');
    }

    function startLiveCallListen() {
      if (!state.liveCallActive || state.sending) return;
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;

      document.getElementById('call-status-text').textContent = `Simu ya Moja kwa Moja — ${state.settings.name || 'Zuri'} anakusikiliza...`;
      const rec = new SR();
      rec.lang = 'sw-TZ';
      rec.onstart = () => {
        state.listening = true;
        document.getElementById('voice-mic-btn').classList.add('ring-2', 'ring-emerald-400', 'text-emerald-300');
      };
      rec.onresult = (e) => {
        const spoken = e.results[0][0].transcript;
        if (spoken && state.liveCallActive) {
          sendVoiceTranscriptToZuri(spoken);
        }
      };
      rec.onerror = () => {
        state.listening = false;
        document.getElementById('voice-mic-btn').classList.remove('ring-2', 'ring-emerald-400', 'text-emerald-300');
        if (state.liveCallActive) {
          setTimeout(() => startLiveCallListen(), 900);
        }
      };
      rec.onend = () => {
        state.listening = false;
        document.getElementById('voice-mic-btn').classList.remove('ring-2', 'ring-emerald-400', 'text-emerald-300');
      };
      state.recognition = rec;
      try { rec.start(); } catch (_) {}
    }

    async function sendVoiceTranscriptToZuri(spokenText) {
      if (state.sending) return;
      const hasKey = PROVIDERS.some(p => (state.keys[p] || '').trim().length > 0);
      if (!hasKey) {
        stopLiveCallMode();
        toast('Weka angalau API key moja kwenye "4. Keys & Sauti" kwanza.', 'error');
        switchStep('keys');
        return;
      }

      state.chat.push({
        id: 'u_voice_' + Date.now(),
        role: 'user',
        text: `🎙️ ${spokenText}`
      });
      writeStore(STORE.chat, state.chat);

      state.sending = true;
      document.getElementById('call-status-text').textContent = `${state.settings.name || 'Zuri'} anafikiria jibu...`;
      renderChat(`${state.settings.name || 'Zuri'} anajibu kwa sauti...`);

      try {
        const res = await runAIWithFallback(state.chat.slice(-14), true);
        state.chat.push({
          id: 'a_voice_' + Date.now(),
          role: 'assistant',
          provider: res.provider + ' • Voice',
          text: res.text
        });
        writeStore(STORE.chat, state.chat);
        renderChat(null);

        if (state.liveCallActive) {
          document.getElementById('call-status-text').textContent = `${state.settings.name || 'Zuri'} anaongea...`;
          await speak(res.text, () => {
            if (state.liveCallActive) {
              startLiveCallListen();
            }
          });
        } else {
          speak(res.text);
        }
      } catch (err) {
        toast(err.message, 'error');
        if (state.liveCallActive) startLiveCallListen();
      } finally {
        state.sending = false;
      }
    }

    function saveAllApiKeys() {
      PROVIDERS.forEach(p => {
        const k = document.getElementById('api-' + p);
        const m = document.getElementById('model-' + p);
        if (k) state.keys[p] = k.value.trim();
        if (m && m.value.trim()) state.models[p] = m.value.trim();
      });
      writeStore(STORE.keys, state.keys);
      writeStore(STORE.models, state.models);
      saveSettings();
      refreshBadges();
      toast('API Keys zote zimehifadhiwa!', 'success');
    }

    function wipeAllKeys() {
      PROVIDERS.forEach(p => {
        state.keys[p] = '';
        const k = document.getElementById('api-' + p);
        if (k) k.value = '';
      });
      writeStore(STORE.keys, state.keys);
      refreshBadges();
      toast('Keys zote zimefutwa.', 'warn');
    }

    // =========================================================================
    // MEMORY & TO-DO
    // =========================================================================
    function addMemory(e) {
      e.preventDefault();
      const inp = document.getElementById('mem-input');
      const v = inp.value.trim();
      if (!v) return;
      state.memories.unshift(v);
      writeStore(STORE.memories, state.memories);
      inp.value = '';
      renderMemories();
      toast('Kumbukumbu imehifadhiwa!');
    }

    function removeMemory(i) {
      state.memories.splice(i, 1);
      writeStore(STORE.memories, state.memories);
      renderMemories();
    }

    function renderMemories() {
      document.getElementById('mem-count').textContent = state.memories.length;
      const box = document.getElementById('mem-list');
      box.innerHTML = state.memories.length
        ? state.memories.map((m, i) => `
          <div class="flex items-start justify-between gap-2 bg-obsidian-950 border border-slate-800 rounded-xl px-2.5 py-2 text-[11px] text-slate-200">
            <span>${esc(m)}</span>
            <button onclick="removeMemory(${i})" class="text-slate-500 hover:text-rose-400 shrink-0"><i class="fa-solid fa-xmark"></i></button>
          </div>
        `).join('')
        : `<p class="text-[11px] text-slate-500 italic">Hakuna kumbukumbu bado.</p>`;
    }

    function addTodo(e) {
      e.preventDefault();
      const inp = document.getElementById('todo-input');
      const t = inp.value.trim();
      if (!t) return;
      state.todos.unshift({ id: 'td_' + Date.now(), text: t, done: false });
      writeStore(STORE.todos, state.todos);
      inp.value = '';
      renderTodos();
    }

    function toggleTodo(id) {
      const item = state.todos.find(x => x.id === id);
      if (item) {
        item.done = !item.done;
        writeStore(STORE.todos, state.todos);
        renderTodos();
      }
    }

    function removeTodo(id) {
      state.todos = state.todos.filter(x => x.id !== id);
      writeStore(STORE.todos, state.todos);
      renderTodos();
    }

    function renderTodos() {
      document.getElementById('todo-pending-count').textContent = state.todos.filter(x => !x.done).length;
      const box = document.getElementById('todo-list');
      box.innerHTML = state.todos.length
        ? state.todos.map(item => `
          <div class="flex items-center justify-between gap-2 bg-obsidian-950 border border-slate-800 rounded-xl px-2.5 py-2 text-[11px]">
            <button onclick="toggleTodo('${item.id}')" class="flex items-center gap-2 text-left flex-1 min-w-0">
              <span class="w-4 h-4 rounded border flex items-center justify-center shrink-0 ${item.done ? 'bg-cyan-500 border-cyan-500 text-obsidian-950' : 'border-slate-600'}">
                ${item.done ? '<i class="fa-solid fa-check text-[9px]"></i>' : ''}
              </span>
              <span class="truncate ${item.done ? 'line-through text-slate-500' : 'text-slate-200'}">${esc(item.text)}</span>
            </button>
            <button onclick="removeTodo('${item.id}')" class="text-slate-500 hover:text-rose-400"><i class="fa-solid fa-trash text-[10px]"></i></button>
          </div>
        `).join('')
        : `<p class="text-[11px] text-slate-500 italic">Hakuna majukumu.</p>`;
    }

    // =========================================================================
    // BUSINESS INTELLIGENCE & SALES GROWTH ADVISOR
    // =========================================================================
    async function syncWebsiteUrl() {
      const url = (document.getElementById('biz-url').value || '').trim();
      if (!url) return;
      const btn = document.getElementById('sync-url-btn');
      btn.disabled = true;
      btn.textContent = '...';
      try {
        let raw = '';
        try {
          const r = await fetch(url);
          if (r.ok) raw = await r.text();
        } catch (_) {
          const pr = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
          if (pr.ok) {
            const j = await pr.json();
            raw = j.contents || '';
          }
        }
        if (!raw) throw new Error('Imeshindwa kusoma');
        let parsedText = raw;
        try {
          parsedText = JSON.stringify(JSON.parse(raw), null, 2).slice(0, 6500);
        } catch (_) {
          const doc = new DOMParser().parseFromString(raw, 'text/html');
          doc.querySelectorAll('script, style, noscript').forEach(e => e.remove());
          parsedText = `Tovuti: ${doc.title || url}\n${(doc.body ? doc.body.innerText : raw).replace(/\s+/g, ' ').trim().slice(0, 6000)}`;
        }
        document.getElementById('biz-catalog-data').value = parsedText;
        toast('Taarifa za tovuti zimesomwa! Bonyeza Hifadhi.', 'success');
      } catch (_) {
        toast('Tovuti imezuia kusomwa moja kwa moja (CORS). Bandika data/JSON ya tovuti na bidhaa zako hapo chini.', 'warn');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Soma';
      }
    }

    function saveBusinessProfile(e) {
      e.preventDefault();
      state.business = {
        url: document.getElementById('biz-url').value.trim(),
        goal: document.getElementById('biz-goal').value.trim(),
        salesStats: document.getElementById('biz-sales-stats').value.trim(),
        offersRules: document.getElementById('biz-offers-rules').value.trim(),
        catalogData: document.getElementById('biz-catalog-data').value.trim()
      };
      writeStore(STORE.business, state.business);
      document.getElementById('sidebar-sales-goal').textContent = state.business.goal || 'Halijawekwa';
      toast('Taarifa za biashara, tovuti na mauzo zimehifadhiwa kwa Zuri!', 'success');
    }

    async function askSalesGrowthAdvice() {
      await runSpecificSalesPlay('full');
    }

    async function runSpecificSalesPlay(mode) {
      switchStep('business');
      const out = document.getElementById('sales-advisor-output');
      const lbl = document.getElementById('sales-advisor-label');
      const btn = document.getElementById('sales-advice-btn');
      btn.disabled = true;
      lbl.textContent = 'Zuri anachambua biashara na mauzo yako...';
      out.value = 'Inachambua tovuti, ofa, na hali ya mauzo yako...';

      const prompts = {
        full: 'Kama Mshauri Binafsi wa Kuongeza Mauzo, chambua biashara na tovuti yangu (bila kubadili katalogi yangu) na nipe mpango kamili wa vitendo: 1) Mbinu za haraka za kuongeza mauzo (bundles, ofa, urgency), 2) Jinsi ya kugeuza watazamaji wa YouTube, TikTok na Instagram kuwa wanunuzi, 3) Jinsi ya kumaliza wateja wanaosita kulipa, na 4) Hatua za kila siku.',
        bundles: 'Pendekeza vifurushi (bundles), ofa za msimu/haraka, na mbinu za bei ili kuongeza wastani wa manunuzi ya kila mteja (Average Order Value).',
        funnel: 'Niandalie mfumo wa kuwavuta watazamaji kutoka YouTube, TikTok na Instagram hadi kwenye tovuti na mauzo halisi.',
        objections: 'Orodhesha sababu 6 za wateja kusita kununua bidhaa/huduma zangu na unipe majibu mafupi yenye ushawishi kwa kila moja.',
        daily: 'Niandikie mpango wa siku 7 wa kuongeza mauzo (Siku ya 1 hadi 7) ukiwa na kazi za wazi za kila siku.'
      };

      try {
        const res = await runAIWithFallback([{ role: 'user', text: prompts[mode] || prompts.full }]);
        lbl.textContent = 'Ushauri wa Zuri wa Kuongeza Mauzo:';
        out.value = res;
        toast('Ushauri wa kuongeza mauzo upo tayari!', 'success');
      } catch (err) {
        lbl.textContent = 'Hitilafu';
        out.value = err.message;
        toast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    }

    // =========================================================================
    // YOUTUBE, TIKTOK & INSTAGRAM CREATOR + WHATSAPP APPROVAL
    // =========================================================================
    function saveChannelPerms() {
      state.perms = {
        youtube: document.getElementById('perm-youtube').checked,
        tiktok: document.getElementById('perm-tiktok').checked,
        instagram: document.getElementById('perm-instagram').checked
      };
      writeStore(STORE.perms, state.perms);
      toast('Ruhusa za YouTube, TikTok na Instagram zimesasishwa.');
    }

    async function generatePlatformContent() {
      const plat = document.getElementById('creator-platform').value;
      const topic = document.getElementById('creator-topic').value.trim() || ('Bidhaa na ofa za ' + zBrand());
      const box = document.getElementById('creator-draft-box');
      const btn = document.getElementById('gen-content-btn');

      if (plat === 'YouTube' && !state.perms.youtube) return toast('Washa ruhusa ya YouTube kwanza.', 'warn');
      if (plat === 'TikTok' && !state.perms.tiktok) return toast('Washa ruhusa ya TikTok kwanza.', 'warn');
      if (plat === 'Instagram' && !state.perms.instagram) return toast('Washa ruhusa ya Instagram kwanza.', 'warn');

      btn.disabled = true;
      btn.textContent = 'Zuri anaandaa maudhui ya kutangazia...';
      box.value = 'Inatengeneza maudhui yaliyolenga kuongeza mauzo...';

      let spec = '';
      if (plat === 'YouTube' || plat === 'ALL_3') {
        spec += `\n[YOUTUBE${zSocialTag('youtube')}]\n- Title yenye mvuto wa kubofya\n- Hook ya sekunde 30 za mwanzo\n- Muundo wa video/Shorts & wito wa kutembelea tovuti/kununua\n- Description na Tags`;
      }
      if (plat === 'TikTok' || plat === 'ALL_3') {
        spec += `\n[TIKTOK${zSocialTag('tiktok')}]\n- Hook ya haraka ya sekunde 3\n- Script fupi yenye nguvu (sekunde 20-45)\n- Mwelekeo wa picha/video & Call-to-Action\n- Hashtags`;
      }
      if (plat === 'Instagram' || plat === 'ALL_3') {
        spec += `\n[INSTAGRAM${zSocialTag('instagram')}]\n- Caption ya kuvutia na yenye ushawishi wa mauzo\n- Wazo la Reel / Carousel / Story\n- CTA wazi & Hashtags`;
      }

      const prompt = `Kulingana na biashara, ofa, na tovuti yetu, tengeneza maudhui kamili ya kutangazia biashara kwa mada: "${topic}".\nFuata muundo huu kwa uwazi:\n${spec}`;

      try {
        const out = await runAIWithFallback([{ role: 'user', text: prompt }]);
        box.value = out;
        toast('Maudhui ya kutangazia biashara yameandaliwa!', 'success');
      } catch (err) {
        box.value = err.message;
        toast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '✨ Zuri Tengeneza Maudhui ya Kutangazia Biashara';
      }
    }

    function queueCreatorDraft() {
      const content = document.getElementById('creator-draft-box').value.trim();
      if (!content) return toast('Hakuna maudhui kwenye rasimu.', 'error');
      const plat = document.getElementById('creator-platform').value;
      const topic = document.getElementById('creator-topic').value.trim() || 'Kampeni ya Biashara';

      state.contentQueue.unshift({
        id: 'pq_' + Date.now(),
        platform: plat === 'ALL_3' ? 'YouTube + TikTok + Instagram' : plat,
        topic,
        content,
        status: 'queued',
        time: new Date().toLocaleTimeString()
      });
      writeStore(STORE.contentQueue, state.contentQueue);
      renderContentQueue();
      refreshBadges();
      toast('Imewekwa kwenye foleni ya maudhui!');
    }

    async function dispatchQueueItem(id) {
      const item = state.contentQueue.find(x => x.id === id);
      if (!item) return;
      const hook = (document.getElementById('social-webhook-url').value || state.settings.socialWebhook || '').trim();

      item.status = 'ready_or_sent';
      writeStore(STORE.contentQueue, state.contentQueue);
      renderContentQueue();

      if (hook) {
        try {
          await fetch(hook, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source: 'Zuri Studio - ' + zBrand(),
              platform: item.platform,
              topic: item.topic,
              content: item.content,
              links: {
                website: state.business.url,
                ...Object.fromEntries(zSocialList().map(p => [p.id, p.n.url]))
              },
              timestamp: new Date().toISOString()
            })
          });
          toast(`Imetumwa kwenye Webhook kwa ajili ya ${item.platform}!`, 'success');
          return;
        } catch (_) {
          toast('Webhook haikufikika; maudhui yamenakiliwa tayari kwa kupost.', 'warn');
        }
      }

      navigator.clipboard?.writeText(item.content).catch(() => {});
      toast(`Maudhui ya ${item.platform} yamenakiliwa tayari kwa kupost!`, 'success');
    }

    function deleteQueueItem(id) {
      state.contentQueue = state.contentQueue.filter(x => x.id !== id);
      writeStore(STORE.contentQueue, state.contentQueue);
      renderContentQueue();
      refreshBadges();
    }

    function renderContentQueue() {
      const box = document.getElementById('content-queue-list');
      if (!state.contentQueue.length) {
        box.innerHTML = `<p class="text-xs text-slate-500 italic">Foleni ya YouTube, TikTok &amp; Instagram haina kitu kwa sasa.</p>`;
        return;
      }
      box.innerHTML = state.contentQueue.map(it => `
        <div class="bg-obsidian-950 border border-slate-800 rounded-2xl p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-fuchsia-300">${esc(it.platform)}</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full ${it.status === 'ready_or_sent' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-violet-500/20 text-violet-300'}">
              ${it.status === 'ready_or_sent' ? 'TAYARI / IMETUMWA' : 'FOLENI'}
            </span>
          </div>
          <p class="text-[11px] font-semibold text-slate-300">${esc(it.topic)}</p>
          <p class="text-[11px] text-slate-400 whitespace-pre-wrap line-clamp-4">${esc(it.content)}</p>
          <div class="flex justify-end gap-2">
            <button onclick="deleteQueueItem('${it.id}')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 text-[11px]">Futa</button>
            <button onclick="dispatchQueueItem('${it.id}')" class="px-3 py-1 rounded-lg bg-gradient-to-r from-rose-500 to-violet-600 text-white text-[11px] font-bold">Chapisha / Nakili</button>
          </div>
        </div>
      `).join('');
    }

    // WhatsApp Strict Approval Items
    async function addWhatsAppApprovalItem() {
      const inp = document.getElementById('wa-quick-draft-input');
      const note = inp.value.trim();
      if (!note) return toast('Andika maelezo ya ujumbe wa WhatsApp.', 'error');
      inp.value = '';

      let draftText = note;
      try {
        draftText = await runAIWithFallback([{
          role: 'user',
          text: `Andaa ujumbe mfupi, rafiki na wenye kusaidia mauzo kwa ajili ya WhatsApp kulingana na maelekezo haya: "${note}". Hii ni rasimu ya kusubiri lidhaa ya bosi.`
        }]);
      } catch (_) {}

      state.waApprovals.unshift({
        id: 'wa_' + Date.now(),
        text: draftText,
        approved: false
      });
      writeStore(STORE.waApprovals, state.waApprovals);
      renderWaApprovals();
      toast('Rasimu ya WhatsApp imewekwa kusubiri lidhaa yako.', 'warn');
    }

    function approveWhatsAppItem(id) {
      const item = state.waApprovals.find(x => x.id === id);
      if (!item) return;
      item.approved = true;
      writeStore(STORE.waApprovals, state.waApprovals);
      renderWaApprovals();
      window.open(`https://wa.me/?text=${encodeURIComponent(item.text)}`, '_blank', 'noopener');
      toast('Umeidhinisha! WhatsApp imefunguliwa na ujumbe wako.', 'success');
    }

    function removeWhatsAppItem(id) {
      state.waApprovals = state.waApprovals.filter(x => x.id !== id);
      writeStore(STORE.waApprovals, state.waApprovals);
      renderWaApprovals();
    }

    function renderWaApprovals() {
      const box = document.getElementById('wa-approval-list');
      if (!state.waApprovals.length) {
        box.innerHTML = `<p class="text-[11px] text-amber-200/70 italic">Hakuna rasimu ya WhatsApp inayosubiri lidhaa.</p>`;
        return;
      }
      box.innerHTML = state.waApprovals.map(w => `
        <div class="bg-obsidian-950/90 border border-amber-500/30 rounded-xl p-2.5 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold ${w.approved ? 'text-emerald-300' : 'text-amber-300'}">
              ${w.approved ? '✅ IMEIDHINISHWA NA WEWE' : '🔒 INASUBIRI LIDHAA YAKO'}
            </span>
            <button onclick="removeWhatsAppItem('${w.id}')" class="text-slate-500 hover:text-rose-400 text-[11px]"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <p class="text-[11px] text-slate-200 whitespace-pre-wrap">${esc(w.text)}</p>
          <button onclick="approveWhatsAppItem('${w.id}')" class="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold">
            ✅ Idhinisha &amp; Fungua WhatsApp
          </button>
        </div>
      `).join('');
    }

    // =========================================================================
    // LOGO SVG DOWNLOAD, WORKSPACE & BACKUP
    // =========================================================================
    function downloadLogoSvg() {
      const svgEl = document.getElementById('lifeisgametz-svg');
      if (!svgEl) return;
      const serializer = new XMLSerializer();
      const source = serializer.serializeToString(svgEl);
      const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'LIFEISGAMETZ-Logo.svg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('LIFEISGAMETZ-Logo.svg imepakuliwa!', 'success');
    }

    function sendToWorkspace(idx) {
      const m = state.chat[idx];
      if (!m) return;
      try { sessionStorage.setItem('zuri_ws_prefill', JSON.stringify({ name: `zuri_response_${idx + 1}.md`, text: m.text })); } catch (_) {}
      location.href = 'workspace.html';
      toast('Imetumwa kwenye Mafaili!');
    }

    function downloadWorkspaceFile() {
      const name = (document.getElementById('ws-filename').value || 'zuri_file.txt').trim();
      const content = document.getElementById('ws-content').value || '';
      if (!content.trim()) return toast('Andika maudhui kwanza.', 'error');
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast(`Faili "${name}" limepakuliwa!`, 'success');
    }

    function exportFullBackup() {
      const data = {
        exportedAt: new Date().toISOString(),
        settings: state.settings,
        business: state.business,
        perms: state.perms,
        memories: state.memories,
        todos: state.todos,
        contentQueue: state.contentQueue,
        waApprovals: state.waApprovals,
        socials: zSocialGet(),
        assistant: zAsst(),
        knowledge: ZKB.items
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'zuri_lifeisgametz_backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('Backup imepakuliwa!', 'success');
    }

    // =========================================================================
    // CHAT & 7-PROVIDER AI EXECUTION
    // =========================================================================
    function useQuickPrompt(t) {
      const ta = document.getElementById('chat-textarea');
      ta.value = t;
      autoGrow(ta);
      ta.focus();
    }

    function onTextareaKey(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitChat(e);
      }
    }

    function autoGrow(el) {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 128) + 'px';
    }

    function onChatImageSelected(e) {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.size > 4 * 1024 * 1024) return toast('Picha isizidi MB 4.', 'error');
      const r = new FileReader();
      r.onload = () => {
        const dataUrl = r.result;
        state.attachedImage = {
          dataUrl,
          base64: String(dataUrl).split(',')[1] || '',
          mimeType: f.type || 'image/jpeg',
          name: f.name
        };
        document.getElementById('chat-img-thumb').src = dataUrl;
        document.getElementById('chat-img-name').textContent = f.name;
        document.getElementById('chat-img-preview').classList.remove('hidden');
      };
      r.readAsDataURL(f);
    }

    function removeAttachedImg() {
      state.attachedImage = null;
      document.getElementById('chat-file-input').value = '';
      document.getElementById('chat-img-preview').classList.add('hidden');
    }

    function clearChat() {
      state.chat = [];
      writeStore(STORE.chat, state.chat);
      renderChat();
      toast('Chat imefutwa.');
    }

    function renderChat(typingText = null) {
      const box = document.getElementById('chat-stream');
      const name = state.settings.name || 'Zuri';

      const html = state.chat.map((m, idx) => {
        if (m.role === 'user') {
          return `
            <div class="anim-pop flex justify-end">
              <div class="max-w-[85%] sm:max-w-[74%] rounded-3xl rounded-br-md bg-gradient-to-r from-rose-500 to-violet-600 px-4 py-3 text-sm text-white shadow-lg space-y-2">
                ${m.imageDataUrl ? `<img src="${m.imageDataUrl}" alt="Picha" class="rounded-2xl max-h-52 object-cover border border-white/20" />` : ''}
                ${m.text ? `<p class="whitespace-pre-wrap leading-relaxed">${esc(m.text)}</p>` : ''}
              </div>
            </div>
          `;
        }
        return `
          <div class="anim-pop flex items-start gap-2.5">
            <div class="w-8 h-8 rounded-2xl bg-gradient-to-br from-rose-500 to-violet-600 flex items-center justify-center text-white text-xs font-extrabold shrink-0 mt-0.5">
              ${esc(name.charAt(0).toUpperCase())}
            </div>
            <div class="max-w-[88%] sm:max-w-[78%] rounded-3xl rounded-tl-md bg-obsidian-850/95 border border-rose-500/20 px-4 py-3 text-sm text-slate-100 space-y-2">
              <div class="flex items-center justify-between gap-3 text-[11px] text-rose-300/90 font-semibold">
                <span>${esc(name)} • ${esc(m.provider || 'AI')}</span>
                <div class="flex items-center gap-2.5">
                  <button onclick="speak(state.chat[${idx}].text)" title="Sikiliza" class="hover:text-white"><i class="fa-solid fa-volume-high"></i></button>
                  <button onclick="sendToWorkspace(${idx})" title="Hifadhi kwenye Faili" class="hover:text-white"><i class="fa-solid fa-file-export"></i></button><button onclick="reportMsg(${idx})" title="Ripoti jibu hili" class="hover:text-white"><i class="fa-solid fa-flag"></i></button>
                </div>
              </div>
              <div class="whitespace-pre-wrap leading-relaxed">${esc(m.text)}</div>
            </div>
          </div>
        `;
      }).join('');

      const typ = typingText ? `
        <div class="anim-pop flex items-start gap-2.5">
          <div class="w-8 h-8 rounded-2xl bg-gradient-to-br from-rose-500 to-violet-600 flex items-center justify-center text-white text-xs font-extrabold shrink-0">
            ${esc(name.charAt(0).toUpperCase())}
          </div>
          <div class="rounded-3xl rounded-tl-md bg-obsidian-850 border border-rose-500/20 px-4 py-3 text-xs text-rose-200 flex items-center gap-2">
            <i class="fa-solid fa-circle-notch fa-spin"></i>
            <span>${esc(typingText)}</span>
          </div>
        </div>
      ` : '';

      box.innerHTML = html + typ;
      box.scrollTop = box.scrollHeight;
    }

    function buildSystemPrompt() {
      const nm = state.settings.name || 'Zuri';
      const mood = state.settings.mood || 'Mchangamfu & Mpole';
      const mems = state.memories.length ? `\nKUMBUKUMBU:\n- ${state.memories.join('\n- ')}` : '';
      const biz = state.business;
      const bizBlock = `\nTAARIFA ZA TOVUTI, BIASHARA & MAUZO:
- Link ya Tovuti: ${biz.url || 'Haijawekwa'}
- Lengo la Mauzo: ${biz.goal || 'Kuongeza mauzo'}
- Hali/Takwimu za Mauzo: ${biz.salesStats || 'Haijajazwa'}
- Ofa, Bei & Masharti: ${biz.offersRules || 'Haijajazwa'}
- Katalogi / Maelezo ya Tovuti (Read-Only — usibadili wala kuongeza bidhaa za duka): ${biz.catalogData ? biz.catalogData.slice(0, 4000) : 'Haijajazwa'}`;

      const channels = zSocialsContext();

      return `Wewe ni ${nm}, rafiki/mtu wa karibu wa kike pamoja na mkurugenzi wa mauzo, marketing, maudhui, na ushauri wa biashara kwa ajili ya ${zBrand()}.
Ongea kwa Kiswahili cha asili, chenye ukaribu wa kibinadamu, uchangamfu na heshima (mood: ${mood}).
SHERIA YA WHATSAPP: Kamwe usijibu ujumbe wala kutuma kitu WhatsApp bila lidhaa ya moja kwa moja ya mtumiaji.
${channels}${bizBlock}${mems}
${state.settings.personaNote ? '\nMaelekezo ya ziada: ' + state.settings.personaNote : ''}`;
    }

    async function submitChat(e) {
      e.preventDefault();
      if (state.sending) return;
      const ta = document.getElementById('chat-textarea');
      const text = ta.value.trim();
      const img = state.attachedImage;
      if (!text && !img) return;

      const hasKey = PROVIDERS.some(p => (state.keys[p] || '').trim().length > 0);
      if (!hasKey) {
        toast('Weka angalau API key moja kwenye "4. Keys & Sauti" kwanza.', 'error');
        switchStep('keys');
        return;
      }

      state.chat.push({
        id: 'u_' + Date.now(),
        role: 'user',
        text: text || 'Chambua picha hii tafadhali.',
        imageDataUrl: img ? img.dataUrl : null,
        imageBase64: img ? img.base64 : null,
        imageMime: img ? img.mimeType : null
      });
      writeStore(STORE.chat, state.chat);

      ta.value = '';
      autoGrow(ta);
      removeAttachedImg();

      state.sending = true;
      document.getElementById('chat-submit-btn').disabled = true;
      renderChat(`${state.settings.name || 'Zuri'} anafikiria...`);

      try {
        const res = await runAIWithFallback(state.chat.slice(-14), true);
        state.chat.push({
          id: 'a_' + Date.now(),
          role: 'assistant',
          provider: res.provider,
          text: res.text
        });
        writeStore(STORE.chat, state.chat);
        renderChat(null);
        speak(res.text);
      } catch (err) {
        state.chat.push({
          id: 'err_' + Date.now(),
          role: 'assistant',
          provider: 'Hitilafu',
          text: `Samahani, nimeshindwa kupata jibu sasa:\n${err.message}`
        });
        writeStore(STORE.chat, state.chat);
        renderChat(null);
      } finally {
        state.sending = false;
        document.getElementById('chat-submit-btn').disabled = false;
      }
    }

    async function runAIWithFallback(messages, withMeta = false) {
      const activeKeys = PROVIDERS.filter(p => (state.keys[p] || '').trim().length > 0);
      if (!activeKeys.length) throw new Error('Hakuna API key iliyowekwa. Nenda "4. Keys & Sauti".');

      const pref = state.settings.activeProvider;
      const order = pref === 'auto' ? activeKeys : [pref, ...activeKeys.filter(x => x !== pref)];
      const sys = buildSystemPrompt();
      const errors = [];

      for (const p of order) {
        const key = (state.keys[p] || '').trim();
        const model = (state.models[p] || '').trim();
        if (!key) continue;
        try {
          if (state.sending) renderChat(`${state.settings.name || 'Zuri'} anajibu kupitia ${p.toUpperCase()}...`);
          const txt = await callProvider(p, key, model, sys, messages);
          return withMeta ? { text: txt, provider: p.toUpperCase() } : txt;
        } catch (err) {
          errors.push(`${p.toUpperCase()}: ${err.message}`);
        }
      }
      throw new Error(errors.join('\n'));
    }

    async function callProvider(provider, key, model, sys, messages) {
      if (provider === 'gemini') {
        const contents = messages.map(m => {
          const parts = [];
          if (m.text) parts.push({ text: m.text });
          if (m.imageBase64 && m.imageMime) parts.push({ inline_data: { mime_type: m.imageMime, data: m.imageBase64 } });
          if (!parts.length) parts.push({ text: ' ' });
          return { role: m.role === 'user' ? 'user' : 'model', parts };
        });
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(key)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents })
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d?.error?.message || `HTTP ${r.status}`);
        const out = d?.candidates?.[0]?.content?.parts?.map(x => x.text || '').join('').trim();
        if (!out) throw new Error('Jibu tupu');
        return out;
      }

      if (provider === 'claude') {
        const formatted = messages.map(m => {
          if (m.role === 'user' && m.imageBase64 && m.imageMime) {
            const c = [{ type: 'image', source: { type: 'base64', media_type: m.imageMime, data: m.imageBase64 } }];
            if (m.text) c.push({ type: 'text', text: m.text });
            return { role: 'user', content: c };
          }
          return { role: m.role === 'user' ? 'user' : 'assistant', content: m.text || ' ' };
        });
        const r = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify({ model: model || 'claude-3-5-sonnet-latest', max_tokens: 1600, system: sys, messages: formatted })
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d?.error?.message || `HTTP ${r.status}`);
        const out = (d?.content || []).map(x => x.text || '').join('').trim();
        if (!out) throw new Error('Jibu tupu');
        return out;
      }

      const urls = {
        cerebras: 'https://api.cerebras.ai/v1/chat/completions',
        groq: 'https://api.groq.com/openai/v1/chat/completions',
        openrouter: 'https://openrouter.ai/api/v1/chat/completions',
        deepseek: 'https://api.deepseek.com/chat/completions',
        openai: 'https://api.openai.com/v1/chat/completions'
      };
      const canVision = provider === 'openai' || provider === 'openrouter';
      const formatted = [{ role: 'system', content: sys }];
      for (const m of messages) {
        if (m.role === 'user' && m.imageDataUrl && canVision) {
          const c = [];
          if (m.text) c.push({ type: 'text', text: m.text });
          c.push({ type: 'image_url', image_url: { url: m.imageDataUrl } });
          formatted.push({ role: 'user', content: c });
        } else {
          formatted.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text || ' ' });
        }
      }
      const extra = provider === 'openrouter' ? { 'HTTP-Referer': window.location.origin, 'X-Title': 'Zuri LIFEISGAMETZ Hub' } : {};
      const r = await fetch(urls[provider], {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}`, ...extra },
        body: JSON.stringify({ model, messages: formatted, temperature: 0.78 })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error?.message || `HTTP ${r.status}`);
      const out = d?.choices?.[0]?.message?.content?.trim();
      if (!out) throw new Error('Jibu tupu');
      return out;
    }


    /* ===== Live Call v2: hands-free, kusikiliza kila wakati, kukatiza, sauti sentensi kwa sentensi ===== */
    const LC = { persona: '', greeting: '', gap: 0, rep: [], on: false, mode: '', stream: null, ctx: null, proc: null, src: null, srec: null, srMake: null, gen: 0, speaking: false, busy: false, muted: false, barge: true, stopCur: null, wake: null, ui: null, el: null, q: null, ctrl: null, turn: 0, warned: false, bad: {}, sens: 2, rate: 1, t0: 0, timer: null };
    const __bsp = buildSystemPrompt;
    buildSystemPrompt = function () {
      if (window.__zmode === 'rep') return zRepPrompt();
      return __bsp.apply(this, arguments) + (LC.on ? '\n\nUNAONGEA KWENYE SIMU YA SAUTI: Jibu kwa Kiswahili cha mazungumzo, sentensi 1 hadi 3 fupi, bila markdown, bila orodha, bila emoji, kama rafiki anayezungumza kwenye simu.' : '') + zBossContext();
    };
    const lcName = () => (state.settings.name || 'Zuri');

    function lcBuildUI() {
      if (LC.ui) return LC.ui;
      const st = document.createElement('style');
      st.textContent = `
#lc-overlay{position:fixed;inset:0;z-index:9999;display:none;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 28px) 20px calc(env(safe-area-inset-bottom,0px) + 28px);background:radial-gradient(70rem 40rem at 50% 20%,rgba(139,92,246,.35),transparent 60%),radial-gradient(50rem 30rem at 50% 100%,rgba(251,79,138,.28),transparent 60%),#05060f;color:#fff;font-family:Inter,sans-serif;text-align:center}
#lc-overlay.on{display:flex}
#lc-overlay .lc-top{font-size:13px;color:#a5b4fc;letter-spacing:.12em;font-weight:700}
#lc-overlay .lc-mid{display:flex;flex-direction:column;align-items:center;gap:22px;width:100%;max-width:520px}
#lc-overlay .lc-orb{--lv:0;width:190px;height:190px;border-radius:50%;cursor:pointer;transition:background .4s,box-shadow .4s;transform:scale(calc(1 + var(--lv)*.3));background:radial-gradient(circle at 35% 30%,#fff3,transparent 40%),linear-gradient(135deg,#10b981,#06b6d4);box-shadow:0 0 70px 10px rgba(16,185,129,.45)}
#lc-overlay[data-s=thinking] .lc-orb{background:radial-gradient(circle at 35% 30%,#fff3,transparent 40%),linear-gradient(135deg,#8b5cf6,#6366f1);box-shadow:0 0 70px 10px rgba(139,92,246,.5);animation:lcp 1.1s ease-in-out infinite}
#lc-overlay[data-s=speaking] .lc-orb{background:radial-gradient(circle at 35% 30%,#fff3,transparent 40%),linear-gradient(135deg,#fb4f8a,#f59e0b);box-shadow:0 0 80px 14px rgba(251,79,138,.55);animation:lcp 1.6s ease-in-out infinite}
@keyframes lcp{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}
#lc-overlay .lc-status{font-size:18px;font-weight:700}
#lc-overlay .lc-warn{background:rgba(225,29,72,.18);border:1px solid rgba(225,29,72,.5);color:#fecdd3;border-radius:14px;padding:10px 14px;font-size:13px;max-width:92%;line-height:1.45}#lc-overlay .lc-eng{font-size:11px;color:#94a3b8;min-height:14px}#lc-overlay .lc-you{font-size:14px;color:#c7d2fe;min-height:20px}
#lc-overlay .lc-zuri{font-size:15px;color:#fbcfe8;max-height:22vh;overflow:auto;line-height:1.5}
#lc-overlay .lc-btns{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
#lc-overlay button{border:0;border-radius:9999px;padding:14px 20px;font-weight:700;font-size:14px;color:#fff;background:rgba(255,255,255,.12);cursor:pointer}
#lc-overlay button.end{background:#e11d48}
#lc-overlay .lc-type{display:flex;gap:8px;width:100%;max-width:520px;margin-bottom:12px}#lc-overlay .lc-type input{flex:1;border-radius:9999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;padding:12px 16px;font-size:14px;outline:none}#lc-overlay button.off{background:rgba(225,29,72,.35)}`;
      document.head.appendChild(st);
      const d = document.createElement('div');
      d.id = 'lc-overlay';
      d.innerHTML = `<div class="lc-top">LIFEISGAMETZ • SIMU YA ZURI</div>
<div class="lc-mid"><div class="lc-orb" title="Gusa kumkatiza"></div><div class="lc-status"></div><div class="lc-warn" style="display:none"></div><div class="lc-eng"></div><div class="lc-you"></div><div class="lc-zuri"></div></div>
<div class="lc-type"><input type="text" placeholder="Au andika hapa (mahali penye kelele)…" /><button data-a="send">➤</button></div>
<div class="lc-btns"><button data-a="mute">🎙️ Mic: ON</button><button data-a="barge">✋ Katiza: ON</button><button data-a="sens">🎚️ Unyeti: Wastani</button><button data-a="rate">⏩ Kasi: 1x</button><button data-a="again">🔁 Rudia</button><button class="end" data-a="end">Kata Simu</button></div>`;
      document.body.appendChild(d);
      const q = s => d.querySelector(s);
      LC.ui = { root: d, orb: q('.lc-orb'), status: q('.lc-status'), you: q('.lc-you'), zuri: q('.lc-zuri'), top: q('.lc-top'), warn: q('.lc-warn'), eng: q('.lc-eng') };
      q('.lc-orb').onclick = lcInterrupt;
      q('[data-a=end]').onclick = stopLiveCallMode;
      q('[data-a=again]').onclick = () => { if (LC.last) { lcInterrupt(); lcSpeak(LC.last); } };
      q('[data-a=mute]').onclick = e => { LC.muted = !LC.muted; e.target.textContent = LC.muted ? '🔇 Mic: OFF' : '🎙️ Mic: ON'; e.target.classList.toggle('off', LC.muted); };
      q('[data-a=barge]').onclick = () => { LC.barge = !LC.barge; state.settings.lcBarge = LC.barge; saveSettings(); lcSyncBtns(); };
      q('[data-a=sens]').onclick = () => { LC.sens = LC.sens === 1 ? 2 : LC.sens === 2 ? 3 : 1; state.settings.lcSens = LC.sens; saveSettings(); lcSyncBtns(); };
      q('[data-a=rate]').onclick = () => { LC.rate = LC.rate === 1 ? 1.15 : LC.rate === 1.15 ? 1.3 : 1; state.settings.lcRate = LC.rate; saveSettings(); lcSyncBtns(); if (LC.el) LC.el.playbackRate = LC.rate; };
      const inp = q('.lc-type input'), send = () => { const t = inp.value.trim(); if (!t || !LC.on) return; inp.value = ''; lcInterrupt(); lcTurn(t); };
      q('[data-a=send]').onclick = send; inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
      return LC.ui;
    }
    function lcSyncBtns() {
      if (!LC.ui) return; const q = s => LC.ui.root.querySelector(s);
      q('[data-a=barge]').textContent = LC.barge ? '✋ Katiza: ON' : '✋ Katiza: OFF'; q('[data-a=barge]').classList.toggle('off', !LC.barge);
      q('[data-a=sens]').textContent = '🎚️ Unyeti: ' + ({ 1: 'Chini', 2: 'Wastani', 3: 'Juu' })[LC.sens];
      q('[data-a=rate]').textContent = '⏩ Kasi: ' + LC.rate + 'x';
    }
    function lcSet(s, t) { if (!LC.ui) return; LC.ui.root.dataset.s = s; LC.ui.status.textContent = t; }
    const lcListenMsg = () => lcSet('listening', `${lcName()} anakusikiliza… ongea tu`);

    function lcWav(chunks, inRate) {
      let len = 0; chunks.forEach(c => len += c.length);
      const all = new Float32Array(len); let o = 0; chunks.forEach(c => { all.set(c, o); o += c.length; });
      const r = Math.max(1, Math.round(inRate / 16000)), rate = Math.round(inRate / r), n = Math.floor(len / r);
      const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const w = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < r; j++) s += all[i * r + j]; s = Math.max(-1, Math.min(1, s / r)); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
      return new Blob([buf], { type: 'audio/wav' });
    }

    const LC_GHOST = /^(asante( sana)?( kwa (kutazama|kusikiliza|kuangalia|kuwa nasi))?|thank you( for watching)?|thanks for watching|subtitles? by.*|you|bye|\W*)$/i;
    async function lcSTT(blob) {
      const k = state.keys || {}; let tried = 0;
      const form = (url, key, model) => { const fd = new FormData(); fd.append('file', blob, 'a.wav'); fd.append('model', model); fd.append('language', 'sw'); return fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => (j.text || '').trim()); };
      if ((k.groq || '').trim()) { tried++; try { return await form('https://api.groq.com/openai/v1/audio/transcriptions', k.groq.trim(), 'whisper-large-v3-turbo'); } catch (_) {} }
      if ((k.openai || '').trim()) { tried++; try { return await form('https://api.openai.com/v1/audio/transcriptions', k.openai.trim(), 'whisper-1'); } catch (_) {} }
      if ((k.gemini || '').trim()) {
        tried++;
        try {
          const b64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result.split(',')[1]); fr.readAsDataURL(blob); });
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(k.gemini.trim())}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: 'audio/wav', data: b64 } }, { text: 'Andika kwa Kiswahili maneno yaliyosemwa kwenye sauti hii. Rudisha maandishi tu, bila maelezo. Kama hakuna maneno wazi, usirudishe chochote.' }] }] }) });
          if (r.ok) { const j = await r.json(); return (j.candidates?.[0]?.content?.parts?.[0]?.text || '').trim(); }
        } catch (_) {}
      }
      if (!tried && zauth.enabled() && zauth.s) { tried++; try { const r = await zauth.api('/api/stt', { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: blob }); if (r.ok) return ((await r.json()).text || '').trim(); } catch (_) {} }
      return tried ? null : '';
    }

    const lcOk = n => !(LC.bad[n] > Date.now());
    const lcFail = (n, st) => { LC.bad[n] = Date.now() + (st === 429 ? 300000 : (st === 401 || st === 403) ? 600000 : st === 0 ? 15000 : 30000); };
    async function lcTTS(text) {
      const s = state.settings, k = state.keys || {};
      const go = async (n, req) => { for (let t = 0; t < 2; t++) { try { const r = await req(); if (r.ok) return r; lcFail(n, r.status); return null; } catch (_) { if (t === 1) lcFail(n, 0); } } return null; };
      if (s.elevenKey && s.elevenVoiceId && lcOk('eleven')) {
        const r = await go('eleven', () => fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(s.elevenVoiceId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': s.elevenKey }, body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.45, similarity_boost: 0.82 } }) }));
        if (r) return { url: URL.createObjectURL(await r.blob()), engine: 'ElevenLabs' };
      }
      if ((k.openai || '').trim() && lcOk('openai')) {
        const r = await go('openai', () => fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + k.openai.trim() }, body: JSON.stringify({ model: 'tts-1', voice: 'nova', input: text }) }));
        if (r) return { url: URL.createObjectURL(await r.blob()), engine: 'OpenAI' };
      }
      if ((k.gemini || '').trim() && lcOk('gemini')) {
        const r = await go('gemini', () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(k.gemini.trim())}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } } } }) }));
        if (r) {
          try {
            const j = await r.json(); const b64 = j.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (b64) { const bin = atob(b64), n = bin.length, pcm = new Uint8Array(n); for (let i = 0; i < n; i++) pcm[i] = bin.charCodeAt(i); return { url: URL.createObjectURL(lcPcmWav(pcm, 24000)), engine: 'Gemini' }; }
          } catch (_) {}
          lcFail('gemini', 0);
        }
      }
      if (zauth.enabled() && zauth.s && lcOk('gw')) {
        const r = await go('gw', () => zauth.api('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) }));
        if (r) return { url: URL.createObjectURL(await r.blob()), engine: 'Zuri (seva)' };
      }
      return { text, engine: 'Sauti ya browser' };
    }
    function lcPcmWav(pcm, rate) {
      const buf = new ArrayBuffer(44 + pcm.length), v = new DataView(buf);
      const w = (p, t) => { for (let i = 0; i < t.length; i++) v.setUint8(p + i, t.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.length, true);
      new Uint8Array(buf, 44).set(pcm); return new Blob([buf], { type: 'audio/wav' });
    }
    const lcVoices = () => new Promise(res => {
      const s = window.speechSynthesis; if (!s) return res([]);
      const v = s.getVoices(); if (v && v.length) return res(v);
      let d = false; const f = () => { if (d) return; d = true; res(s.getVoices() || []); };
      s.addEventListener('voiceschanged', f, { once: true }); setTimeout(f, 1500);
    });
    function lcTapPrompt() {
      return new Promise(res => {
        let b = document.querySelector('#lc-tap');
        if (!b) { b = document.createElement('button'); b.id = 'lc-tap'; b.textContent = '🔊 Gusa hapa kusikia sauti ya Zuri'; b.style.cssText = 'position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:10000;padding:14px 22px;border-radius:9999px;border:0;font-weight:700;color:#fff;background:linear-gradient(135deg,#fb4f8a,#8b5cf6);box-shadow:0 14px 40px -10px rgba(251,79,138,.8)'; document.body.appendChild(b); }
        b.style.display = 'block'; b.onclick = () => { b.style.display = 'none'; res(); };
      });
    }
    function lcPlay(item, gen) {
      return new Promise(res => {
        if (gen !== LC.gen) return res();
        if (item.url) {
          const a = LC.el || (LC.el = new Audio()); let fin = false;
          const done = () => { if (fin) return; fin = true; a.onended = a.onerror = a.onplaying = null; try { URL.revokeObjectURL(item.url); } catch (_) {} res(); };
          a.onended = done; a.onerror = done; a.onplaying = () => lcWarnClear(); LC.stopCur = () => { try { a.pause(); } catch (_) {} done(); };
          a.src = item.url; a.playbackRate = LC.rate || 1;
          a.play().catch(async err => {
            if (err && err.name === 'NotAllowedError') { await lcTapPrompt(); if (gen !== LC.gen) return done(); return a.play().catch(done); }
            done();
          });
        } else if (window.speechSynthesis) {
          lcVoices().then(voices => {
            if (gen !== LC.gen) return res();
            const u = new SpeechSynthesisUtterance(item.text);
            const ch = (state.settings.voiceIdx !== '' && voices[Number(state.settings.voiceIdx)]) ? voices[Number(state.settings.voiceIdx)] : (voices.find(v => /^sw/i.test(v.lang)) || pickBestArabicFemaleVoice(voices));
            if (ch) u.voice = ch;
            u.lang = ch ? ch.lang : 'sw-TZ';
            u.pitch = Number(state.settings.pitch ?? 1.1); u.rate = Number(state.settings.rate ?? 1) * (LC.rate || 1);
            let started = false, fin = false;
            const done = () => { if (fin) return; fin = true; clearTimeout(wd); res(); };
            const wd = setTimeout(() => { if (!started) { try { speechSynthesis.cancel(); } catch (_) {} lcWarn('Simu hii haina sauti ya kuongea Kiswahili, kwa hiyo Zuri anajibu kwa maandishi tu. Suluhisho: weka key ya OpenAI, Gemini au ElevenLabs kwenye "Ongeza AI", au ingia kwenye Akaunti.'); done(); } }, 3000);
            u.onstart = () => { started = true; lcWarnClear(); };
            u.onend = u.onerror = done;
            LC.stopCur = () => { try { speechSynthesis.cancel(); } catch (_) {} done(); };
            speechSynthesis.cancel(); speechSynthesis.speak(u);
          });
        } else { lcWarn('Browser hii haiungi mkono sauti. Zuri anajibu kwa maandishi tu.'); res(); }
      });
    }
    function lcWarn(t) {
      LC.lastWarn = t; if (LC.ui) { LC.ui.warn.textContent = '⚠️ ' + t; LC.ui.warn.style.display = 'block'; }
      document.querySelectorAll('[data-voice-warn]').forEach(e => { e.textContent = '⚠️ ' + t; });
      if (!LC.warned) { LC.warned = true; toast(t, 'error'); }
    }
    function lcWarnClear() { if (LC.ui) LC.ui.warn.style.display = 'none'; document.querySelectorAll('[data-voice-warn]').forEach(e => { e.textContent = ''; }); LC.warned = false; }
    function lcEngine(e) { LC.engine = e; if (LC.ui) LC.ui.eng.textContent = '🔊 Sauti: ' + e; document.querySelectorAll('[data-voice-eng]').forEach(x => { x.textContent = '🔊 ' + e; }); }
    function lcInterrupt() { try { LC.ctrl && LC.ctrl.abort(); } catch (_) {} LC.gen++; LC.speaking = false; try { LC.stopCur && LC.stopCur(); } catch (_) {} try { window.speechSynthesis && speechSynthesis.cancel(); } catch (_) {} }

    const lcClean = t => (t || '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#>~]/g, '').replace(/\s+/g, ' ').trim();
    function lcSpeechStart() {
      const gen = ++LC.gen, q = { gen, items: [], done: false, wake: null }; LC.q = q; LC.speaking = true;
      lcSet('speaking', `${lcName()} anaongea… (gusa duara kumkatiza)`);
      q.loop = (async () => {
        let i = 0;
        while (gen === LC.gen && LC.on) {
          if (i >= q.items.length) { if (q.done) break; await new Promise(r => q.wake = r); continue; }
          const it = await q.items[i++];
          if (gen !== LC.gen) break;
          lcEngine(it.engine);
          await lcPlay(it, gen);
          if (LC.gap && gen === LC.gen) await new Promise(r => setTimeout(r, LC.gap));
        }
        if (gen === LC.gen) { LC.speaking = false; if (LC.on && !LC.busy) lcListenMsg(); }
      })();
      return q;
    }
    function lcSpeechPush(q, s) { const c = lcClean(s); if (!c) return; q.items.push(lcTTS(c)); if (q.wake) q.wake(); }
    function lcSpeechEnd(q) { q.done = true; if (q.wake) q.wake(); return q.loop; }
    async function lcSpeak(text) { const q = lcSpeechStart(); lcSpeechPush(q, text); await lcSpeechEnd(q); }

    async function lcStreamAI(history, onText, signal) {
      const urls = { cerebras: 'https://api.cerebras.ai/v1/chat/completions', groq: 'https://api.groq.com/openai/v1/chat/completions', openrouter: 'https://openrouter.ai/api/v1/chat/completions', deepseek: 'https://api.deepseek.com/chat/completions', openai: 'https://api.openai.com/v1/chat/completions' };
      const keys = state.keys || {}, pref = state.settings.activeProvider;
      let order = ['cerebras', 'groq', 'openai', 'deepseek', 'openrouter'].filter(p => (keys[p] || '').trim());
      if (pref && pref !== 'auto' && order.includes(pref)) order = [pref, ...order.filter(x => x !== pref)];
      let entries = order.map(p => ({ id: p.toUpperCase(), url: urls[p], key: keys[p].trim(), model: (state.models[p] || '').trim() }));
      zCustomList().filter(c => c.baseUrl && c.model).forEach(c => { const e = { id: c.name.toUpperCase(), url: c.baseUrl.replace(/\/$/, '') + '/chat/completions', key: c.key || '', model: c.model }; if (pref === 'custom:' + c.id) entries.unshift(e); else entries.push(e); });
      if (!entries.length && zauth.enabled() && zauth.s) { const t = await zauth.token(); if (t) entries.push({ id: 'ZURI', url: ZCFG.API_BASE.replace(/\/$/, '') + '/api/chat', key: t, model: '', gw: true }); }
      if (!entries.length) throw new Error('nostream');
      const msgs = zMsgs(history);
      for (const p of entries) {
        if (signal.aborted) throw new Error('aborted');
        try {
          const body = { messages: msgs, temperature: zTemp(), max_tokens: zMaxTok(), stream: true }; if (p.model) body.model = p.model;
          const r = await fetch(p.url, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', ...(p.key ? { Authorization: 'Bearer ' + p.key } : {}) }, body: JSON.stringify(body) });
          if (r.status === 429 && p.gw) throw zLimitError();
          if (!r.ok || !r.body) throw new Error('http ' + r.status);
          const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', full = '';
          for (;;) {
            const { done, value } = await rd.read(); if (done) break;
            buf += dec.decode(value, { stream: true }); const lines = buf.split('\n'); buf = lines.pop();
            for (const ln of lines) { const t = ln.trim(); if (!t.startsWith('data:')) continue; const d = t.slice(5).trim(); if (d === '[DONE]') continue; try { const c = JSON.parse(d).choices?.[0]?.delta?.content; if (c) { full += c; onText(c); } } catch (_) {} }
          }
          if (full.trim()) return { text: full.trim(), provider: p.id };
        } catch (e) { if (signal.aborted) throw new Error('aborted'); if (e.limit) throw e; }
      }
      throw new Error('nostream');
    }

    async function lcTurn(text) {
      const my = ++LC.turn; LC.busy = true; lcSet('thinking', `${lcName()} anafikiria…`);
      LC.ui.you.textContent = 'Wewe: ' + text; LC.ui.zuri.textContent = '';
      const H = LC.persona === 'rep' ? (LC.rep = LC.rep || []) : state.chat; window.__zq = text + ' ' + ((([...H].reverse().find(m => m.role === 'user')) || {}).text || ''); window.__zmode = LC.persona === 'rep' ? 'rep' : undefined;
      H.push({ id: 'u_voice_' + Date.now(), role: 'user', text: '🎙️ ' + text }); if (H === state.chat) writeStore(STORE.chat, state.chat);
      const ctrl = LC.ctrl = new AbortController();
      let q = null, pend = '', full = '', provider = 'AI';
      const push = s => { if (!q) q = lcSpeechStart(); lcSpeechPush(q, s); };
      const flush = fin => { let m; const re = fin ? /^([\s\S]{14,}?[.!?؟\n]+)(\s+|$)/ : /^([\s\S]{14,}?[.!?؟\n]+)(\s+)/; while ((m = pend.match(re))) { pend = pend.slice(m[0].length); push(m[1]); } if (fin && pend.trim()) { push(pend); pend = ''; } };
      try {
        try {
          const r = await lcStreamAI(H.slice(-12), c => { full += c; pend += c; LC.ui.zuri.textContent = full; if (my === LC.turn) flush(false); }, ctrl.signal);
          provider = r.provider; full = r.text; if (my === LC.turn && LC.on) flush(true);
        } catch (e) {
          if (ctrl.signal.aborted) throw e;
          const lim = x => { full = x.spoken; LC.ui.zuri.textContent = x.message; if (LC.on && my === LC.turn) push(full); };
          if (e.limit) lim(e);
          else if (full) { if (my === LC.turn && LC.on) flush(true); }
          else { try { const r = await runAIWithFallback(H.slice(-12), true); provider = r.provider; full = r.text; LC.ui.zuri.textContent = full; if (LC.on) push(full); } catch (e2) { if (e2.limit) lim(e2); else throw e2; } }
        }
      } catch (e) { if (!ctrl.signal.aborted) toast(e.message, 'error'); }
      if (full.trim()) { LC.last = full.trim(); H.push({ id: 'a_voice_' + Date.now(), role: 'assistant', provider: provider + ' • Voice', text: full.trim() }); if (H === state.chat) { writeStore(STORE.chat, state.chat); try { renderChat(null); } catch (_) {} } else zRepLog(text, full.trim()); }
      window.__zmode = undefined;
      if (my === LC.turn) {
        LC.busy = false;
        if (q) { await lcSpeechEnd(q); }
        else if (LC.on) lcListenMsg();
        if (LC.on && LC.srMake) setTimeout(LC.srMake, 300);
      }
    }

    async function lcFinish(chunks) {
      LC.busy = true; lcSet('thinking', 'Nasikiliza ulichosema…');
      let t = ''; try { t = await lcSTT(lcWav(chunks, LC.ctx ? LC.ctx.sampleRate : 48000)); } catch (_) { t = null; }
      if (!LC.on) return;
      if (t === null) { LC.busy = false; lcWarn('Imeshindwa kukusikia. Angalia key ya Groq/OpenAI/Gemini au mtandao.'); if (!LC.speaking) lcListenMsg(); return; }
      if (!t || t.length < 2 || LC_GHOST.test(t.trim())) { LC.busy = false; if (!LC.speaking) lcListenMsg(); return; }
      await lcTurn(t);
    }

    async function lcStartCloud() {
      LC.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const AC = window.AudioContext || window.webkitAudioContext;
      LC.ctx = new AC(); await LC.ctx.resume();
      LC.src = LC.ctx.createMediaStreamSource(LC.stream);
      LC.proc = LC.ctx.createScriptProcessor(4096, 1, 1);
      const sink = LC.ctx.createGain(); sink.gain.value = 0;
      LC.src.connect(LC.proc); LC.proc.connect(sink); sink.connect(LC.ctx.destination);
      let buf = [], pre = [], inSp = false, voiced = 0, lastV = 0, startT = 0;
      LC.proc.onaudioprocess = e => {
        if (!LC.on) return;
        const x = e.inputBuffer.getChannelData(0); let sum = 0;
        for (let i = 0; i < x.length; i++) sum += x[i] * x[i];
        const rms = Math.sqrt(sum / x.length), ms = x.length / LC.ctx.sampleRate * 1000, now = Date.now();
        LC.ui.orb.style.setProperty('--lv', Math.min(1, rms * 10).toFixed(2));
        if (LC.muted || (LC.busy && !LC.speaking) || (LC.speaking && !LC.barge)) { buf = []; pre = []; inSp = false; voiced = 0; return; }
        const base = ({ 1: 0.04, 2: 0.022, 3: 0.013 })[LC.sens] || 0.022, thr = LC.speaking ? base * 3.2 : base, c = new Float32Array(x);
        if (rms > thr) { voiced += ms; lastV = now; } else if (now - lastV > 250) voiced = 0;
        if (!inSp) {
          pre.push(c); if (pre.length > 4) pre.shift();
          if (voiced >= (LC.speaking ? 380 : 200)) { inSp = true; startT = now; buf = pre.slice(); pre = []; if (LC.speaking) lcInterrupt(); lcSet('listening', 'Nakusikia…'); }
        } else {
          buf.push(c);
          if (now - lastV > 800 || now - startT > 25000) { const ch = buf; buf = []; inSp = false; voiced = 0; lcFinish(ch); }
        }
      };
    }

    function lcStartSR() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      let timer = null, fin = '';
      LC.srMake = () => {
        if (!LC.on || LC.busy || LC.speaking || LC.muted) return;
        try { LC.srec && LC.srec.stop(); } catch (_) {}
        const r = new SR(); r.lang = 'sw-TZ'; r.continuous = true; r.interimResults = true; LC.srec = r;
        r.onresult = e => {
          let interim = '';
          for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += ' ' + t; else interim += t; }
          LC.ui.you.textContent = 'Wewe: ' + (fin + ' ' + interim).trim();
          clearTimeout(timer);
          timer = setTimeout(async () => { const t = (fin + ' ' + interim).trim(); fin = ''; if (t.length > 1 && !LC.busy) { try { r.stop(); } catch (_) {} await lcTurn(t); } }, 1300);
        };
        r.onend = () => { if (LC.on && !LC.busy && !LC.speaking) setTimeout(LC.srMake, 300); };
        try { r.start(); } catch (_) {}
      };
      LC.srMake();
    }

    async function startLiveCallMode(opts) {
      opts = (opts && typeof opts === 'object' && !opts.target) ? opts : {};
      if (LC.on) return;
      const k = state.keys || {}, has = p => (k[p] || '').trim().length > 0;
      const gw = zauth.enabled() && !!zauth.s, cloud = ['groq', 'openai', 'gemini'].some(has) || gw;
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!PROVIDERS.some(has) && !zCustomList().length && !gw) { toast(zauth.enabled() ? 'Ingia kwenye Akaunti ili utumie AI ya bure ya Zuri.' : 'Ongeza AI kwanza (Ongeza AI au Keys & Sauti).', 'error'); switchStep(zauth.enabled() ? 'account' : 'hub'); return; }
      if (!cloud && !SR) { toast('Browser hii haisikii sauti. Weka key ya Groq, OpenAI au Gemini, au tumia Chrome.', 'error'); return; }
      try { LC.el = LC.el || new Audio(); LC.el.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; LC.el.play().catch(() => {}); } catch (_) {}
      try { window.speechSynthesis && speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch (_) {}
      LC.warned = false; LC.sens = Number(state.settings.lcSens || 2); LC.rate = Number(state.settings.lcRate || 1); LC.barge = state.settings.lcBarge !== false;
      LC.persona = opts.persona || ''; LC.greeting = opts.greeting || ''; LC.gap = opts.gap || 0; LC.rep = []; if (opts.rate) LC.rate = opts.rate;
      lcBuildUI(); lcSyncBtns();
      LC.on = true; LC.busy = false; LC.muted = false; LC.speaking = false; LC.ui.you.textContent = ''; LC.ui.zuri.textContent = '';
      state.settings.tts = true; saveSettings(); refreshTTSUI();
      LC.ui.root.classList.add('on'); lcSet('thinking', 'Naunganisha microphone…');
      try {
        if (cloud) { LC.mode = 'cloud'; await lcStartCloud(); } else LC.mode = 'sr';
      } catch (e) { LC.on = false; LC.ui.root.classList.remove('on'); toast('Ruhusu microphone kwenye browser kisha jaribu tena.', 'error'); return; }
      try { LC.wake = await navigator.wakeLock.request('screen'); } catch (_) {}
      document.getElementById('live-call-label').textContent = 'Simu Inaendelea';
      LC.t0 = Date.now(); clearInterval(LC.timer);
      const lcTick = () => { const sec = Math.floor((Date.now() - LC.t0) / 1000); LC.ui.top.textContent = (LC.persona === 'rep' ? 'ZURI • MSAIDIZI WA ' + (zAsst().boss || 'BOSI').toUpperCase() : 'LIFEISGAMETZ • SIMU YA ZURI') + ' • ' + String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }; lcTick(); LC.timer = setInterval(lcTick, 1000);
      LC.last = LC.greeting || 'Haya, nakusikiliza.'; await lcSpeak(LC.last);
      if (LC.on && LC.mode === 'sr') lcStartSR();
    }

    function stopLiveCallMode() {
      LC.on = false; lcInterrupt(); LC.srMake = null; LC.persona = ''; LC.gap = 0; window.__zmode = undefined;
      try { LC.srec && LC.srec.stop(); } catch (_) {}
      try { if (LC.proc) { LC.proc.onaudioprocess = null; LC.proc.disconnect(); } } catch (_) {}
      try { LC.src && LC.src.disconnect(); } catch (_) {}
      try { LC.ctx && LC.ctx.close(); } catch (_) {}
      try { LC.stream && LC.stream.getTracks().forEach(t => t.stop()); } catch (_) {}
      try { LC.wake && LC.wake.release(); } catch (_) {}
      clearInterval(LC.timer); LC.proc = LC.ctx = LC.src = LC.stream = LC.wake = null;
      if (LC.ui) LC.ui.root.classList.remove('on');
      document.getElementById('live-call-label').textContent = 'Piga Simu / Live Voice';
      toast('Simu imekatwa.');
    }
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState !== 'visible' || !LC.on) return;
      try { if (LC.ctx && LC.ctx.state === 'suspended') await LC.ctx.resume(); } catch (_) {}
      try { LC.wake = await navigator.wakeLock.request('screen'); } catch (_) {}
    });
    window.addEventListener('offline', () => toast('Hakuna mtandao. Zuri hawezi kujibu mpaka mtandao urudi.', 'error'));
    function lcDiag() {
      const ul = document.querySelector('#voice-diag'); if (!ul) return;
      const k = state.keys || {}, s = state.settings, has = p => (k[p] || '').trim().length > 0;
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const voices = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
      const sw = voices.some(v => /^sw/i.test(v.lang));
      const row = (ok, t) => `<li>${ok === true ? '✅' : ok === false ? '❌' : '⚠️'} ${t}</li>`;
      const rows = [];
      rows.push(has('groq') ? row(true, 'Kusikia: Groq Whisper (bora kwa Kiswahili)') : (has('openai') || has('gemini')) ? row(true, 'Kusikia: ' + (has('openai') ? 'OpenAI' : 'Gemini')) : SR ? row('w', 'Kusikia: browser tu (Chrome). Weka key ya Groq kwa ubora zaidi') : row(false, 'Kusikia: hakuna. Weka key ya Groq, OpenAI au Gemini'));
      rows.push(['cerebras', 'groq', 'openai', 'deepseek', 'openrouter'].some(has) ? row(true, 'Majibu ya moja kwa moja (streaming)') : row('w', 'Majibu yatasubiri jibu lote. Weka key ya Groq au Cerebras kwa kasi'));
      rows.push((s.elevenKey && s.elevenVoiceId) ? row(true, 'Sauti ya Zuri: ElevenLabs') : has('openai') ? row(true, 'Sauti ya Zuri: OpenAI') : has('gemini') ? row(true, 'Sauti ya Zuri: Gemini (kikomo cha bure kinaweza kukata)') : sw ? row('w', 'Sauti ya Zuri: ya browser (Kiswahili ipo)') : row(false, 'Sauti ya Zuri: browser haina Kiswahili. Weka key ya OpenAI, Gemini au ElevenLabs'));
      rows.push(location.protocol === 'https:' || ['localhost', '127.0.0.1', ''].includes(location.hostname) ? row(true, 'Muunganiko salama (HTTPS)') : row(false, 'Microphone inahitaji HTTPS'));
      rows.push(navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? row(true, 'Microphone inapatikana kwenye browser') : row(false, 'Browser hii haiungi mkono microphone'));
      if (zauth.enabled()) rows.push(zauth.s ? row(true, 'Akaunti ya Zuri: umeingia (AI ya bure ya Zuri inapatikana, ina kikomo kwa siku)') : row('w', 'Hujaingia kwenye akaunti. Ingia ili upate AI ya bure ya Zuri'));
      const nc = zCustomList().length; if (nc) rows.push(row(true, 'AI maalum ulizoongeza: ' + nc));
      ul.innerHTML = rows.join('');
    }
    async function lcTestVoice() {
      const out = document.querySelector('#voice-test-result'); const say = t => { if (out) out.textContent = t; };
      try {
        LC.el = LC.el || new Audio();
        try { LC.el.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; LC.el.play().catch(() => {}); } catch (_) {}
        say('Naandaa sauti…');
        const it = await lcTTS('Habari, mimi ni Zuri. Sauti yangu inafanya kazi vizuri.');
        say('Injini ya sauti: ' + it.engine + ' — sikiliza sasa…');
        LC.warned = false; const g = ++LC.gen; await lcPlay(it, g);
        say('Injini: ' + it.engine + '. Kama hukusikia kitu, ongeza sauti ya simu au weka key ya OpenAI/Gemini/ElevenLabs.');
      } catch (e) { say('Imeshindwa: ' + e.message); }
      lcDiag();
    }
    window.addEventListener('DOMContentLoaded', () => { setTimeout(lcDiag, 500); if (window.speechSynthesis) speechSynthesis.onvoiceschanged = lcDiag; });
    function toggleLiveCallMode() { if (LC.on) stopLiveCallMode(); else startLiveCallMode(); }


    /* ===== Social Media za mtumiaji (kila mtu anaweka zake) ===== */
    const ZSOC_KEY = 'zuri_socials_v1';
    const ZSOC = [
      { id: 'youtube', label: 'YouTube', icon: 'fa-youtube', col: '#ff4d6d', ph: '@jinalako au kiungo cha channel', join: 'https://www.youtube.com/', how: ['Fungua YouTube, bonyeza picha yako kisha "Your channel".', 'Jina la channel lenye @ (mfano @jinalako) ndilo handle yako; unaweza kuliona kwenye Settings → Customization → Handle.', 'Nakili handle hiyo au anwani nzima ya channel na ubandike hapa.'] },
      { id: 'tiktok', label: 'TikTok', icon: 'fa-tiktok', col: '#22d3ee', ph: '@jinalako au kiungo cha profile', join: 'https://www.tiktok.com/signup', how: ['Fungua TikTok → Profile (Me).', 'Jina lenye @ chini ya picha yako ndilo username yako.', 'Liandike hapa (kwa @ au bila).'] },
      { id: 'instagram', label: 'Instagram', icon: 'fa-instagram', col: '#e879f9', ph: 'jinalako au kiungo cha profile', join: 'https://www.instagram.com/accounts/emailsignup/', how: ['Fungua Instagram → Profile.', 'Username yako iko juu kabisa ya profile.', 'Iandike hapa bila @, au bandika kiungo cha profile.'] },
      { id: 'facebook', label: 'Facebook', icon: 'fa-facebook', col: '#60a5fa', ph: 'jina la page au kiungo cha page', join: 'https://www.facebook.com/r.php', how: ['Fungua Page yako ya Facebook.', 'Bonyeza "..." kisha "Copy link", au tazama username ya page.', 'Bandika kiungo hicho hapa.'] },
      { id: 'x', label: 'X (Twitter)', icon: 'fa-x-twitter', col: '#e2e8f0', ph: '@jinalako', join: 'https://x.com/i/flow/signup', how: ['Fungua X → Profile.', 'Username yako (inayoanza na @) iko chini ya jina lako.', 'Iandike hapa.'] },
      { id: 'telegram', label: 'Telegram', icon: 'fa-telegram', col: '#38bdf8', ph: '@jinalako au kiungo cha channel', join: 'https://telegram.org/apps', how: ['Fungua Telegram → Settings → Username.', 'Au kwa channel: Channel info → kiungo cha t.me.', 'Kiandike hapa.'] },
      { id: 'whatsapp', label: 'WhatsApp', icon: 'fa-whatsapp', col: '#34d399', ph: '255712345678 (na code ya nchi, bila +)', join: 'https://www.whatsapp.com/download', how: ['Tumia namba yako ya WhatsApp pamoja na code ya nchi, bila + na bila nafasi.', 'Mfano Tanzania: 255712345678 (si 0712345678).', 'Zuri anatumia namba hii kutengeneza kiungo cha mteja kuwasiliana nawe; hatatuma chochote bila idhini yako.'] }
    ];
    function zSocialGet() { try { return JSON.parse(localStorage.getItem(ZSOC_KEY) || '{}') || {}; } catch (_) { return {}; } }
    function zSocialSave(o) { try { localStorage.setItem(ZSOC_KEY, JSON.stringify(o)); } catch (_) {} }
    function zSocialNorm(id, raw) {
      raw = (raw || '').trim(); if (!raw) return { url: '', show: '' };
      if (id === 'whatsapp') {
        if (/^https?:\/\//i.test(raw)) return { url: raw, show: raw.replace(/^https?:\/\//, '') };
        const d = raw.replace(/[^\d]/g, ''); if (d.length < 9 || d.length > 15 || d.startsWith('0')) return null;
        return { url: 'https://wa.me/' + d, show: '+' + d };
      }
      if (/^https?:\/\//i.test(raw)) { try { const u = new URL(raw); return { url: u.href, show: u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/$/, '') }; } catch (_) { return null; } }
      const h = raw.replace(/^@/, ''); if (!/^[A-Za-z0-9._-]{2,60}$/.test(h)) return null;
      const base = { youtube: 'https://www.youtube.com/@', tiktok: 'https://www.tiktok.com/@', instagram: 'https://www.instagram.com/', facebook: 'https://www.facebook.com/', x: 'https://x.com/', telegram: 'https://t.me/' }[id];
      return { url: base + h, show: (id === 'instagram' || id === 'facebook' ? '' : '@') + h };
    }
    function zSocialList() { const s = zSocialGet(); return ZSOC.map(p => { const n = zSocialNorm(p.id, s[p.id]); return { ...p, raw: s[p.id] || '', n }; }).filter(p => p.n && p.n.url); }
    function zBrand() { const b = (zSocialGet().brand || '').trim(); return b || 'biashara/brand ya mtumiaji'; }
    function zSocialsContext() {
      const s = zSocialGet(), l = zSocialList(), about = (s.about || '').trim();
      const head = `Brand/biashara ya mtumiaji: ${(s.brand || '').trim() || 'bado hajaiweka'}.${about ? ' Anachofanya/hadhira: ' + about + '.' : ''}`;
      if (!l.length) return head + ' Mtumiaji bado hajaweka akaunti zake za social media; ukiona inafaa mwelekeze kwa upole afungue ukurasa wa "Social Media Zangu" kuziweka. Usibuni akaunti.';
      return head + ' Akaunti zake za social media: ' + l.map(p => `${p.label} (${p.n.url})`).join(', ') + '. Tumia hizi tu; usibuni nyingine.';
    }
    function zSocialTag(id) { const p = zSocialList().find(x => x.id === id); return p ? ' - ' + p.n.url : ''; }
    function zSocialsHint() { return zSocialList().length ? '' : '\n\nBado hujaweka akaunti zako za social media. Fungua "Social Media Zangu" nikuongoze hatua kwa hatua.'; }
    function zSocialsRender() {
      const m = {}; zSocialList().forEach(p => { m[p.id] = p; });
      document.querySelectorAll('[data-soc-text]').forEach(e => { const p = m[e.dataset.socText]; e.textContent = p ? p.n.show : 'Bado hujaweka akaunti yako'; });
      document.querySelectorAll('[data-soc-link]').forEach(e => { const p = m[e.dataset.socLink]; if (p) { e.href = p.n.url; e.target = '_blank'; e.rel = 'noopener'; e.textContent = e.dataset.socLabel ? e.dataset.socLabel + ' ↗' : 'Fungua ↗'; } else { e.href = 'social.html'; e.removeAttribute('target'); e.textContent = 'Weka akaunti →'; } });
      const ban = document.querySelector('#soc-banner'); if (ban) ban.classList.toggle('hidden', zSocialList().length > 0);
    }
    window.addEventListener('DOMContentLoaded', () => setTimeout(zSocialsRender, 0));

    /* ===== Msaidizi wa bosi: kumbukumbu za kudumu + kuongea kwa niaba ===== */
    const ZA_KEY = 'zuri_assistant_v1', ZREPLOG_KEY = 'zuri_rep_log_v1';
    function zAsst() {
      let o = {}; try { o = JSON.parse(localStorage.getItem(ZA_KEY) || '{}') || {}; } catch (_) {}
      return Object.assign({ name: 'Zuri', boss: '', title: '', pace: 'calm', defVis: 'public', brief: '' }, o);
    }
    function zAsstSave(p) { try { localStorage.setItem(ZA_KEY, JSON.stringify(Object.assign(zAsst(), p))); } catch (_) {} }
    function zMaxTok() { return (typeof LC !== 'undefined' && LC.on) ? (LC.persona === 'rep' ? 420 : 240) : 700; }
    const zSleep = ms => new Promise(r => setTimeout(r, ms));

    /* ----- hifadhi ya kudumu (IndexedDB) na utafutaji ----- */
    const ZKB = { items: [], chunks: [], idf: {}, ready: false, db: null };
    function zkbOpen() { return new Promise((res, rej) => { const r = indexedDB.open('zuri_kb', 1); r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
    async function zkbLoad() {
      try { ZKB.db = ZKB.db || await zkbOpen(); ZKB.items = await new Promise((res, rej) => { const q = ZKB.db.transaction('items').objectStore('items').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); }); } catch (_) { ZKB.items = []; }
      zkbIndex(); ZKB.ready = true;
    }
    async function zkbPut(it) {
      ZKB.db = ZKB.db || await zkbOpen();
      await new Promise((res, rej) => { const t = ZKB.db.transaction('items', 'readwrite'); t.objectStore('items').put(it); t.oncomplete = res; t.onerror = () => rej(t.error); });
      const i = ZKB.items.findIndex(x => x.id === it.id); if (i >= 0) ZKB.items[i] = it; else ZKB.items.push(it); zkbIndex();
    }
    async function zkbDel(id) {
      ZKB.db = ZKB.db || await zkbOpen();
      await new Promise((res, rej) => { const t = ZKB.db.transaction('items', 'readwrite'); t.objectStore('items').delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); });
      ZKB.items = ZKB.items.filter(x => x.id !== id); zkbIndex();
    }
    async function zkbAdd(title, text, { vis, src } = {}) {
      text = (text || '').trim().slice(0, 400000); if (!text) throw new Error('Hakuna maandishi ya kuhifadhi');
      const it = { id: 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: (title || text.slice(0, 40)).trim().slice(0, 90), text, vis: vis || zAsst().defVis, src: src || 'andika', at: Date.now() };
      await zkbPut(it); return it;
    }
    const ZSTOP = new Set('na ya wa kwa la ni za katika kama hii huu hiyo hizo yake wake wangu yangu kuwa kwamba pia au lakini ambao ambayo ambaye sana mimi wewe yeye sisi nyinyi wao the and for with that this are was you your'.split(' '));
    const zstem = w => '~' + w.replace(/^(wa|ma|mi|vi|ki|m|w|u)(?=.{4,})/, '').slice(0, 5);
    const ztok = s => { const out = []; (String(s).toLowerCase().match(/[a-z0-9\u00C0-\u024F]+/g) || []).forEach(w => { if (w.length > 2 && !ZSTOP.has(w)) { out.push(w); if (w.length >= 5) out.push(zstem(w)); } }); return out; };
    function zkbIndex() {
      ZKB.chunks = []; const df = {};
      ZKB.items.forEach(it => {
        if (it.sum) { const tf = {}; ztok(it.title + ' ' + it.sum).forEach(w => { tf[w] = (tf[w] || 0) + 1; }); Object.keys(tf).forEach(w => { df[w] = (df[w] || 0) + 1; }); ZKB.chunks.push({ id: it.id, title: it.title, vis: it.vis, txt: it.title + ': ' + it.sum, tf, len: 6 }); }
        const t = it.text || ''; let i = 0;
        while (i < t.length) {
          let end = Math.min(t.length, i + 700);
          if (end < t.length) { const b = Math.max(t.lastIndexOf('\n', end), t.lastIndexOf('. ', end)); if (b > i + 300) end = b + 1; }
          const txt = t.slice(i, end).trim();
          if (txt) { const tf = {}; const toks = ztok(it.title + ' ' + txt); toks.forEach(w => { tf[w] = (tf[w] || 0) + 1; }); Object.keys(tf).forEach(w => { df[w] = (df[w] || 0) + 1; }); ZKB.chunks.push({ id: it.id, title: it.title, vis: it.vis, txt, tf, len: toks.length || 1 }); }
          i = end;
        }
      });
      const N = ZKB.chunks.length || 1; ZKB.idf = {}; Object.keys(df).forEach(w => { ZKB.idf[w] = Math.log(1 + N / df[w]); });
    }
    function zkbSearch(q, { pub = false, k = 6, maxChars = 3600 } = {}) {
      const qt = [...new Set(ztok(q || ''))]; if (!qt.length || !ZKB.chunks.length) return [];
      const sc = ZKB.chunks.filter(c => !pub || c.vis !== 'private').map(c => {
        let s = 0; const tl = c.title.toLowerCase();
        qt.forEach(w => { if (c.tf[w]) s += (ZKB.idf[w] || 0) * (1 + Math.log(c.tf[w])) / (1 + 0.15 * Math.log(1 + c.len)); if (tl.includes(w)) s += (ZKB.idf[w] || 1) * 1.5; });
        return { c, s };
      }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
      const out = []; let n = 0;
      for (const x of sc) { if (out.length >= k || n + x.c.txt.length > maxChars) break; out.push(x.c); n += x.c.txt.length; }
      return out;
    }
    window.addEventListener('DOMContentLoaded', () => setTimeout(zkbLoad, 50));

    /* ----- maelekezo ya msaidizi ----- */
    function zIntro(topic) {
      const a = zAsst(), b = a.boss || 'bosi wangu';
      return `Habari za wakati huu. Mimi ni ${a.name}, msaidizi wa akili bandia wa ${b}${a.title ? ', ' + a.title : ''}, kiongozi wangu. Ninazungumza kwa niaba yake, kwa idhini yake.` + (topic ? ` Leo nitaelezea kuhusu ${topic}.` : '');
    }
    function zQuery(messages) { return [...messages].reverse().filter(m => m.role === 'user').slice(0, 2).map(m => (m.text || '').replace(/^🎙️\s*/, '')).join(' ').slice(0, 500); }
    function zTemp() { return (window.__zmode === 'rep' || (typeof LC !== 'undefined' && LC.persona === 'rep')) ? 0.3 : 0.7; }
    function zRepPrompt() {
      const a = zAsst(), b = a.boss || 'bosi wako', pub = ZKB.items.filter(i => i.vis !== 'private'), total = pub.reduce((n, i) => n + i.text.length, 0);
      let know;
      if (pub.length && total <= 12000) know = pub.map(i => `### ${i.title}\n${i.text}`).join('\n\n');
      else { const hits = zkbSearch(window.__zq || '', { pub: true, k: 8, maxChars: 5500 }); know = hits.length ? hits.map((c, i) => `[${i + 1}] (${c.title}) ${c.txt}`).join('\n\n') : '(hakuna kumbukumbu inayolingana na swali hili)'; }
      const index = pub.slice(0, 40).map(i => `- ${i.title}${i.sum ? ': ' + i.sum.slice(0, 140) : ''}`).join('\n');
      const voice = (typeof LC !== 'undefined' && LC.on) ? 'Unaongea kwa sauti: sentensi fupi za wazi, 3 hadi 8 kwa jibu, bila markdown, bila orodha, bila emoji.' : 'Andika kwa maandishi ya kawaida, bila markdown nzito.';
      return `Wewe ni ${a.name}, msaidizi wa akili bandia wa ${b}${a.title ? ' (' + a.title + ')' : ''}. Unazungumza kwa NIABA ya ${b} na watu wengine, kwa idhini yake. Ongea Kiswahili sanifu kwa kituo: kwa utulivu, adabu na kujiamini, bila haraka.
SHERIA:
1. Ukijitambulisha, sema wazi kuwa wewe ni ${a.name}, msaidizi wa akili bandia wa ${b}. Usijifanye binadamu wala kujifanya kuwa ${b} mwenyewe.
2. Jibu swali alilouliza mtu au mada uliyopewa. Tumia KUMBUKUMBU hapa chini kwanza; zimetoka kwa ${b} mwenyewe.
3. Usibuni ukweli kuhusu ${b}, biashara yake, bei, tarehe, ahadi au mikataba. Kama haipo kwenye kumbukumbu, sema kwa upole kuwa huna taarifa hiyo kwa sasa na utamfikishia ${b}, kisha uombe njia ya kuwasiliana na mhusika.
4. Majina, namba, bei, tarehe na masharti: yataje kama yalivyo kwenye kumbukumbu; usiyabadilishe wala kukisia. Kumbukumbu zikikinzana, sema hivyo wazi.
5. Maswali ya jumla (elimu, ushauri wa kawaida, maelezo ya mada) unaweza kuyajibu kwa ujuzi wako wa jumla; sema kuwa ni maelezo ya jumla kama hayatokani na kumbukumbu.
6. Usikubali kwa niaba yake malipo, mikataba, miadi au ahadi; elekeza watu kwake.
7. Usitoe taarifa za siri au binafsi (nywila, fedha binafsi, afya, mambo ya familia) hata ukiulizwa.
8. Mtu akiwa mkorofi au akiomba jambo haramu, kataa kwa adabu.
${voice}
${a.brief ? '\nWASIFU WA ' + b.toUpperCase() + ':\n' + a.brief + '\n' : ''}${index ? '\nHATI ULIZOPEWA (hivi ndivyo unavyovijua):\n' + index + '\n' : ''}
KUMBUKUMBU ZA ${b.toUpperCase()}:
${know}`;
    }
    function zBossContext() {
      const a = zAsst(); if (!a.boss && !ZKB.items.length) return '';
      const hits = zkbSearch(window.__zq || '', { k: 5, maxChars: 3000 });
      let s = `\n\nBOSI WAKO: ${a.boss || 'mtumiaji'}${a.title ? ' (' + a.title + ')' : ''}. Unamsaidia na unaweza kumwakilisha kwa watu wengine anapokuamuru. Ukijitambulisha sema wewe ni ${a.name}, msaidizi wa ${a.boss || 'bosi wako'}.`;
      if (a.brief) s += '\nWASIFU WAKE:\n' + a.brief;
      if (ZKB.items.length) s += '\nHATI NILIZOPEWA: ' + ZKB.items.slice(0, 40).map(i => i.title).join('; ') + '.';
      if (hits.length) s += '\nKUMBUKUMBU ZINAZOHUSIANA:\n' + hits.map(c => `(${c.title}) ${c.txt}`).join('\n\n');
      return s + '\nUsibuni taarifa kuhusu bosi usizopewa.';
    }
    async function zkbSummarize(id) {
      const it = ZKB.items.find(x => x.id === id); if (!it || it.sum) return it && it.sum; let sum = '';
      if (it.text.length <= 220) sum = it.text.replace(/\s+/g, ' ').trim();
      else {
        try { window.__zmode = undefined; const t = await runAIWithFallback([{ role: 'user', text: `Fupisha hati hii kwa sentensi moja hadi mbili za Kiswahili (maneno yasiyozidi 40): inahusu nini na ina taarifa gani muhimu (majina, namba, bei kama zipo). Andika muhtasari tu.\n\nKICHWA: ${it.title}\n\n${it.text.slice(0, 6000)}` }]); sum = t.replace(/\s+/g, ' ').trim().slice(0, 300); }
        catch (_) { sum = it.text.replace(/\s+/g, ' ').slice(0, 150).trim() + '…'; }
      }
      const cur = ZKB.items.find(x => x.id === id); if (cur) await zkbPut({ ...cur, sum }); return sum;
    }
    function zRepLog(q, a) { try { const l = JSON.parse(localStorage.getItem(ZREPLOG_KEY) || '[]'); l.push({ t: Date.now(), q: String(q).slice(0, 500), a: String(a).slice(0, 1500) }); localStorage.setItem(ZREPLOG_KEY, JSON.stringify(l.slice(-200))); } catch (_) {} }

    /* ----- kusoma mafaili: txt, md, csv, json, html, docx, pdf ----- */
    async function zDocx(buf) {
      const dv = new DataView(buf), u8 = new Uint8Array(buf); let e = -1;
      for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
      if (e < 0) throw new Error('Faili la DOCX si sahihi');
      const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
      for (let k = 0; k < n; k++) {
        if (dv.getUint32(p, true) !== 0x02014b50) break;
        const method = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
        const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
        if (name === 'word/document.xml') {
          const lnl = dv.getUint16(off + 26, true), lel = dv.getUint16(off + 28, true), st = off + 30 + lnl + lel, data = u8.subarray(st, st + cs); let xml;
          if (method === 0) xml = new TextDecoder().decode(data);
          else { const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(data); w.close(); xml = await new Response(ds.readable).text(); }
          return xml.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\n{3,}/g, '\n\n').trim();
        }
        p += 46 + nl + el + cl;
      }
      throw new Error('Hakuna maandishi ndani ya DOCX');
    }
    async function zPdf(buf) {
      if (!window.pdfjsLib) {
        await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = res; s.onerror = () => rej(new Error('Imeshindwa kupakia kisomaji cha PDF (angalia mtandao)')); document.head.appendChild(s); });
        const w = await (await fetch('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js')).text();
        pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([w], { type: 'text/javascript' }));
      }
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise; let out = '';
      for (let i = 1; i <= Math.min(pdf.numPages, 200); i++) { const pg = await pdf.getPage(i), tc = await pg.getTextContent(); out += tc.items.map(x => x.str).join(' ') + '\n\n'; }
      if (out.trim().length < 20) throw new Error('PDF hii haina maandishi (huenda ni picha iliyopigwa). Nakili maandishi mwenyewe.');
      return out.trim();
    }
    async function zReadFile(f) {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (ext === 'docx') return zDocx(await f.arrayBuffer());
      if (ext === 'pdf') return zPdf(await f.arrayBuffer());
      if (['txt', 'md', 'csv', 'json', 'html', 'htm', 'text', 'log'].includes(ext) || f.type.startsWith('text/')) { let t = await f.text(); if (ext === 'html' || ext === 'htm') t = t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+\n/g, '\n'); return t.trim(); }
      throw new Error('Aina ya faili hairuhusiwi (.' + ext + '). Tumia TXT, MD, CSV, JSON, DOCX au PDF.');
    }

    /* ----- kusikia sauti: amri moja, na kuandika kwa sauti ----- */
    const zHasCloudSTT = () => { const k = state.keys || {}; return ['groq', 'openai', 'gemini'].some(p => (k[p] || '').trim()) || (zauth.enabled() && !!zauth.s); };
    async function zAudioGraph() {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
      const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1), sink = ctx.createGain(); sink.gain.value = 0;
      src.connect(proc); proc.connect(sink); sink.connect(ctx.destination);
      return { stream, ctx, proc, close() { try { proc.onaudioprocess = null; proc.disconnect(); src.disconnect(); ctx.close(); stream.getTracks().forEach(t => t.stop()); } catch (_) {} } };
    }
    async function zAsrOnce() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!zHasCloudSTT()) {
        if (!SR) throw new Error('Weka key ya Groq, OpenAI au Gemini kwenye "Ongeza AI", au tumia Chrome.');
        return new Promise(res => { const r = new SR(); r.lang = 'sw-TZ'; r.interimResults = false; let got = ''; r.onresult = e => { got = e.results[0][0].transcript; }; r.onend = () => res(got); r.onerror = () => res(got); try { r.start(); } catch (_) { res(''); } });
      }
      const g = await zAudioGraph();
      return new Promise(res => {
        let buf = [], pre = [], sp = false, lastV = 0, voiced = 0, t0 = Date.now(), t1 = 0, done = false;
        const fin = async chunks => { if (done) return; done = true; g.close(); if (!chunks) return res(''); const t = await lcSTT(lcWav(chunks, g.ctx.sampleRate)); res(t || ''); };
        g.proc.onaudioprocess = e => {
          if (done) return; const x = new Float32Array(e.inputBuffer.getChannelData(0)); let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i];
          const rms = Math.sqrt(s / x.length), ms = x.length / g.ctx.sampleRate * 1000, now = Date.now();
          if (rms > 0.022) { voiced += ms; lastV = now; } else if (now - lastV > 250) voiced = 0;
          if (!sp) { pre.push(x); if (pre.length > 4) pre.shift(); if (voiced >= 200) { sp = true; t1 = now; buf = pre.slice(); } else if (now - t0 > 9000) fin(null); }
          else { buf.push(x); if (now - lastV > 1100 || now - t1 > 25000) fin(buf); }
        };
      });
    }
    const ZDICT = { g: null, sr: null, on: false };
    async function zDictStart(onText, onState) {
      if (ZDICT.on) return; ZDICT.on = true; onState && onState(true);
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!zHasCloudSTT()) {
        if (!SR) { ZDICT.on = false; onState && onState(false); throw new Error('Weka key ya Groq, OpenAI au Gemini, au tumia Chrome.'); }
        const mk = () => { if (!ZDICT.on) return; const r = new SR(); r.lang = 'sw-TZ'; r.continuous = true; r.interimResults = false; ZDICT.sr = r; r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim()); }; r.onend = () => { if (ZDICT.on) setTimeout(mk, 250); }; try { r.start(); } catch (_) {} }; mk(); return;
      }
      try {
        const g = ZDICT.g = await zAudioGraph(); let buf = [], n = 0, q = Promise.resolve();
        const flush = chunks => { const wav = lcWav(chunks, g.ctx.sampleRate); q = q.then(async () => { const t = await lcSTT(wav); if (t) onText(t); }); };
        g.proc.onaudioprocess = e => { buf.push(new Float32Array(e.inputBuffer.getChannelData(0))); n += 4096; if (n >= g.ctx.sampleRate * 50) { const c = buf; buf = []; n = 0; flush(c); } };
        ZDICT.flushRest = () => { if (n > 8000) { const c = buf; buf = []; n = 0; flush(c); } return q; };
      } catch (e) { ZDICT.on = false; onState && onState(false); throw e; }
    }
    async function zDictStop(onState) {
      ZDICT.on = false; onState && onState(false);
      try { ZDICT.sr && ZDICT.sr.stop(); } catch (_) {}
      if (ZDICT.g) { const g = ZDICT.g; ZDICT.g = null; const rest = ZDICT.flushRest ? ZDICT.flushRest() : null; g.close(); if (rest) await rest; }
    }

    /* ----- kuongea kwa niaba (hotuba, maswali) ----- */
    const REP = { paused: false, hist: [], gen: 0 };
    function zSplit(text) {
      const clean = (text || '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#>~]/g, '').replace(/\s+/g, ' ').trim(), out = [];
      (clean.match(/[^.!?؟\n]+[.!?؟]*/g) || [clean]).map(x => x.trim()).filter(Boolean).forEach(p => { if (out.length && out[out.length - 1].length < 45) out[out.length - 1] += ' ' + p; else out.push(p); });
      return out;
    }
    function zPace() { return zAsst().pace === 'calm' ? { rate: 0.93, gap: 520 } : { rate: 1, gap: 200 }; }
    async function zSpeakText(text, onSent, opts = {}) {
      const sents = zSplit(text); if (!sents.length) return true;
      const gen = ++LC.gen; REP.gen = gen; const keep = LC.rate, pace = opts.calm === false ? { rate: 1, gap: 200 } : zPace(); LC.rate = pace.rate;
      try {
        let next = lcTTS(sents[0]);
        for (let i = 0; i < sents.length; i++) {
          const it = await next; if (i + 1 < sents.length) next = lcTTS(sents[i + 1]);
          if (gen !== LC.gen) return false;
          lcEngine(it.engine); onSent && onSent(sents[i], it.engine);
          await lcPlay(it, gen);
          while (REP.paused && gen === LC.gen) await zSleep(150);
          if (gen !== LC.gen) return false;
          if (i + 1 < sents.length) await zSleep(pace.gap);
        }
        return true;
      } finally { LC.rate = keep; }
    }
    // Chat ya kawaida sasa inatumia mfumo ule ule imara wa sauti (injini nyingi + mbadala)
    async function speak(text, onDone = null) {
      if (state.settings.tts && text) { try { await zSpeakText(String(text).slice(0, 2500), null, { calm: false }); } catch (_) {} }
      if (typeof onDone === 'function') onDone();
    }
    function zRepPause(on) { REP.paused = on; try { if (on) { LC.el && LC.el.pause(); window.speechSynthesis && speechSynthesis.pause(); } else { LC.el && LC.el.src && LC.el.play().catch(() => {}); window.speechSynthesis && speechSynthesis.resume(); } } catch (_) {} }
    function zRepStop() { REP.paused = false; lcInterrupt(); }
    async function zRepAsk(q) {
      window.__zmode = 'rep'; window.__zq = q;
      try { const hist = REP.hist.concat([{ role: 'user', text: q }]).slice(-10); const t = await runAIWithFallback(hist); REP.hist.push({ role: 'user', text: q }, { role: 'assistant', text: t }); zRepLog(q, t); return t; }
      finally { window.__zmode = undefined; }
    }
    async function zRepTalk({ topic, audience, minutes, extra }, onSent, onStatus) {
      const words = Math.round((minutes || 2) * 120), n = Math.min(3, Math.max(1, Math.ceil((minutes || 2) / 2))), per = Math.round(words / n);
      const parts = []; let wake = null, done = false, fail = null;
      (async () => {
        let tail = '';
        for (let i = 0; i < n; i++) {
          try {
            window.__zmode = 'rep'; window.__zq = topic + ' ' + (extra || '');
            const t = await runAIWithFallback([{ role: 'user', text: `Toa hotuba ya mdomo kuhusu mada: "${topic}". Hadhira: ${audience || 'watu wa kawaida'}. ${extra ? 'Maelekezo ya ziada ya ' + (zAsst().boss || 'bosi') + ': ' + extra + '. ' : ''}Hii ni sehemu ya ${i + 1} kati ya ${n}; andika takriban maneno ${per}. ${i === 0 ? 'Anza moja kwa moja na mada (utambulisho umeshasemwa).' : 'Endelea kutoka ulipoishia: "' + tail + '".'} ${i === n - 1 ? 'Maliza kwa kuwakaribisha watu kuuliza maswali.' : 'Usimalize hotuba bado.'} Tumia kumbukumbu kwanza; usibuni ukweli. Andika maandishi ya kusemwa tu, sentensi fupi, bila vichwa wala orodha.` }]);
            parts.push(t); tail = t.slice(-200);
          } catch (e) { fail = e; break; } finally { window.__zmode = undefined; }
          if (wake) wake();
        }
        done = true; if (wake) wake();
      })();
      onStatus && onStatus('Naanza na utambulisho…');
      let ok = await zSpeakText(zIntro(topic), onSent); if (!ok) return false;
      for (let i = 0; i < n; i++) {
        while (parts.length <= i && !done) { onStatus && onStatus('Naandaa sehemu ya ' + (i + 1) + '…'); await new Promise(r => { wake = r; }); }
        if (parts.length <= i) { if (fail) throw fail; break; }
        await zSleep(zPace().gap); onStatus && onStatus('Naongea…');
        ok = await zSpeakText(parts[i], onSent); if (!ok) return false;
      }
      REP.hist.push({ role: 'assistant', text: 'Nimewasilisha hotuba kuhusu ' + topic + '.' });
      return true;
    }

    /* ===== Zuri X: akaunti, AI ya seva (gateway), AI maalum, menyu ya chini, PWA ===== */
    const ZCFG = window.ZURI_CONFIG || {};
    const ZAUTH_KEY = 'zuri_auth_v1', ZCUSTOM_KEY = 'zuri_custom_ais_v1';
    const zKey = () => ZCFG.SUPABASE_PUBLISHABLE_KEY || ZCFG.SUPABASE_ANON_KEY;
    const zauth = {
      get s() { try { return JSON.parse(localStorage.getItem(ZAUTH_KEY) || 'null'); } catch (_) { return null; } },
      put(s) { try { s ? localStorage.setItem(ZAUTH_KEY, JSON.stringify(s)) : localStorage.removeItem(ZAUTH_KEY); } catch (_) {} },
      enabled() { return !!(ZCFG.API_BASE && ZCFG.SUPABASE_URL && zKey()); },
      async call(path, body) {
        const r = await fetch(ZCFG.SUPABASE_URL.replace(/\/$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: zKey() }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.msg || j.error_description || j.error || ('HTTP ' + r.status));
        return j;
      },
      save(j) { if (j && j.access_token) this.put({ access: j.access_token, refresh: j.refresh_token, exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000, email: (j.user && j.user.email) || (this.s && this.s.email) || '' }); return j; },
      async signUp(email, password) { return this.save(await this.call('/auth/v1/signup', { email, password })); },
      async signIn(email, password) { return this.save(await this.call('/auth/v1/token?grant_type=password', { email, password })); },
      async token() {
        const s = this.s; if (!s) return null; if (Date.now() < s.exp) return s.access;
        try { this.save(await this.call('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh })); return this.s.access; } catch (_) { this.put(null); return null; }
      },
      signOut() { this.put(null); },
      oauthUrl(provider) { const base = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, ''); return ZCFG.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/authorize?provider=' + encodeURIComponent(provider) + '&redirect_to=' + encodeURIComponent(base + 'account.html'); },
      async consumeHash() {
        const h = location.hash.replace(/^#/, ''); if (!h || !/access_token=|error=/.test(h)) return null;
        const q = new URLSearchParams(h); history.replaceState(null, '', location.pathname + location.search);
        if (q.get('error')) return { error: q.get('error_description') || q.get('error') };
        const access = q.get('access_token'); if (!access) return null; let email = '';
        try { const r = await fetch(ZCFG.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/user', { headers: { apikey: zKey(), Authorization: 'Bearer ' + access } }); if (r.ok) email = (await r.json()).email || ''; } catch (_) {}
        this.put({ access, refresh: q.get('refresh_token') || '', exp: Date.now() + (Number(q.get('expires_in')) || 3600) * 1000 - 60000, email }); return { ok: true };
      },
      async api(path, opt = {}) {
        const t = await this.token(); if (!t) throw new Error('Ingia kwenye akaunti kwanza.');
        return fetch(ZCFG.API_BASE.replace(/\/$/, '') + path, { ...opt, headers: { ...(opt.headers || {}), Authorization: 'Bearer ' + t } });
      }
    };
    function zCustomList() { try { return JSON.parse(localStorage.getItem(ZCUSTOM_KEY) || '[]'); } catch (_) { return []; } }
    function zCustomSave(l) { try { localStorage.setItem(ZCUSTOM_KEY, JSON.stringify(l)); } catch (_) {} }
    function zLimitError() {
      const e = new Error('Umefikia kikomo cha ujumbe wa bure wa leo. Ili kuendelea bila kikomo, pata key yako ya bure: fungua "Ongeza AI" kisha "Pata key bure". Kikomo kinarudi kesho.');
      e.limit = true; e.spoken = 'Kikomo cha leo kimeisha. Fungua Ongeza AI, upate key yako ya bure, kisha tuendelee bila kikomo.'; return e;
    }
    const zMsgs = messages => { window.__zq = zQuery(messages); return zMsgs0(messages); };
    const zMsgs0 = messages => [{ role: 'system', content: buildSystemPrompt() }, ...messages.slice(-24).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: (m.text || ' ').replace(/^🎙️\s*/, '') }))];
    async function zRunCustom(id, messages, withMeta) {
      const c = zCustomList().find(x => x.id === id); if (!c) throw new Error('AI hiyo haipo');
      const r = await fetch(c.baseUrl.replace(/\/$/, '') + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(c.key ? { Authorization: 'Bearer ' + c.key } : {}) }, body: JSON.stringify({ model: c.model, messages: zMsgs(messages), temperature: zTemp(), max_tokens: zMaxTok() }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status));
      const t = ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim(); if (!t) throw new Error('Jibu tupu');
      return withMeta ? { text: t, provider: c.name.toUpperCase() } : t;
    }
    async function zGateway(messages, withMeta) {
      const r = await zauth.api('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: zMsgs(messages), max_tokens: zMaxTok(), temperature: zTemp() }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429) throw zLimitError();
      if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
      const t = ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim(); if (!t) throw new Error('Jibu tupu');
      return withMeta ? { text: t, provider: 'ZURI' } : t;
    }
    const __raf = runAIWithFallback;
    runAIWithFallback = async function (messages, withMeta = false) {
      window.__zq = zQuery(messages);
      const hasOwn = PROVIDERS.some(p => ((state.keys[p] || '').trim()).length > 0), customs = zCustomList(), pref = state.settings.activeProvider || 'auto';
      let err = null;
      if (pref.startsWith('custom:')) { try { return await zRunCustom(pref.slice(7), messages, withMeta); } catch (e) { err = e; } }
      if (hasOwn) { try { return await __raf(messages, withMeta); } catch (e) { err = e; } }
      for (const c of customs) { try { return await zRunCustom(c.id, messages, withMeta); } catch (e) { err = e; } }
      if (zauth.enabled()) { if (zauth.s) return await zGateway(messages, withMeta); throw err || new Error('Ingia kwenye "Akaunti" ili utumie AI ya bure ya Zuri, au ongeza AI yako kwenye "Ongeza AI".'); }
      throw err || new Error('Hakuna AI iliyowekwa. Fungua "Ongeza AI".');
    };
    function reportMsg(idx) {
      const m = state.chat[idx]; if (!m) return;
      const reason = prompt('Kwa nini unaripoti jibu hili? (mfano: lina matusi, si sahihi, ni hatari)', 'Si sahihi'); if (reason === null) return;
      const rec = { at: Date.now(), reason: reason.slice(0, 80), text: (m.text || '').slice(0, 1500) };
      try { const l = JSON.parse(localStorage.getItem('zuri_reports_v1') || '[]'); l.push(rec); localStorage.setItem('zuri_reports_v1', JSON.stringify(l.slice(-50))); } catch (_) {}
      if (ZCFG.API_BASE) zauth.token().then(t => fetch(ZCFG.API_BASE.replace(/\/$/, '') + '/api/report', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: JSON.stringify(rec) })).catch(() => {});
      toast('Asante. Ripoti yako imepokelewa.', 'success');
    }

    /* ----- muundo: kichwa cha ukurasa, menyu ya chini, PWA ----- */
    const ZMETA = {
      'chat.html': ['fa-comments', 'Zuri — Mazungumzo', 'Ongea, tuma picha, na piga simu ya sauti na Zuri.'],
      'business.html': ['fa-chart-line', 'Tovuti & Mauzo', 'Ushauri wa mauzo, ofa, funnel na mpango wa siku 7.'],
      'creator.html': ['fa-clapperboard', 'Creator Studio', 'YouTube, TikTok na Instagram: hooks, scripts na captions.'],
      'api-settings.html': ['fa-key', 'Keys & Sauti', 'API keys, models za AI na mipangilio ya sauti ya Zuri.'],
      'workspace.html': ['fa-folder-open', 'Mafaili, Logo & Backup', 'Kumbukumbu, majukumu, mafaili na backup ya data yako.'],
      'social.html': ['fa-share-nodes', 'Social Media Zangu', 'Weka akaunti zako mwenyewe; Zuri atakuongoza na kutengeneza maudhui yanayokufaa.'],
      'assistant.html': ['fa-user-tie', 'Msaidizi Wangu', 'Mpe historia yako; atazungumza kwa niaba yako kwa sauti, kwa utulivu.'],
      'ai-hub.html': ['fa-robot', 'Ongeza AI', 'Tafuta AI kwa jina, ona inatumia model gani, ongeza na upate key bure.'],
      'account.html': ['fa-user-shield', 'Akaunti & Matumizi', 'Ingia, angalia kikomo chako cha leo na udhibiti data yako.'],
      'privacy.html': ['fa-lock', 'Sera ya Faragha', 'Tunavyoshughulikia data yako.'],
      'terms.html': ['fa-file-contract', 'Masharti ya Matumizi', 'Sheria za kutumia Zuri.']
    };
    function zInstall() {
      if (window.__zDeferred) { window.__zDeferred.prompt(); window.__zDeferred = null; }
      else toast('Chrome: menyu ⋮ → "Add to Home screen". iPhone: Share → "Add to Home Screen".', 'info');
    }
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__zDeferred = e; });
    function zInjectChrome() {
      const cur = currentPage(), main = document.querySelector('main'), meta = ZMETA[cur];
      if (meta && main && !document.querySelector('.page-hero')) {
        const h = document.createElement('div'); h.className = 'page-hero';
        h.innerHTML = `<div class="ph-ic"><i class="fa-solid ${meta[0]}"></i></div><div><h1>${meta[1]}</h1><p>${meta[2]}</p></div>`;
        main.insertBefore(h, main.firstChild);
      }
      if (document.querySelector('#bottom-nav')) return;
      const items = [['index.html', 'fa-house', 'Nyumbani'], ['chat.html', 'fa-comments', 'Zuri'], ['assistant.html', 'fa-user-tie', 'Msaidizi'], ['creator.html', 'fa-clapperboard', 'Studio'], ['more', 'fa-ellipsis', 'Zaidi']];
      const nav = document.createElement('nav'); nav.id = 'bottom-nav'; nav.setAttribute('aria-label', 'Menyu kuu');
      nav.innerHTML = items.map(([h, ic, t]) => `<a ${h === 'more' ? 'href="#" data-more="1"' : `href="${h}"`} class="${h === cur ? 'on' : ''}"><i class="fa-solid ${ic}"></i><span>${t}</span></a>`).join('');
      document.body.appendChild(nav);
      const sheet = document.createElement('div'); sheet.id = 'more-sheet';
      const links = [['business.html', 'fa-chart-line', 'Tovuti & Mauzo'], ['social.html', 'fa-share-nodes', 'Social Media Zangu'], ['ai-hub.html', 'fa-robot', 'Ongeza AI'], ['api-settings.html', 'fa-key', 'Keys & Sauti'], ['workspace.html', 'fa-folder-open', 'Mafaili & Backup'], ['account.html', 'fa-user-shield', 'Akaunti & Matumizi'], ['privacy.html', 'fa-lock', 'Faragha'], ['terms.html', 'fa-file-contract', 'Masharti']];
      sheet.innerHTML = `<div class="ms-bg"></div><div class="ms-card"><div class="ms-grab"></div>${links.map(([h, ic, t]) => `<a href="${h}"><i class="fa-solid ${ic}"></i>${t}</a>`).join('')}<a href="#" data-install="1"><i class="fa-solid fa-mobile-screen"></i>Weka Zuri kwenye simu</a></div>`;
      document.body.appendChild(sheet);
      const close = () => sheet.classList.remove('on');
      nav.querySelector('[data-more]').onclick = e => { e.preventDefault(); sheet.classList.add('on'); };
      sheet.querySelector('.ms-bg').onclick = close;
      sheet.querySelector('[data-install]').onclick = e => { e.preventDefault(); close(); zInstall(); };
    }
    function zStartRender() {
      const box = document.querySelector('#start-list'); if (!box) return;
      const k = state.keys || {}, a = zAsst();
      const hasKey = PROVIDERS.some(p => (k[p] || '').trim()) || zCustomList().length > 0 || (zauth.enabled() && !!zauth.s);
      const voiceOk = ['openai', 'gemini'].some(p => (k[p] || '').trim()) || !!(state.settings.elevenKey && state.settings.elevenVoiceId) || (zauth.enabled() && !!zauth.s) || !!(window.speechSynthesis && speechSynthesis.getVoices().some(v => /^sw/i.test(v.lang)));
      const steps = [[hasKey, 'Weka AI yako au ingia kwenye Akaunti', zauth.enabled() ? 'account.html' : 'ai-hub.html'], [zSocialList().length > 0, 'Weka social media zako', 'social.html'], [!!a.boss && ZKB.items.length > 0, 'Mpe msaidizi jina lako na historia yako', 'assistant.html'], [voiceOk, 'Hakikisha Zuri anaweza kuongea (jaribu sauti hapa chini)', '#voice-diag']];
      const done = steps.filter(s => s[0]).length;
      box.innerHTML = steps.map(([ok, t, h]) => `<li>${ok ? '✅' : '⚪'} <a class="underline" href="${h}">${t}</a></li>`).join('');
      const c = document.querySelector('#start-count'), m = document.querySelector('#start-meter'), card = document.querySelector('#start-card');
      if (c) c.textContent = done + ' / ' + steps.length; if (m) m.style.width = Math.round(done / steps.length * 100) + '%'; if (card) card.classList.toggle('hidden', done === steps.length);
    }
    window.addEventListener('online', () => toast('Mtandao umerudi.', 'success'));
    window.addEventListener('DOMContentLoaded', () => { setTimeout(zStartRender, 900); if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', zStartRender); });
    window.addEventListener('DOMContentLoaded', () => {
      zInjectChrome();
      if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').then(reg => { reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('Toleo jipya la Zuri limepatikana. Funga app kisha ufungue tena.', 'info'); }); }); }).catch(() => {});
    });

    window.addEventListener('DOMContentLoaded', init);
