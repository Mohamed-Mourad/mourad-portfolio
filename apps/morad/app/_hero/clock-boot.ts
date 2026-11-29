/** Written into the page before first paint, so the first frame already shows the real time in Cairo. */
export const clockBoot = (id: string) =>
  `(function(){try{var t=document.getElementById("${id}");t.textContent=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date())}catch(e){}})()`;
export const CLOCK_BOOT = clockBoot("cairo-time");
