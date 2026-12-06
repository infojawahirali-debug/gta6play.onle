(function(){
  "use strict";
  var key="gta6play-privacy-notice-v2";
  try{if(localStorage.getItem(key)==="acknowledged")return}catch(e){}
  if(document.querySelector(".cookie-banner"))return;
  var banner=document.createElement("aside");
  banner.className="cookie-banner";
  banner.setAttribute("role","region");
  banner.setAttribute("aria-label","Privacy information");
  banner.innerHTML='<strong>Privacy &amp; browser storage</strong><p>Essential browser storage may be used for preferences and website functionality. Advertising scripts are currently disabled. Learn more in our <a href="/privacy-policy.html">Privacy Policy</a>.</p><div class="cookie-actions"><button type="button" data-choice="essential">Got it</button></div>';
  banner.addEventListener("click",function(event){
    if(!event.target.closest("[data-choice]"))return;
    try{localStorage.setItem(key,"acknowledged")}catch(e){}
    banner.remove();
  });
  document.body.appendChild(banner);
})();