# Zuri Gateway
Seva ndogo ya Node 18+ (hakuna vifurushi vya nje) inayoficha API keys zako, inathibitisha watumiaji kupitia Supabase, na kuweka kikomo cha kila siku.

**Soma kwanza: `SETUP-SUPABASE-RENDER.md`** (hatua 1 hadi mwisho, kuna "Njia ya haraka" juu).

Mafaili: `server.js`, `package.json`, `render.yaml` (Blueprint ya Render), `schema.sql` (Supabase), `RENDER-ENV-PASTE.txt` (vigezo vya kubandika), `.env.example`.
Ukaguzi: `GET /health?deep=1` inaonyesha kama Supabase na schema vimeunganishwa.

Njia: `POST /api/chat`, `POST /api/stt`, `GET /api/usage`, `POST /api/report`, `DELETE /api/account`, `GET /health`.
Majaribio ya ndani bila Supabase: `DEV_MODE=1 node server.js` (tokeni `dev-jina`). Usiweke `DEV_MODE` kwenye Render.
