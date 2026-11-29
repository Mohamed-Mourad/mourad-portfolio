/*
  Runs in <head> before first paint, on every page.
  - data-page-motion on <html>: the page's motion state, from the visitor's stored choice
    (localStorage mourad:motion) or reduced motion, as the Stop motion control decides it
    (MotionControl.tsx). Reveals.tsx keeps it live. CSS turns reveals and one-shot light off
    unless it is "playing".
  - data-reveal on <html>: script runs, so sections may start in their pre-reveal state. If the
    reveal observer has not started 4 s later, it is removed and everything shows in place.
*/
export const SITE_BOOT = `(function(){var d=document.documentElement,s="playing";try{var v=localStorage.getItem("mourad:motion");if(v==="stopped"||(v!=="playing"&&matchMedia("(prefers-reduced-motion: reduce)").matches))s="stopped"}catch(e){}d.setAttribute("data-page-motion",s);d.setAttribute("data-reveal","");setTimeout(function(){if(!d.hasAttribute("data-reveal-live"))d.removeAttribute("data-reveal")},4000)})()`;
