// Deck quote widget embed. Usage:
// <div id="deck-quote"></div>
// <script src="https://deck-quote-demo.vercel.app/embed.js" data-config="..." async></script>
// Add data-page="photo" for the photo mockup instead of the 3D designer.
(function () {
  var s = document.currentScript;
  if (!s) return;
  var origin = new URL(s.src).origin;
  var cfg = s.getAttribute('data-config') || '';
  var target = document.getElementById(s.getAttribute('data-target') || 'deck-quote');
  if (!target) { target = document.createElement('div'); s.parentNode.insertBefore(target, s); }
  var f = document.createElement('iframe');
  var photo = s.getAttribute('data-page') === 'photo';
  f.src = origin + (photo ? '/photo' : '/') + '?embed=1' + (cfg ? '&b=' + encodeURIComponent(cfg) : '');
  f.title = photo ? 'Deck photo mockup and instant quote' : 'Deck designer and instant quote';
  f.loading = 'lazy';
  f.style.cssText = 'width:100%;border:0;display:block;min-height:900px;background:transparent';
  target.appendChild(f);
  window.addEventListener('message', function (e) {
    if (e.origin === origin && e.data && e.data.type === 'deckquote:height' && e.source === f.contentWindow) {
      f.style.height = Math.max(600, Math.ceil(e.data.height)) + 'px';
    }
  });
})();
