/* Onward splash: show for a moment when the app opens, then fade away. Tap to skip. */
(function(){
  var s=document.getElementById('splash'); if(!s) return;
  var done=false;
  function hide(){ if(done) return; done=true; s.classList.add('out'); setTimeout(function(){ s.remove(); },500); }
  var t0=performance.now(), MIN=1400;
  function ready(){ setTimeout(hide, Math.max(0, MIN-(performance.now()-t0))); }
  s.addEventListener('click',hide);
  if(document.fonts&&document.fonts.ready){ document.fonts.ready.then(ready); } else { ready(); }
  setTimeout(hide, 3500); // never block the app for long
})();
