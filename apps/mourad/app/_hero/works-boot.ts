/*
  Runs before first paint, right after the card list (the CairoClock pattern). When the works can
  play here (script, WebGL2, motion allowed, not stopped by the visitor), it marks the list
  data-works="build": the stills step aside so the light can fall into the bare bands
  (09-the-works.md, section 6). Otherwise the stills stay: they are the frame.
  If the works have not mounted 10 s later (a failed chunk, a slow network), the stills come back.
*/
export const WORKS_BOOT = `(function(){try{var l=document.getElementById("arms");if(!l||!window.WebGL2RenderingContext||matchMedia("(prefers-reduced-motion: reduce)").matches||localStorage.getItem("mourad:motion")==="stopped")return;l.setAttribute("data-works","build");setTimeout(function(){if(!l.hasAttribute("data-works-mounted"))l.removeAttribute("data-works")},10000)}catch(e){}})()`;
