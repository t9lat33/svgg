function nicheAutoOpen(){
    // When this page is itself being served through Scramjet (the /~/sj/ prefix)
    // or sits inside another Niche browser tab, switching to the embedded shell
    // would boot a second, nested Scramjet that cannot start. That leaves the
    // page on the black #000 background with a dead frame, so stay put instead.
    try {
      if (window.$scramjet || window.$scramjetController ||
          location.pathname.indexOf("/~/sj/") > -1 || window.top !== window) return;
    } catch (e) { return; }
    let tries = 0;
    const attempt = function(){
      if (typeof window.openNiche === "function") {
        try { window.openNiche(); return; } catch (err) {}
      }
      if (tries++ < 80) { setTimeout(attempt, 50); return; }
      location.href = "n1browser27d.html";
    };
    attempt();
  }

  setTimeout(nicheAutoOpen, 2500);

  function calcCost(){
    const planEl = document.getElementById("plan-type");
    const usageEl = document.getElementById("usage");
    const rxEl = document.getElementById("rx");
    const resultEl = document.getElementById("calc-result");
    if (!planEl.value || !usageEl.value || !rxEl.value){
      resultEl.style.display = "block";
      resultEl.innerHTML = "Please select all three options to calculate an estimate.";
      return;
    }
    const premium = Number(planEl.selectedOptions[0].dataset.premium);
    const maxOop = Number(planEl.selectedOptions[0].dataset.oop);
    const factor = Number(usageEl.selectedOptions[0].dataset.factor);
    const rxMonthly = Number(rxEl.selectedOptions[0].dataset.cost);
    const estOop = Math.round(maxOop * factor);
    const estRx = rxMonthly * 12;
    const total = premium + estOop + estRx;
    resultEl.style.display = "block";
    resultEl.innerHTML = "<strong>$" + total.toLocaleString() + " / year (estimated)</strong>" +
      "Premiums: $" + premium.toLocaleString() + " · Estimated out-of-pocket: $" + estOop.toLocaleString() +
      " · Prescriptions: $" + estRx.toLocaleString();
  }
