(function () {
  function strip(element) {
    if (!element || element.nodeType !== 1) return;
    if (element.hasAttribute("title")) element.removeAttribute("title");
    if (element.querySelectorAll) {
      element.querySelectorAll("[title]").forEach(function (node) {
        node.removeAttribute("title");
      });
      element.querySelectorAll("svg > title").forEach(function (node) {
        node.remove();
      });
    }
  }

  function start() {
    strip(document.documentElement);
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var record = records[i];
        if (record.type === "attributes") {
          if (record.target.hasAttribute("title")) record.target.removeAttribute("title");
          continue;
        }
        for (var j = 0; j < record.addedNodes.length; j++) strip(record.addedNodes[j]);
      }
    }).observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["title"]
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
