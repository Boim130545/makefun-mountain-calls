// rng.js: Seeded PRNG (Mulberry32) and seed parsing utilities
window.RNG = (function() {
  let s = 12345;

  function setSeed(seed) {
    s = Number(seed) || 7;
    // ensure non-zero and valid 32-bit
    s = s >>> 0;
  }

  function getSeed() {
    return s;
  }

  // Mulberry32
  function random() {
    let t = s += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return Math.floor(random() * (max - min + 1)) + min;
  }

  function choice(arr) {
    if (!arr || arr.length === 0) return null;
    return arr[range(0, arr.length - 1)];
  }

  function shuffle(arr) {
    let a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      let j = range(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Parse query parameters
  function parseQueryParams() {
    const params = {};
    const search = window.location.search.substring(1);
    if (!search) return params;
    const parts = search.split('&');
    for (let p of parts) {
      const kv = p.split('=');
      if (kv.length === 2) {
        params[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1]);
      }
    }
    return params;
  }

  return {
    setSeed,
    getSeed,
    random,
    range,
    choice,
    shuffle,
    parseQueryParams
  };
})();
