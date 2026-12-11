(function(){
  var button=document.getElementById('mobileMenuBtn');
  var menu=document.getElementById('mobileMenu');
  if(!button||!menu)return;
  function close(){
    menu.classList.remove('open');
    menu.setAttribute('aria-hidden','true');
    button.setAttribute('aria-expanded','false');
  }
  button.addEventListener('click',function(){
    var open=!menu.classList.contains('open');
    menu.classList.toggle('open',open);
    menu.setAttribute('aria-hidden',open?'false':'true');
    button.setAttribute('aria-expanded',open?'true':'false');
  });
  menu.addEventListener('click',function(event){
    if(event.target===menu||event.target.closest('[data-mobile-menu-link]'))close();
  });
  document.addEventListener('keydown',function(event){if(event.key==='Escape')close()});
})();
