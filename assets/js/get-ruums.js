/* "Get Ruums" links: each phone goes to its own store, everything else to the site.
   An empty store link falls back to `web`. Keep the href in the pages equal to `web`. */
(function () {
  var LINKS = { ios: '', android: '', web: 'https://ruums.app' };
  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var url = (ios && LINKS.ios) || (/Android/.test(ua) && LINKS.android) || LINKS.web;
  document.querySelectorAll('[data-get]').forEach(function (a) { a.href = url; });
})();
