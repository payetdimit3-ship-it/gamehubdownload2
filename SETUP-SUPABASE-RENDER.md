# Mwongozo kamili: Supabase + Render + Tovuti (hatua 1 hadi ya mwisho)

Majina ya menyu kwenye Supabase na Render yanaweza kubadilika kidogo; mantiki inabaki ile ile.


## NJIA YA HARAKA (inapendekezwa)

Mradi huu tayari una Supabase URL na publishable key yako ndani ya `render.yaml` na `RENDER-ENV-PASTE.txt`.

1. **Supabase → SQL Editor:** bandika `schema.sql` → Run (mara moja).
2. **Supabase → Authentication → URL Configuration:** weka **Site URL** = anwani ya tovuti yako.
3. **Supabase → Project Settings → API Keys:** nakili **Secret key** (`sb_secret_...`).
4. **GitHub:** weka mafaili ya folda ya seva kwenye repo yako (`server.js`, `package.json`, `render.yaml`, `schema.sql`, `.env.example`, `.gitignore`). **Usipakie `RENDER-ENV-PASTE.txt` ikiwa na keys.**
5. **Render → New + → Blueprint →** chagua repo. Render itasoma `render.yaml` na kukuuliza thamani za siri. Au tumia **New + → Web Service** kisha **Environment → Add from .env** na ubandike yaliyomo ya `RENDER-ENV-PASTE.txt` (ukiwa umeshajaza keys zako).
6. Subiri hadi **Live**, kisha fungua `https://JINA.onrender.com/health?deep=1`. Unapaswa kuona `"supabase":"ok"` na `"schema":"ok"`. Hitilafu ikitokea, ujumbe unasema tatizo ni lipi (URL, secret key, au schema.sql haijaendeshwa).
7. Nakili anwani ya Render, weka kwenye `API_BASE` ya `config.js`, upload tovuti, kisha fungua **Akaunti → Ukaguzi wa seva → Kagua sasa**. Kila mstari ukiwa ✅, umemaliza.

Sehemu A hadi E hapa chini ni maelezo ya kina ya hatua hizo hizo.

## SEHEMU A — SUPABASE (akaunti za watumiaji na kikomo cha kila siku)

1. Fungua **supabase.com** → **Start your project** → ingia kwa GitHub au barua pepe.
2. **New project**: chagua Organization, **Name** `zuri`, **Database Password** (iandike mahali salama), **Region** iliyo karibu nawe (mfano South Africa au Europe). Bonyeza **Create new project** na usubiri dakika 1–2.
3. Menyu ya kushoto → **SQL Editor** → **New query**. Fungua faili `schema.sql`, nakili yote, bandika, bonyeza **Run**. Unapaswa kuona "Success".
4. Menyu ya kushoto → **Authentication** → **Sign In / Providers** → hakikisha **Email** imewashwa.
   - **Confirm email**: iache imewashwa kuzuia barua pepe bandia (mtumiaji atathibitisha kwa barua pepe). Kuizima kunarahisisha majaribio, lakini kunafungua mlango wa akaunti bandia.
   - Barua pepe za Supabase zilizojengewa ndani zina kikomo kidogo cha idadi kwa saa. Ukianza kupata watumiaji wengi, weka SMTP yako (Authentication → SMTP Settings).
5. **Authentication** → **URL Configuration** → **Site URL**: weka anwani ya tovuti yako (mfano `https://gamehubdownload2.vercel.app`).
6. **Project Settings** → **API Keys** (au **Data API**) nakili vitu vitatu:
   - **Project URL** (mfano `https://abcd.supabase.co`)
   - **Publishable key** (inaanza na `sb_publishable_`). Hii ni ya umma, inaingia kwenye `config.js`.
   - **Secret key** (inaanza na `sb_secret_`; ikiwa hakuna, bonyeza **Create new secret key**). Hii ni SIRI KUU. Inaenda Render pekee, **kamwe kwenye tovuti wala GitHub ya tovuti**.
   - Kama mradi wako unaonyesha tu `anon` na `service_role` (kichupo cha "Legacy API keys"), pia zinakubaliwa: `anon` = publishable, `service_role` = secret.

## SEHEMU B — GITHUB (seva)

7. Tengeneza repository mpya, mfano `zuri-server`. Upload mafaili haya kwenye **root** ya repo: `server.js`, `package.json`, `.env.example`, `.gitignore`, `schema.sql`. **Usiweke faili la `.env` wala keys halisi.**

## SEHEMU C — RENDER (seva ya AI zako)

8. Fungua **render.com** → ingia kwa GitHub → **New +** → **Web Service** → chagua repo `zuri-server` → **Connect**.
9. Jaza:
   - **Name**: `zuri-gateway`
   - **Region**: iliyo karibu na Supabase uliyochagua
   - **Branch**: `main`, **Root Directory**: acha tupu
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: Free (kuanzia)
10. Chini, **Environment Variables** → **Add** moja moja:

