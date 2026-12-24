const post =
  "function post(i,n){try{window.ReactNativeWebView.postMessage(JSON.stringify({nova:'find',index:i,count:n}))}catch(e){}}";
const clear =
  "function clear(){var ms=document.querySelectorAll('mark[data-nova-find]');for(var i=0;i<ms.length;i++){var m=ms[i],p=m.parentNode;if(!p)continue;p.replaceChild(document.createTextNode(m.textContent),m);p.normalize()}}";

/** Marks every place the words appear in the page and moves to the first one. An empty query clears the marks. */
export function findScript(query: string): string {
  return `(function(){${post}${clear}
clear();var q=${JSON.stringify(query.trim().toLowerCase())};window.__novaFind={i:-1};
if(!q||!document.body){post(0,0);return}
var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode;if(!p||/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|MARK)$/.test(p.nodeName))return 2;return n.nodeValue.toLowerCase().indexOf(q)>=0?1:2}}),nodes=[],n,count=0;
while((n=w.nextNode()))nodes.push(n);
nodes.forEach(function(node){var t=node.nodeValue,l=t.toLowerCase();if(l.length!==t.length||count>=500)return;var i=0,j,f=document.createDocumentFragment();
while((j=l.indexOf(q,i))>=0&&count<500){f.appendChild(document.createTextNode(t.slice(i,j)));var m=document.createElement('mark');m.setAttribute('data-nova-find','');m.style.cssText='background:#ffeb3b;color:#000';m.textContent=t.slice(j,j+q.length);f.appendChild(m);i=j+q.length;count++}
f.appendChild(document.createTextNode(t.slice(i)));node.parentNode.replaceChild(f,node)});
${stepBody}step(1)})();true;`;
}

const stepBody =
  "function step(d){var ms=document.querySelectorAll('mark[data-nova-find]'),s=window.__novaFind||(window.__novaFind={i:-1});if(!ms.length){post(0,0);return}if(ms[s.i])ms[s.i].style.background='#ffeb3b';s.i=((s.i<0&&d<0?0:s.i)+d+ms.length)%ms.length;ms[s.i].style.background='#ff9632';ms[s.i].scrollIntoView({block:'center'});post(s.i+1,ms.length)}";

/** Moves to the next (1) or previous (-1) marked place. */
export function findStepScript(direction: 1 | -1): string {
  return `(function(){${post}${stepBody}step(${direction})})();true;`;
}
