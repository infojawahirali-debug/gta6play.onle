(function(){
"use strict";
var load=document.getElementById("load");
var end=document.getElementById("end");
var fill=document.getElementById("fill");
var pct=document.getElementById("pct");
var file=document.getElementById("file");
var start=document.getElementById("start");
var ready=document.getElementById("ready");
var vid=document.getElementById("vid");
var intro=document.getElementById("intro");
var video=document.getElementById("opening");
var done=false,assetsReady=false,loadFailed=false,downloading=false,startupMediaReady=false;
var playing=false,shownAt=0,vidReady=false,vidStarted=false,unmuted=false;
var currentPart=0,openingLoadPromise=null,openingFinished=false;
var CACHE_NAME="playgta6-assets-20261203-v4";
var SERVICE_WORKER="/service-worker.js";
var assets=[
 {name:"Loading background image",url:"/assets/img/loading-bg.jpg",size:211236,type:"jpeg",kind:"image"},
 {name:"GTA VI cover image",url:"/assets/img/cover.jpg",size:299979,type:"jpeg",kind:"image"},
 {name:"GTA VI logo",url:"/assets/img/logo-gta6.webp",size:18756,type:"webp",kind:"image"},
 {name:"Favicon",url:"/favicon.ico",size:81634,type:"ico",kind:"image"},
 {name:"Web app manifest",url:"/manifest.webmanifest",size:556,type:"json",kind:"data"},
 {name:"Favicon image",url:"/assets/img/favicon-64.png",size:4900,type:"png",kind:"image"},
 {name:"App icon",url:"/assets/img/app-icon-192.png",size:22061,type:"png",kind:"image"},
 {name:"Barlow Condensed font",url:"/assets/fonts/barlow-condensed-500.woff2",size:31740,type:"woff2",kind:"font"},
 {name:"Kumbh Sans font",url:"/assets/fonts/kumbh-sans.woff2",size:62372,type:"woff2",kind:"font"},
 {name:"Loading background video",url:"/assets/video/loader-bg.mp4",size:5983941,type:"mp4",kind:"video"},
 {name:"Intro video",url:"/assets/video/intro.mp4",size:2559959,type:"mp4",kind:"video"},
 {name:"Opening video — Part 1",url:"/assets/video/opening-part-1-1.mp4",size:19332895,type:"mp4",kind:"video"},
 {name:"Opening video — Part 2",url:"/assets/video/opening-part-2.mp4",size:23630541,type:"mp4",kind:"video"},
 {name:"Opening video — Part 3",url:"/assets/video/opening-part-3.mp4",size:22275610,type:"mp4",kind:"video"}
];
var startupAssets=assets.filter(function(asset){return asset.url!=="/assets/video/intro.mp4"&&asset.url.indexOf("/assets/video/opening-part-")===-1;});
var criticalUrls=["/assets/img/loading-bg.jpg","/assets/img/cover.jpg","/assets/img/logo-gta6.webp","/assets/video/loader-bg.mp4"];
var criticalStartupAssets=startupAssets.filter(function(asset){return criticalUrls.indexOf(asset.url)!==-1;});
var secondaryStartupAssets=startupAssets.filter(function(asset){return criticalUrls.indexOf(asset.url)===-1;});
var introAssets=assets.filter(function(asset){return asset.url==="/assets/video/intro.mp4";});
var openingAssets=assets.filter(function(asset){return asset.url.indexOf("/assets/video/opening-part-")===0;});
var totalBytes=assets.reduce(function(sum,item){return sum+item.size},0);
var loadedBytes=0;
var progressTarget=0,progressShown=0,progressFrame=0,progressLastTime=0;
var backgroundLoadedBytes=0,backgroundTotalBytes=0,backgroundLabel="";
var introDownloadPromise=null,introReady=false;
var backgroundQueuePromise=Promise.resolve(),remainingAssetsPromise=null;
var openingPartPromises=[],openingPartReady=[];
function mb(value){return (value/1048576).toFixed(1)+" MB"}
function readyMarkerPercent(){
 var marker=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--mark"));
 return isFinite(marker)?Math.max(1,Math.min(99,marker)):37;
}
function renderProgress(){
 var percent=Math.max(0,Math.min(100,Math.floor(progressShown+0.0001)));
 fill.style.width=percent+"%";
 pct.textContent="Loading ("+percent+"%)";
 if(progressShown+0.0001>=readyMarkerPercent())ready.classList.add("loaded");
}
function animateProgress(now){
 progressFrame=0;
 if(!progressLastTime)progressLastTime=now;
 var elapsed=Math.max(0,Math.min(50,now-progressLastTime));
 progressLastTime=now;
 if(progressShown<progressTarget)progressShown=Math.min(progressTarget,progressShown+Math.min(1,elapsed/85));
 renderProgress();
 if(progressShown+0.0001<progressTarget)progressFrame=requestAnimationFrame(animateProgress);
 else{progressLastTime=0;maybeMarkReady();}
 // If the visitor has not pressed Enter, continue automatically at the displayed 100%.
 if(assetsReady&&progressShown+0.0001>=100&&!done)show();
}
function updateProgress(){
 var percent=totalBytes?loadedBytes/totalBytes*100:0;
 progressTarget=Math.max(progressTarget,Math.max(0,Math.min(100,percent)));
 if(!progressFrame)progressFrame=requestAnimationFrame(animateProgress);
}
function maybeMarkReady(){
 if(assetsReady||loadFailed||!startupMediaReady)return;
 var marker=readyMarkerPercent();
 var percent=totalBytes?loadedBytes/totalBytes*100:0;
 if(percent+0.0001>=marker&&progressShown+0.0001>=marker)markReady();
}
function updateBackgroundProgress(){updateProgress();}
function adjustBatchSize(oldSize,newSize,backgroundMode){
 var difference=newSize-oldSize;
 totalBytes+=difference;
 if(backgroundMode)backgroundTotalBytes+=difference;
}
function recordLoadedBytes(amount,label,backgroundMode){
 loadedBytes+=amount;
 if(backgroundMode)backgroundLoadedBytes+=amount;
 updateProgress();
 maybeMarkReady();
}
function setViewport(){
 var vv=window.visualViewport;
 var width=vv&&vv.width?vv.width:window.innerWidth;
 var height=vv&&vv.height?vv.height:window.innerHeight;
 var top=vv&&typeof vv.offsetTop==="number"?vv.offsetTop:0;
 document.documentElement.style.setProperty("--app-vw",Math.max(1,width)+"px");
 document.documentElement.style.setProperty("--app-vh",Math.max(1,height)+"px");
 document.documentElement.style.setProperty("--app-vtop",Math.max(0,top)+"px");
}
setViewport();
window.addEventListener("resize",setViewport,{passive:true});
window.addEventListener("orientationchange",setViewport,{passive:true});
if(window.visualViewport){
 window.visualViewport.addEventListener("resize",setViewport,{passive:true});
 window.visualViewport.addEventListener("scroll",setViewport,{passive:true});
}
function registerServiceWorker(){
 if(!("serviceWorker" in navigator))return Promise.resolve(false);
 return navigator.serviceWorker.register(SERVICE_WORKER,{scope:"/"}).then(function(){
  return Promise.race([
   navigator.serviceWorker.ready.then(function(){return true}),
   new Promise(function(resolve){setTimeout(function(){resolve(false)},12000)})
  ]);
 }).then(function(){
  if(navigator.serviceWorker.controller)return true;
  return new Promise(function(resolve){
   var settled=false;
   function finish(value){
    if(settled)return;settled=true;
    navigator.serviceWorker.removeEventListener("controllerchange",changed);
    clearTimeout(timer);resolve(value);
   }
   function changed(){finish(!!navigator.serviceWorker.controller)}
   var timer=setTimeout(function(){finish(false)},12000);
   navigator.serviceWorker.addEventListener("controllerchange",changed,{once:true});
   if(navigator.serviceWorker.controller)finish(true);
  });
 }).catch(function(error){
  console.warn("[Media cache] Service worker could not activate; the browser HTTP cache will be used.",error);
  return false;
 });
}
function validHeader(prefix,type){
 if(type==="mp4")return prefix.length>=12&&String.fromCharCode(prefix[4],prefix[5],prefix[6],prefix[7])==="ftyp";
 if(type==="jpeg")return prefix[0]===255&&prefix[1]===216&&prefix[2]===255;
 if(type==="webp")return String.fromCharCode.apply(null,prefix.slice(0,4))==="RIFF"&&String.fromCharCode.apply(null,prefix.slice(8,12))==="WEBP";
 if(type==="png")return prefix[0]===137&&prefix[1]===80&&prefix[2]===78&&prefix[3]===71;
 if(type==="woff2")return String.fromCharCode.apply(null,prefix.slice(0,4))==="wOF2";
 return true;
}
function validateCached(response,asset){
 if(!response||!response.ok)return Promise.resolve(false);
 if(asset.type==="mp4"&&response.headers.get("content-type")&&!/video\/mp4/i.test(response.headers.get("content-type")))return Promise.resolve(false);
 if(!response.body||!response.body.getReader)return Promise.resolve(true);
 var reader=response.body.getReader();
 return reader.read().then(function(part){
  try{reader.cancel()}catch(e){}
  return !!(part.value&&validHeader(Array.from(part.value.slice(0,16)),asset.type));
 }).catch(function(){return false});
}
function cacheAsset(asset,cache,backgroundMode){
 var absolute=new URL(asset.url,location.origin).href;
 return cache.match(absolute).then(function(cached){
  if(cached)return validateCached(cached.clone(),asset).then(function(valid){
   if(valid){
    var cachedSize=Number(cached.headers.get("content-length"))||asset.size;
    if(cachedSize!==asset.size){adjustBatchSize(asset.size,cachedSize,backgroundMode);asset.size=cachedSize;}
    recordLoadedBytes(asset.size,"Verified cached: "+asset.name,backgroundMode);
    return;
   }
   return cache.delete(absolute).then(function(){return downloadAsset(asset,absolute,cache,backgroundMode)});
  });
  return downloadAsset(asset,absolute,cache,backgroundMode);
 });
}
function cacheAssetWithRetry(asset,cache,backgroundMode){
 var retries=0;
 function attempt(){
  return cacheAsset(asset,cache,backgroundMode).catch(function(error){
   if(retries>=2)throw error;
   retries++;
   var absolute=new URL(asset.url,location.origin).href;
   return cache.delete(absolute).catch(function(){return false}).then(attempt);
  });
 }
 return attempt();
}
function downloadAsset(asset,absolute,cache,backgroundMode){
 if(backgroundMode)updateBackgroundProgress();
 return fetch(absolute,{method:"GET",cache:"default",credentials:"same-origin"}).then(function(response){
  if(!response.ok)throw new Error(asset.name+" download failed (HTTP "+response.status+")");
  if(response.status===206)throw new Error(asset.name+" unexpectedly returned a partial file");
  var oldSize=asset.size;
  var headerSize=Number(response.headers.get("content-length"))||0;
  if(headerSize&&headerSize!==asset.size){adjustBatchSize(asset.size,headerSize,backgroundMode);asset.size=headerSize;}
  if(!response.body||!response.body.getReader){
   return response.arrayBuffer().then(function(buffer){
    var bytes=new Uint8Array(buffer);
    if(!validHeader(Array.from(bytes.slice(0,16)),asset.type))throw new Error(asset.name+" is not a valid "+asset.type+" asset");
    if(!headerSize){adjustBatchSize(oldSize,bytes.byteLength,backgroundMode);asset.size=bytes.byteLength;}
    return cache.put(absolute,new Response(buffer,{status:200,headers:response.headers})).then(function(){
     recordLoadedBytes(bytes.byteLength,"Downloaded and cached: "+asset.name,backgroundMode);
    });
   });
  }
  var cacheWrite=cache.put(absolute,response.clone());
  var reader=response.body.getReader(),received=0,prefix=[];
  function read(){
   return reader.read().then(function(part){
    if(part.done){
     if(!validHeader(prefix,asset.type))throw new Error(asset.name+" failed its file-signature check");
     if(headerSize&&received!==headerSize)throw new Error(asset.name+" download was incomplete ("+received+" of "+headerSize+" bytes)");
     if(!headerSize){adjustBatchSize(oldSize,received,backgroundMode);asset.size=received;}
     return cacheWrite.then(function(){updateProgress()});
    }
    var chunk=part.value;
    received+=chunk.byteLength;
    if(prefix.length<16){
     var take=Math.min(16-prefix.length,chunk.length);
     for(var i=0;i<take;i++)prefix.push(chunk[i]);
    }
    recordLoadedBytes(chunk.byteLength,"Downloading "+asset.name,backgroundMode);
    return read();
   });
  }
  return read().catch(function(error){
   try{reader.cancel()}catch(e){}
   throw error;
  });
 });
}
function downloadBackgroundBatch(batch,label){
 backgroundLabel=label;
 backgroundLoadedBytes=0;
 backgroundTotalBytes=batch.reduce(function(sum,asset){return sum+asset.size},0);
 updateBackgroundProgress("Starting");
 return caches.open(CACHE_NAME).then(function(cache){
  return batch.reduce(function(chain,asset){
   return chain.then(function(){return cacheAssetWithRetry(asset,cache,true)});
  },Promise.resolve());
 }).then(function(){
  updateProgress(label+" complete");
  return true;
 });
}
function queueBackgroundBatch(batch,label){
 backgroundQueuePromise=backgroundQueuePromise.catch(function(){return false}).then(function(){
  return downloadBackgroundBatch(batch,label);
 });
 return backgroundQueuePromise;
}
function ensureIntroAssets(){
 if(introReady)return Promise.resolve(true);
 if(introDownloadPromise)return introDownloadPromise;
 introDownloadPromise=queueBackgroundBatch(introAssets,"Preparing intro video").then(function(){
  return attachCachedVideo(intro,"/assets/video/intro.mp4","Intro video");
 }).then(function(){
  return waitForVideoData(intro,"Intro video");
 }).then(function(){
  introReady=true;
  updateBackgroundProgress();
  return true;
 }).catch(function(error){
  introDownloadPromise=null;
  console.warn("[Intro background download]",error);
  throw error;
 });
 return introDownloadPromise;
}
function ensureOpeningPart(index){
 if(index<0||index>=openingAssets.length)return Promise.resolve(true);
 if(openingPartReady[index])return Promise.resolve(true);
 if(openingPartPromises[index])return openingPartPromises[index];
 var asset=openingAssets[index],retries=0;
 function downloadPart(){
  return queueBackgroundBatch([asset],"Preparing opening video — Part "+(index+1)).then(function(){
   openingPartReady[index]=true;
   return true;
  }).catch(function(error){
   if(retries<1){retries++;return downloadPart();}
   openingPartPromises[index]=null;
   console.warn("[Opening video part "+(index+1)+" download]",error);
   throw error;
  });
 }
 openingPartPromises[index]=downloadPart();
 return openingPartPromises[index];
}
function warmRemainingAssets(){
 if(remainingAssetsPromise)return remainingAssetsPromise;
 remainingAssetsPromise=queueBackgroundBatch(secondaryStartupAssets,"Downloading remaining startup files").catch(function(error){
  console.warn("[Background startup assets]",error);
  return false;
 }).then(function(){
  return ensureIntroAssets().catch(function(error){
   console.warn("[Intro background download]",error);
   return false;
  });
 }).then(function(){
  return ensureOpeningPart(0);
 }).then(function(){
  return ensureOpeningPart(1);
 }).then(function(){
  return ensureOpeningPart(2);
 }).catch(function(error){
  console.warn("[Remaining media predownload]",error);
  return false;
 });
 return remainingAssetsPromise;
}

function waitImage(url){
 return new Promise(function(resolve,reject){
  var image=new Image();
  image.onload=function(){if(image.naturalWidth&&image.naturalHeight)resolve({width:image.naturalWidth,height:image.naturalHeight});else reject(new Error("Image decoded with zero dimensions: "+url))};
  image.onerror=function(){reject(new Error("Image could not be decoded: "+url))};
  image.src=url;
  if(image.decode)image.decode().then(function(){if(image.naturalWidth&&image.naturalHeight)resolve({width:image.naturalWidth,height:image.naturalHeight})}).catch(function(){});
 });
}
function probeVideo(url,label){
 return new Promise(function(resolve,reject){
  var probe=document.createElement("video");
  var settled=false;
  var timer=setTimeout(function(){finish(new Error(label+" did not become decodable in time"))},45000);
  function cleanup(){
   clearTimeout(timer);
   probe.removeEventListener("loadeddata",loaded);
   probe.removeEventListener("error",failed);
   probe.pause();probe.removeAttribute("src");probe.load();
  }
  function finish(error){
   if(settled)return;settled=true;cleanup();
   if(error)reject(error);else resolve();
  }
  function loaded(){
   if(probe.videoWidth>0&&probe.videoHeight>0)finish();
   else finish(new Error(label+" returned invalid video dimensions"));
  }
  function failed(){finish(new Error(label+" could not be decoded by this browser"))}
  probe.preload="auto";probe.muted=true;probe.playsInline=true;
  probe.addEventListener("loadeddata",loaded,{once:true});
  probe.addEventListener("error",failed,{once:true});
  probe.src=url;probe.load();
 });
}
function validateAndDecode(){
 var imagePaths=["/assets/img/loading-bg.jpg","/assets/img/cover.jpg","/assets/img/logo-gta6.webp"];
 return Promise.all(imagePaths.map(waitImage)).then(function(){
  if(document.fonts&&document.fonts.load){
   return Promise.all([
    document.fonts.load('500 16px "Barlow Condensed"'),
    document.fonts.load('500 16px "Kumbh Sans"'),
    document.fonts.ready
   ]);
  }
 });
}
function attachCachedVideo(element,url,label){
 var absolute=new URL(url,location.href).href;
 return caches.open(CACHE_NAME).then(function(cache){
  return cache.match(absolute).then(function(response){
   if(!response||!response.ok)throw new Error(label+" is not present in the completed media cache");
   return response.blob();
  });
 }).then(function(blob){
  if(!blob||!blob.size)throw new Error(label+" cache entry is empty");
  var objectUrl=URL.createObjectURL(blob);
  var previous=element.__playbackObjectUrl;
  element.__playbackObjectUrl=objectUrl;
  element.src=objectUrl;
  element.preload="auto";
  element.load();
  if(previous){try{URL.revokeObjectURL(previous)}catch(e){}}
  return true;
 });
}
function startBackgroundVideo(){
 if(!vid)return Promise.reject(new Error("Loading background video element not found"));
 return new Promise(function(resolve,reject){
  var settled=false;
  var timer=setTimeout(function(){finish(new Error("Loading background video did not decode within 45 seconds"))},45000);
  function cleanup(){
   clearTimeout(timer);
   vid.removeEventListener("loadeddata",loaded);
   vid.removeEventListener("canplay",loaded);
   vid.removeEventListener("error",failed);
  }
  function finish(error){
   if(settled)return;settled=true;cleanup();
   if(error)reject(error);else resolve(true);
  }
  function loaded(){
   if(vid.readyState>=2&&vid.videoWidth>0&&vid.videoHeight>0){
    vidReady=true;
    tryVid();
    finish();
   }
  }
  function failed(){finish(new Error("Loading background video could not be decoded by this browser"))}
  vid.muted=true;
  vid.loop=true;
  vid.preload="auto";
  vid.playsInline=true;
  vid.addEventListener("loadeddata",loaded);
  vid.addEventListener("canplay",loaded);
  vid.addEventListener("error",failed);
  attachCachedVideo(vid,"/assets/video/loader-bg.mp4","Loading background video").then(function(){
   if(vid.readyState>=2)loaded();
  }).catch(failed);
 });
}
function markReady(){
 if(assetsReady)return;
 assetsReady=true;loadFailed=false;downloading=false;
 updateProgress();
 ready.classList.add("loaded");
 start.disabled=false;
 start.hidden=false;
 start.textContent="Enter";
 start.classList.remove("hide");
 tryVid();
 warmRemainingAssets();
}

function show(){
 if(done||!assetsReady)return;
 done=true;shownAt=performance.now();
 load.classList.add("hide");end.classList.remove("hide");
}
function showFailure(error){
 loadFailed=true;downloading=false;assetsReady=false;
 if(progressFrame)cancelAnimationFrame(progressFrame);progressFrame=0;progressLastTime=0;
 ready.classList.remove("loaded");
 pct.textContent="Loading (0%)";
 start.disabled=true;
 start.hidden=true;
 start.classList.add("hide");
 console.error("[Startup media preload]",error);
}
function downloadAll(){
 if(downloading||assetsReady)return Promise.resolve();
 downloading=true;loadFailed=false;startupMediaReady=false;loadedBytes=0;
 if(progressFrame)cancelAnimationFrame(progressFrame);progressFrame=0;progressTarget=0;progressShown=0;progressLastTime=0;
 totalBytes=assets.reduce(function(sum,item){return sum+item.size},0);
 fill.style.width="0%";pct.textContent="Loading (0%)";start.disabled=true;start.hidden=true;start.classList.add("hide");
 ready.classList.remove("loaded");
 vidReady=false;vidStarted=false;
 return registerServiceWorker().then(function(){
  if(navigator.storage&&navigator.storage.persist){
   return navigator.storage.persist().catch(function(){return false});
  }
 }).then(function(){
  if(!("caches" in window))throw new Error("This browser does not support persistent media caching. Please use an updated version of Chrome.");
  return caches.open(CACHE_NAME);
 }).then(function(cache){
  return criticalStartupAssets.reduce(function(chain,asset){
   return chain.then(function(){return cacheAssetWithRetry(asset,cache,false)});
  },Promise.resolve());
 }).then(validateAndDecode).then(function(){
  return startBackgroundVideo();
 }).then(function(){
  return ensureIntroAssets();
 }).then(function(){
  startupMediaReady=true;
  maybeMarkReady();
  return ensureOpeningPart(0).catch(function(error){
   if(!assetsReady)throw error;
   console.warn("[Opening Part 1 background preload]",error);
   return false;
  });
 }).then(function(){
  maybeMarkReady();
  return warmRemainingAssets().then(function(){
   var percent=totalBytes?loadedBytes/totalBytes*100:0;
   if(percent+0.0001<readyMarkerPercent()){
    throw new Error("Media preparation could not pass the Ready to Enter marker.");
   }
  });
 }).catch(showFailure);
}
window.downloadSiteAssets=downloadAll;
function tryVid(){
 if(vidStarted||!vidReady)return;
 vid.muted=false;
 var playback=vid.play();
 function visible(){vidStarted=true;vid.classList.add("on")}
 if(playback&&playback.then){
  playback.then(function(){unmuted=true;visible()}).catch(function(error){
   console.warn("[Loading background autoplay with sound]",error);
   vid.muted=true;
   var fallback=vid.play();
   if(fallback&&fallback.then)fallback.then(visible).catch(function(){ });
   else visible();
  });
 }else visible();
}
/* Video readiness is event-driven; no recurring 300ms polling is needed. */

function unmute(){
 if(unmuted||!vidStarted)return;
 vid.muted=false;
 var playback=vid.play();
 if(playback&&playback.then)playback.then(function(){unmuted=true}).catch(function(){});
 else unmuted=true;
}
["pointerdown","keydown","touchstart"].forEach(function(eventName){
 addEventListener(eventName,unmute,{passive:true});
});
var names=["opening-part-1-1.mp4","opening-part-2.mp4","opening-part-3.mp4"];
var script=document.querySelector('script[src*="js/loader.js"]');
var scriptURL=script?script.src:(document.currentScript&&document.currentScript.src);
var urls=names.map(function(name){return new URL("../assets/video/"+name,scriptURL).href});
var openingWatchdogTimer=null,openingLastTime=0,openingLastProgressAt=0;
var openingRecoveryCount=0,openingPartSwitching=false;
function stopOpeningWatchdog(){
 if(openingWatchdogTimer){clearInterval(openingWatchdogTimer);openingWatchdogTimer=null}
}
function loadOpeningPart(index){
 return new Promise(function(resolve,reject){
  if(!video){reject(new Error("Opening video element not found"));return}
  var settled=false;
  var loadToken=(video.__openingLoadToken||0)+1;
  video.__openingLoadToken=loadToken;
  var timeout=setTimeout(function(){finish(new Error("Timed out while loading opening video part "+(index+1)))},60000);
  function cleanup(){
   clearTimeout(timeout);
   video.removeEventListener("loadeddata",loaded);
   video.removeEventListener("canplay",loaded);
   video.removeEventListener("error",failed);
  }
  function finish(error){
   if(settled)return;settled=true;cleanup();
   if(error)reject(error);else resolve();
  }
  function loaded(){
   if(loadToken!==video.__openingLoadToken)return;
   if(video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0)finish();
  }
  function failed(){finish(new Error("Opening video part "+(index+1)+" could not be decoded"))}
  video.pause();
  video.preload="auto";
  video.playsInline=true;
  video.addEventListener("loadeddata",loaded);
  video.addEventListener("canplay",loaded);
  video.addEventListener("error",failed);
  attachCachedVideo(video,urls[index],"Opening video part "+(index+1)).then(function(){
   if(loadToken!==video.__openingLoadToken)return;
   loaded();
  }).catch(finish);
 });
}
function finishOpeningSequence(){
 if(openingFinished)return;
 openingFinished=true;
 stopOpeningWatchdog();
 if(video){
  video.removeEventListener("ended",playNextOpeningPart);
  video.pause();video.classList.remove("on");video.removeAttribute("src");video.load();
  if(video.__playbackObjectUrl){try{URL.revokeObjectURL(video.__playbackObjectUrl)}catch(e){}video.__playbackObjectUrl=null;}
 }
 var setup=document.getElementById("setup");
 var finale=document.getElementById("finale");
 if(finale)finale.classList.remove("hide");
 if(setup)setup.classList.add("hide");
 window.__openingPending=false;
}
function playOpeningPart(isRecovery){
 if(!video||openingFinished)return Promise.resolve(false);
 if(!isRecovery)openingRecoveryCount=0;
 if(currentPart<names.length-1)ensureOpeningPart(currentPart+1).catch(function(error){console.warn("[Next opening segment prefetch]",error)});
 var playback;
 try{playback=video.play()}catch(error){playback=Promise.reject(error)}
 return Promise.resolve(playback).catch(function(error){
  console.warn("[Opening video autoplay; retrying muted]",error);
  video.muted=true;
  try{return Promise.resolve(video.play())}catch(retryError){return Promise.reject(retryError)}
 }).then(function(){
  video.classList.add("on");
  openingLastTime=video.currentTime||0;
  openingLastProgressAt=Date.now();
  startOpeningWatchdog();
  return true;
 }).catch(function(error){
  console.error("[Opening video playback]",error);
  return false;
 });
}
function startOpeningWatchdog(){
 stopOpeningWatchdog();
 openingLastTime=video.currentTime||0;
 openingLastProgressAt=Date.now();
 openingWatchdogTimer=setInterval(function(){
  if(openingFinished||!window.__opening||openingPartSwitching||!video||video.paused||video.ended)return;
  var now=Date.now(),position=video.currentTime||0;
  if(position>openingLastTime+0.08){
   openingLastTime=position;
   openingLastProgressAt=now;
   return;
  }
  if(now-openingLastProgressAt>=18000)recoverOpeningPlayback();
 },3000);
}
function recoverOpeningPlayback(){
 if(openingFinished||openingPartSwitching||!video)return;
 var index=currentPart,position=video.currentTime||0;
 stopOpeningWatchdog();
 if(openingRecoveryCount<1){
  openingRecoveryCount=1;
  openingPartSwitching=true;
  console.warn("[Opening video] Playback stalled; restoring the current segment.");
  loadOpeningPart(index).then(function(){
   if(openingFinished||currentPart!==index)return;
   if(position>0&&isFinite(video.duration)&&video.duration>0){
    video.currentTime=Math.min(position,Math.max(0,video.duration-0.25));
   }
   openingPartSwitching=false;
   return playOpeningPart(true).then(function(started){
    if(!started){
     console.warn("[Opening video recovery] Playback could not resume; advancing to the next segment.");
     playNextOpeningPart();
    }
    return started;
   });
  }).catch(function(error){
   openingPartSwitching=false;
   console.warn("[Opening video recovery failed; advancing]",error);
   playNextOpeningPart();
  });
  return;
 }
 console.warn("[Opening video] Segment remained stalled after recovery; advancing to the next segment.");
 playNextOpeningPart();
}
function playOpeningPartAt(index){
 if(openingFinished)return Promise.resolve(false);
 if(index>=names.length){finishOpeningSequence();return Promise.resolve(true)}
 currentPart=index;
 openingPartSwitching=true;
 stopOpeningWatchdog();
 return ensureOpeningPart(index).then(function(){return loadOpeningPart(index)}).then(function(){
  openingRecoveryCount=0;
  openingPartSwitching=false;
  return playOpeningPart(false);
 }).then(function(started){
  if(!started)throw new Error("Opening video part "+(index+1)+" could not start playback");
  return true;
 }).catch(function(error){
  openingPartSwitching=false;
  console.warn("[Opening video part "+(index+1)+"] Skipping unavailable segment and continuing.",error);
  return playOpeningPartAt(index+1);
 });
}
function playNextOpeningPart(){
 if(openingFinished||openingPartSwitching)return;
 playOpeningPartAt(currentPart+1);
}
if(video){
 video.addEventListener("ended",playNextOpeningPart);
 video.addEventListener("timeupdate",function(){
  if(!openingPartSwitching&&!video.paused){
   openingLastTime=video.currentTime||0;
   openingLastProgressAt=Date.now();
  }
 });
 video.addEventListener("error",function(){
  if(window.__opening&&!openingPartSwitching&&!openingFinished)recoverOpeningPlayback();
 });
}
window.startPreparedOpeningSequence=function(){
 if(!video||openingFinished)return Promise.reject(new Error("Opening video is not ready"));
 currentPart=0;
 openingRecoveryCount=0;
 openingPartSwitching=false;
 try{video.currentTime=0}catch(e){}
 return playOpeningPart(false);
};
window.prepareOpeningSequence=function(){
 if(openingLoadPromise)return openingLoadPromise;
 if(!assetsReady)return Promise.reject(new Error("Startup media has not finished downloading yet"));
 if(!video)return Promise.reject(new Error("Opening video element not found"));
 openingFinished=false;currentPart=0;
 openingLoadPromise=ensureOpeningPart(0).then(function(){
  return loadOpeningPart(0);
 }).then(function(){return {parts:names.length,preloaded:true}});
 return openingLoadPromise.catch(function(error){openingLoadPromise=null;throw error});
};

function waitForVideoData(element,label){
 return new Promise(function(resolve,reject){
  if(element.readyState>=2&&element.videoWidth>0&&element.videoHeight>0){resolve();return}
  var settled=false;
  var timer=setTimeout(function(){finish(new Error(label+" did not decode within 45 seconds"))},45000);
  function cleanup(){
   clearTimeout(timer);
   element.removeEventListener("loadeddata",loaded);
   element.removeEventListener("canplay",loaded);
   element.removeEventListener("error",failed);
  }
  function finish(error){
   if(settled)return;settled=true;cleanup();
   if(error)reject(error);else resolve();
  }
  function loaded(){if(element.readyState>=2&&element.videoWidth>0&&element.videoHeight>0)finish()}
  function failed(){finish(new Error(label+" could not be decoded"))}
  element.muted=true;element.preload="auto";element.playsInline=true;
  element.addEventListener("loadeddata",loaded);
  element.addEventListener("canplay",loaded);
  element.addEventListener("error",failed);
  element.load();
 });
}
function playIntro(){
 if(playing||!assetsReady)return;
 playing=true;
 try{vid.pause()}catch(e){}
 var playButton=document.getElementById("play");
 playButton.textContent="Preparing intro...";
 ensureIntroAssets().then(function(){
  return attachCachedVideo(intro,"/assets/video/intro.mp4","Intro video");
 }).then(function(){return waitForVideoData(intro,"Intro video")}).then(function(){
  intro.muted=false;
  var playback=intro.play();
  return playback&&playback.then?playback.catch(function(){
   intro.muted=true;
   return intro.play();
  }):Promise.resolve();
 }).then(function(){
  end.classList.add("playing");
  intro.classList.add("on");
  ensureOpeningPart(0).catch(function(error){console.warn("[Opening part 1 background download]",error)});
 }).catch(function(error){
  playing=false;
  playButton.textContent="Play GTA VI";
  console.error("[Intro preparation]",error);
 });
}
addEventListener("keydown",function(e){
 if(e.key!=="Enter"||e.repeat)return;
 if(!done){
  if(assetsReady&&!start.classList.contains("hide")){tryVid();show()}
  else if(loadFailed)downloadAll();
 }else if(performance.now()-shownAt>400)playIntro();
});
intro.addEventListener("ended",function(){
 var setup=document.getElementById("setup");
 setup.classList.remove("hide");
 window.showSetup&&window.showSetup();
 setTimeout(function(){end.classList.add("hide");try{intro.pause()}catch(e){}},700);
});
start.addEventListener("click",function(){
 if(!assetsReady){if(loadFailed)downloadAll();return}
 tryVid();show();
});
document.getElementById("play").addEventListener("click",playIntro);
document.getElementById("fs").addEventListener("click",function(){
 var root=document.documentElement;
 try{
  if(document.fullscreenElement)document.exitFullscreen();
  else if(root.requestFullscreen)root.requestFullscreen();
 }catch(e){}
});
/* Disable page context menus, text selection gestures and page-level zoom shortcuts. */
document.addEventListener("contextmenu",function(event){event.preventDefault();},true);
document.addEventListener("selectstart",function(event){event.preventDefault();},true);
document.addEventListener("dragstart",function(event){event.preventDefault();},true);
["gesturestart","gesturechange","gestureend"].forEach(function(type){
 document.addEventListener(type,function(event){event.preventDefault();},{passive:false});
});
document.addEventListener("wheel",function(event){
 if(event.ctrlKey)event.preventDefault();
},{passive:false});
document.addEventListener("keydown",function(event){
 if(!event.ctrlKey&&!event.metaKey)return;
 var key=event.key;
 if(key==="+"||key==="="||key==="-"||key==="_"||key==="0"){
  event.preventDefault();
 }
},true);
downloadAll();
})();