| Jina | Thamani |
|---|---|
| `GROQ_API_KEY` | key yako ya Groq (inapendekezwa: pia inasikia sauti) |
| `OPENAI_API_KEY` au `GEMINI_API_KEY` | ili watumiaji wasio na key wasikie sauti ya Zuri (mpya) |
| `CEREBRAS_API_KEY`, `MISTRAL_API_KEY`, `OPENROUTER_API_KEY`, `DEEPSEEK_API_KEY` ... | (hiari) AI za ziada, zinatumika kama mbadala |
| `ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID` | (hiari) sauti bora ya Zuri; ikiwekwa ndiyo ya kwanza |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | sb_publishable_... |
| `SUPABASE_SECRET_KEY` | sb_secret_... |
| `FREE_DAILY_LIMIT` | `20` (ujumbe wa AI kwa mtumiaji kwa siku) |
| `FREE_STT_DAILY_LIMIT` | `60` (kusikia sauti kwa siku) |
| `FREE_TTS_DAILY_LIMIT` | `250` (sentensi za sauti ya Zuri kwa siku; zinahitaji `OPENAI_API_KEY` au `GEMINI_API_KEY`) |
| `ALLOWED_ORIGINS` | `https://gamehubdownload2.vercel.app` (anwani ya tovuti yako, bila `/` mwishoni; ukiwa na zaidi ya moja, tenganisha kwa koma) |

    Usiweke `PORT` wala `DEV_MODE`.
11. Bonyeza **Create Web Service**. Subiri hadi hali iwe **Live**. Nakili anwani yako (mfano `https://zuri-gateway.onrender.com`).
12. Jaribu: fungua `https://zuri-gateway.onrender.com/health`. Unapaswa kuona `"ok":true`, orodha ya AI zako, na `"db":true`. Kama `db` ni `false`, vigezo vya Supabase havijaingia vizuri.
13. Mpango wa Free hulala usipotumika; ombi la kwanza baada ya kulala linaweza kuchukua sekunde 30–60. Mpango wa kulipia unaondoa hilo.

## SEHEMU D — TOVUTI

14. Fungua `config.js` na ujaze:
    ```js
    SUPPORT_EMAIL: 'barua-pepe-yako@mfano.com',
    API_BASE: 'https://zuri-gateway.onrender.com',
    SUPABASE_URL: 'https://abcd.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_...'
    ```
    **Usiweke secret key hapa.**
15. Upload `config.js` kwenye tovuti yako (Vercel/GitHub) na usubiri deploy ikamilike. Ukiwa na tovuti iliyofunguliwa tayari, funga na ufungue tena (service worker huhifadhi toleo la zamani kwa muda mfupi).

## SEHEMU E — JARIBU MWISHO HADI MWISHO

16. Fungua tovuti → **Akaunti** → **Jisajili** kwa barua pepe yako → thibitisha barua pepe (ukiwa umeacha Confirm email) → **Ingia**.
17. Nenda **Mazungumzo** bila kuweka key yoyote, tuma ujumbe. Zuri anapaswa kujibu kupitia seva yako.
18. Rudi **Akaunti**: matumizi yanaonyesha mfano `1 / 20`.
19. Weka `FREE_DAILY_LIMIT` ya muda mfupi (mfano `2`) kwenye Render, tuma ujumbe 3. Wa tatu unapaswa kukataliwa na Zuri akueleze kuhusu key ya bure. Rudisha kikomo kuwa unachotaka.
20. Angalia **Supabase → Table Editor → zuri_usage** kuona rekodi za matumizi.
21. Jaribu **Akaunti → Futa akaunti yangu** kwa akaunti ya majaribio; hakikisha inatoweka kwenye **Authentication → Users**.
22. Jaribu ripoti: bonyeza alama ya bendera chini ya jibu la Zuri. Ripoti zinaonekana kwenye Render → **Logs** (`[REPORT]`) na jedwali `zuri_reports`.

## Matatizo ya kawaida
- **Hitilafu ya CORS kwenye console:** `ALLOWED_ORIGINS` haifanani kabisa na anwani ya tovuti (angalia `https://`, na kutokuwa na `/` mwishoni).
- **"Ingia kwenye akaunti kwanza":** mtumiaji hajaingia, au secret/publishable key si sahihi.
- **`usage-store 401/404` kwenye logs za Render:** `schema.sql` haijaendeshwa, au `SUPABASE_SECRET_KEY` si sahihi.
- **"AI zote zimeshindwa":** key za AI kwenye Render si sahihi, au zimeishiwa kikomo.
- **Key ilivuja:** ibadilishe mara moja kwenye Supabase/Render/mtoa huduma wa AI.

## Gharama na usalama
- Gharama zako za AI = ujumbe wa kila mtumiaji × idadi ya watumiaji. Anza na kikomo kidogo na uongeze polepole.
- Kikomo kinahesabiwa kwa akaunti. Acha **Confirm email** iwashwe ili kupunguza akaunti bandia.

## HIARI: Ingia na Google

Callback URL ya mradi wako ni: `https://vpngcncznjrbqqnmdpfr.supabase.co/auth/v1/callback`

1. **Google Cloud Console** → mradi (au tengeneza mpya) → **APIs & Services → OAuth consent screen**: jaza jina la app na barua pepe. Kama hali ni "Testing", ni watumiaji uliowaongeza tu wanaweza kuingia; ili kila mtu aingie, hamisha kuwa **In production**.
2. **Credentials → Create credentials → OAuth client ID → Web application**. Kwenye **Authorized redirect URIs** bandika callback URL ya hapo juu.
3. Nakili **Client ID** na **Client secret**.
4. **Supabase → Authentication → Sign In / Providers → Google**: washa, bandika Client ID na Secret, **Save**.
5. **Supabase → Authentication → URL Configuration → Redirect URLs**: ongeza `https://gamehubdownload2.vercel.app/account.html` (na Site URL ya tovuti yako).
6. Kwenye `config.js` ya tovuti weka `GOOGLE_LOGIN: true`, upload.
7. Fungua Akaunti: kitufe cha **Ingia na Google** kitaonekana. Jaribu kwa akaunti yako ya Google.

Kumbuka: nimejaribu upande wa app kwa kuiga majibu ya Supabase, si kwa Google halisi. Jaribu mwenyewe kabla ya kuchapisha.
