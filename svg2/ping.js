/*
 * Latency chip for the start page.
 * This used to re-download the whole home page every 900 ms with
 * cache:"no-store", which kept the service worker, the network and the parser
 * busy the entire time a tab sat on the start page - and every one of those
 * requests queued in front of real proxied traffic. A one-byte HEAD against a
 * static file measures the same thing for practically nothing.
 */
(function () {
  var el = document.getElementById("ping");
  var busy = false;
  function probe() {
    if (busy || document.hidden) return;
    busy = true;
    var start = Date.now();
    fetch("/ping.txt", { cache: "no-store", method: "HEAD" })
      .then(function () {
        if (el) el.textContent = String(Date.now() - start);
      })
      .catch(function () {
        if (el) el.textContent = "?";
      })
      .then(function () { busy = false; });
  }
  probe();
  setInterval(probe, 5000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) probe();
  });
})();
