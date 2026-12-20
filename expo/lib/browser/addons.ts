import type { SFSymbol } from "expo-symbols";
import type { AndroidSymbol } from "expo-symbols";

export type AddonId = "dark" | "reader" | "cookies" | "saver" | "zoom";

export type Addon = {
  id: AddonId;
  name: string;
  does: string;
  icon: SFSymbol;
  android?: AndroidSymbol;
  css?: string;
  js?: string;
};

export const addons: Addon[] = [
  {
    id: "dark",
    name: "Dark pages",
    does: "Turns bright websites dark",
    icon: "moon",
    css: "html{filter:invert(1) hue-rotate(180deg)!important;background:#fff!important}img,video,picture,canvas,iframe,svg image,[style*='background-image']{filter:invert(1) hue-rotate(180deg)!important}",
  },
  {
    id: "reader",
    name: "Reader",
    does: "Hides menus and sidebars so only the article is left",
    icon: "book",
    css: "header,nav,aside,footer,[role=banner],[role=navigation],[role=complementary],[class*='sidebar' i],[class*='related' i],[class*='share' i],[class*='newsletter' i]{display:none!important}body{max-width:680px!important;margin:0 auto!important;padding:16px!important;font-size:19px!important;line-height:1.6!important}",
  },
  {
    id: "cookies",
    name: "No cookie pop-ups",
    does: "Removes “accept cookies” banners",
    icon: "xmark.circle",
    css: "#onetrust-consent-sdk,#onetrust-banner-sdk,.fc-consent-root,#CybotCookiebotDialog,#usercentrics-root,[id*='cookie-banner' i],[class*='cookie-banner' i],[id*='cookie-consent' i],[class*='cookie-consent' i],[id*='cookieconsent' i],[class*='cookieconsent' i],[id*='gdpr' i],[class*='gdpr' i],[aria-label*='cookie' i][role=dialog]{display:none!important}html,body{overflow:auto!important;position:static!important}",
  },
  {
    id: "saver",
    name: "Data saver",
    does: "Hides pictures and videos to use less mobile data",
    icon: "photo",
    css: "img,video,picture,source,svg image{display:none!important}*{background-image:none!important}",
    js: "document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('video,audio').forEach(function(m){try{m.pause();m.removeAttribute('src');m.preload='none'}catch(e){}})});",
  },
  {
    id: "zoom",
    name: "Zoom anywhere",
    does: "Lets you pinch to zoom on sites that stop it",
    icon: "magnifyingglass",
    js: "document.addEventListener('DOMContentLoaded',function(){var m=document.querySelector('meta[name=viewport]');if(!m){m=document.createElement('meta');m.name='viewport';document.head.appendChild(m)}m.content='width=device-width, initial-scale=1, maximum-scale=10, user-scalable=yes'});",
  },
];
