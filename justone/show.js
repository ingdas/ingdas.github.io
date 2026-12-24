// Toont een woord schermvullend. Op een rechtop gehouden telefoon wordt het
// woord een kwartslag gedraaid als het daardoor groter kan.
// Gedeeld door /justone en /justoneword.
var Show = (function () {
  var show = document.getElementById('show');
  var stage = document.getElementById('stage');
  var area = document.getElementById('area');
  var word = document.getElementById('word');
  var actions = document.getElementById('actions');
  var wakeLock = null;
  var onClose = null;

  function fit() {
    if (show.hidden) return;
    var W = show.clientWidth, H = show.clientHeight;
    var bar = actions && !actions.hidden ? actions.offsetHeight : 0;
    word.style.fontSize = '100px';
    var w = word.offsetWidth || 1, h = word.offsetHeight || 1;
    function scale(width, height) {
      return Math.min(width * 0.92 / w, (height - bar) * 0.92 / h);
    }
    var turn = H > W && scale(H, W) > scale(W, H);
    stage.style.width = (turn ? H : W) + 'px';
    stage.style.height = (turn ? W : H) + 'px';
    stage.style.transform = 'translate(-50%, -50%)' + (turn ? ' rotate(90deg)' : '');
    word.style.fontSize = 100 * (turn ? scale(H, W) : scale(W, H)) + 'px';
  }

  function keepAwake() {
    if (!navigator.wakeLock || wakeLock) return;
    navigator.wakeLock.request('screen').then(function (lock) {
      if (show.hidden) { lock.release(); return; }
      wakeLock = lock;
      lock.addEventListener('release', function () { if (wakeLock === lock) wakeLock = null; });
    }).catch(function () {});
  }

  function open(text, closed) {
    onClose = closed || null;
    word.textContent = text;
    show.hidden = false;
    fit();
    keepAwake();
    // iPhones kennen dit niet; daar vult #show gewoon het browservenster.
    if (show.requestFullscreen && !document.fullscreenElement) {
      show.requestFullscreen().then(function () {
        if (show.hidden && document.fullscreenElement) document.exitFullscreen();
      }).catch(function () {});
    }
  }

  function set(text) { word.textContent = text; fit(); }

  function close() {
    if (show.hidden) return;
    show.hidden = true;
    word.textContent = '';
    if (wakeLock) { wakeLock.release(); wakeLock = null; }
    var closed = onClose;
    if (closed) closed();
    // Browsers halen de focus weg bij het verlaten van volledig scherm;
    // daarom daarna nog eens.
    if (document.fullscreenElement) {
      document.exitFullscreen().then(function () {
        if (closed && show.hidden) closed();
      }).catch(function () {});
    }
  }

  new ResizeObserver(fit).observe(show);
  // Terugknop of Escape verlaat volledig scherm: sluit dan ook het woord.
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement) close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !show.hidden) keepAwake();
  });

  return { open: open, set: set, fit: fit, close: close, el: show };
}());
