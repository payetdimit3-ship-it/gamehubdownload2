'use strict';
/* Zuri — mipangilio ya mmiliki (config.js).
   Hariri mara moja, kisha pakia faili hili pamoja na kurasa za tovuti yako.
   Acha API_BASE tupu ('') kama hujaweka seva bado.
   ONYO: Kamwe usiweke SUPABASE_SECRET_KEY (sb_secret_...) kwenye faili hili! */

(function () {
  const cleanUrl = (url) => String(url || '').trim().replace(/\/+$/, '');

  const rawConfig = {
    APP_NAME: 'Zuri',
    OWNER: 'LIFEISGAMETZ',
    SUPPORT_EMAIL: '', // Weka barua pepe yako ya msaada, mfano: msaada@lifeisgamestore.online
    API_BASE: 'https://gamehubdownload2.onrender.com', // Anwani ya seva yako ya Render (bila / mwishoni)
    SUPABASE_URL: 'https://vpngcncznjrbqqnmdpfr.supabase.co/auth/v1/callback', // Badilisha herufi za mwisho zifanane na Project URL yako kamili
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_t-ThkfQum0URPOUOpMpspA_dqAmfEb3'
  };

  // Ulinzi: zuia secret key kutumika kimakosa kwenye kivinjari
  if (rawConfig.SUPABASE_PUBLISHABLE_KEY.startsWith('sb_secret_')) {
    console.error('[ZURI_CONFIG] KOSA LA USALAMA: Umeweka secret key badala ya publishable key!');
    rawConfig.SUPABASE_PUBLISHABLE_KEY = '';
  }

  window.ZURI_CONFIG = Object.freeze({
    ...rawConfig,
    API_BASE: cleanUrl(rawConfig.API_BASE),
    SUPABASE_URL: cleanUrl(rawConfig.SUPABASE_URL),
    SUPABASE_PUBLISHABLE_KEY: String(rawConfig.SUPABASE_PUBLISHABLE_KEY || '').trim()
  });
})();
