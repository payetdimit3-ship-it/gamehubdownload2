if (typeof tailwind === 'undefined') { window.tailwind = {}; }
tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: { sans: ['Inter', 'sans-serif'] },
          colors: {
            obsidian: {
              950: '#060712',
              900: '#0b0e23',
              850: '#121636',
              800: '#191f4a'
            }
          }
        }
      }
    };
