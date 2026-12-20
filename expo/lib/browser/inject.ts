import { type AddonId, addons } from "./addons";
import { adHosts, trackerHosts } from "./blocker";

export type InjectOptions = { ads: boolean; trackers: boolean; addons: Partial<Record<AddonId, boolean>> };

// Boxes that only ever hold adverts; hidden so a blocked ad leaves no hole.
const adCss =
  "ins.adsbygoogle,[id^='google_ads_'],[id^='div-gpt-ad'],iframe[src*='doubleclick.net'],iframe[src*='googlesyndication'],[class*='taboola' i],[id*='taboola' i],[class*='outbrain' i],[data-ad-slot],[data-ad-unit],.ad-container,.ad-banner,.ad-slot,.adsbox,.advertisement{display:none!important}";

/** The script a page runs before its own code: stops requests to blocked hosts, hides ad boxes, applies add-ons. */
export function buildPageScript(o: InjectOptions): string {
  const active = addons.filter((a) => o.addons[a.id]);
  const css = [o.ads ? adCss : "", ...active.map((a) => a.css ?? "")].join("");
  const js = active.map((a) => a.js ?? "").join("");
  return `(function(){
if(window.__nova)return;window.__nova=1;
var A=${JSON.stringify(o.ads ? adHosts : [])},T=${JSON.stringify(o.trackers ? trackerHosts : [])};
function m(h,l){for(var i=0;i<l.length;i++){if(h===l[i]||h.slice(-l[i].length-1)==='.'+l[i])return true}return false}
function kind(u){try{var h=new URL(u,location.href).hostname;if(h===location.hostname)return 0;if(m(h,A))return 'a';if(m(h,T))return 't'}catch(e){}return 0}
var n={a:0,t:0},timer=0;
function hit(k){n[k]++;if(timer)return;timer=setTimeout(function(){timer=0;try{window.ReactNativeWebView.postMessage(JSON.stringify({nova:'blocked',ads:n.a,trackers:n.t}))}catch(e){}n={a:0,t:0}},400)}
function stop(u){var k=kind(u);if(k){hit(k);return true}return false}
if(A.length||T.length){
var f=window.fetch;if(f){window.fetch=function(i){var u=typeof i==='string'?i:(i&&i.url);if(u&&stop(u))return Promise.reject(new TypeError('blocked'));return f.apply(this,arguments)}}
var xo=XMLHttpRequest.prototype.open,xs=XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.open=function(a,u){this.__nb=u&&stop(String(u));return xo.apply(this,arguments)};
XMLHttpRequest.prototype.send=function(){if(this.__nb){try{this.abort()}catch(e){}return}return xs.apply(this,arguments)};
if(navigator.sendBeacon){var sb=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=function(u){if(stop(String(u)))return true;return sb.apply(null,arguments)}}
[window.HTMLScriptElement,window.HTMLIFrameElement,window.HTMLImageElement].forEach(function(C){if(!C)return;var d=Object.getOwnPropertyDescriptor(C.prototype,'src');if(!d||!d.set)return;Object.defineProperty(C.prototype,'src',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){if(v&&stop(String(v)))return;d.set.call(this,v)}})});
new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var ad=ms[i].addedNodes;for(var j=0;j<ad.length;j++){var e=ad[j];if(e.nodeType!==1)continue;var t=e.tagName;if((t==='SCRIPT'||t==='IFRAME'||t==='IMG')&&e.getAttribute('src')&&stop(e.getAttribute('src'))){e.removeAttribute('src');if(e.parentNode)e.parentNode.removeChild(e)}}}}).observe(document,{childList:true,subtree:true});
}
var css=${JSON.stringify(css)};
function style(){if(!css||document.getElementById('__nova_css'))return;var s=document.createElement('style');s.id='__nova_css';s.textContent=css;(document.head||document.documentElement).appendChild(s)}
style();document.addEventListener('DOMContentLoaded',style);
${js}
})();true;`;
}
