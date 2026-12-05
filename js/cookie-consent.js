(function(){
  "use strict";
  var key="playgta6-cookie-choice-v1";
  try{if(window.localStorage&&localStorage.getItem(key))return}catch(e){}
  if(document.querySelector(".cookie-banner"))return;
  var banner=document.createElement("aside");
  banner.className="cookie-banner";
  banner.setAttribute("role","dialog");
  banner.setAttribute("aria-label","Cookie and privacy choices");
  banner.innerHTML='<strong>Privacy &amp; cookie choices</strong><p>Cloudflare Web Analytics provides aggregate site metrics. Google AdSense and Monetag may use cookies or similar technologies for advertising, measurement and fraud prevention. Review the Privacy Policy and manage available preferences with your browser and ad providers. <a href="/privacy-policy.html">Read the Privacy Policy</a>.</p><div class="cookie-actions"><button type="button" data-choice="essential">Essential only</button><button type="button" data-choice="accept">Accept</button></div>';
  function save(choice){
    try{if(window.localStorage)localStorage.setItem(key,choice)}catch(e){}
    banner.remove();
  }
  banner.addEventListener("click",function(event){
    var button=event.target.closest("[data-choice]");
    if(button)save(button.getAttribute("data-choice"));
  });
  document.body.appendChild(banner);
})();