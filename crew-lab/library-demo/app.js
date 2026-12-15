/* My Library app (template; copied into app/ by rebuild-index.py). Plain JS, works from file://. */
(function(){
"use strict";
var L = window.LIBRARY || {shelves:[],items:[],guides:[],search:{}};
var ITEMS = {}; L.items.forEach(function(i){ ITEMS[i.id]=i; });
var SHELVES = {}; L.shelves.forEach(function(s){ SHELVES[s.id]=s; });
var GUIDES = {}; (L.guides||[]).forEach(function(g){ GUIDES[g.id]=g; });
var PREFIX = L.media_prefix || "../";
var main = document.getElementById("main");
var qEl = document.getElementById("q"), qClear = document.getElementById("qclear");
var loaded = {};
var loading = {};

var SHELF_ICONS = {"_inbox":"📥","business":"💼","family":"🏡","tech":"💻","ai":"🤖","drones":"🚁","app-making":"📱",
 "advertising":"📣","game-design":"🎮","online-selling":"🛒","positivity-campaigns":"💛","stocks":"📈",
 "language-teaching":"🗣️","art":"🎨","plants":"🌿","history":"🏛️","reference":"📖","reading":"📚"};
var TYPE_LABEL = {text:"📄 Text",images:"🖼️ Images",audio:"🔊 Audio",pdf:"📕 PDF"};
var TYPE_ICON = {text:"📄",images:"🖼️",audio:"🔊",pdf:"📕"};
var BT = String.fromCharCode(96);

function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function shelfName(id){return SHELVES[id]?SHELVES[id].name:id;}
function fmtDate(s){ if(!s) return ""; var d=new Date(s); if(isNaN(d)) return s;
  try{ return d.toLocaleString("en-US",{timeZone:"America/Chicago",year:"numeric",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+" CT"; }catch(e){ return d.toLocaleString(); } }
function fmtDay(s){ if(!s) return ""; var d=new Date(s); if(isNaN(d)) return s;
  try{ return d.toLocaleDateString("en-US",{timeZone:"America/Chicago",year:"numeric",month:"short",day:"numeric"}); }catch(e){ return d.toLocaleDateString(); } }
function fmtSize(n){ if(n==null) return ""; if(n<1024) return n+" B"; if(n<1048576) return (n/1024).toFixed(0)+" KB"; return (n/1048576).toFixed(1)+" MB"; }
function encPath(p){ return p.split("/").map(encodeURIComponent).join("/"); }
function mediaUrl(itemId, rel){
  if (L.demo && L.media && L.media[itemId+"/"+rel]) return L.media[itemId+"/"+rel];
  return PREFIX + encPath(itemId) + "/" + encPath(rel);
}
function itemHash(id){ return "#/item/"+id.split("/").map(encodeURIComponent).join("/"); }
function safeUrl(u){ u=String(u||"").trim(); return /^(https?:|mailto:)/i.test(u) ? u : ""; }
function decodeSafe(u){ try{ return decodeURIComponent(u); }catch(e){ return u; } }

/* ---------- Markdown renderer (safe: everything escaped first) ---------- */
function slug(s){ return String(s).toLowerCase().replace(/<[^>]+>/g,"").replace(/[^a-z0-9\u00c0-\uffff]+/g,"-").replace(/^-|-$/g,"").slice(0,80); }
var CODE_RE = new RegExp(BT+"([^"+BT+"]+)"+BT, "g");
function md(src, ctx){
  ctx = ctx || {};
  var lines = String(src||"").replace(/\r\n?/g,"\n").split("\n");
  var out = [], i = 0, heads = [];
  function inline(t){
    t = esc(t);
    var codes = [];
    t = t.replace(CODE_RE, function(m,c){ codes.push(c); return "\u0000"+(codes.length-1)+"\u0000"; });
    t = t.replace(/!\[([^\]]*)\]\(\s*(?:&lt;)?([^)\s]+?)(?:&gt;)?(?:\s+&quot;[^)]*&quot;)?\s*\)/g, function(m,alt,u){
      if (/^(https?:)?\/\//i.test(u)) return '<span class="ext-img" title="Online image, not saved">🖼️ '+(alt||"online image")+'</span>';
      if (/^data:image\//i.test(u)) return '<img loading="lazy" alt="'+alt+'" src="'+u+'">';
      var rel = decodeSafe(u).replace(/^\.\//,"");
      var url = ctx.resolve ? ctx.resolve(rel) : "";
      if (!url) return '<span class="ext-img">🖼️ '+alt+'</span>';
      return '<a href="'+esc(url)+'" target="_blank" rel="noopener"><img loading="lazy" alt="'+alt+'" src="'+esc(url)+'"></a>';
    });
    t = t.replace(/\[([^\]]+)\]\(\s*(?:&lt;)?([^)\s]+?)(?:&gt;)?(?:\s+&quot;[^)]*&quot;)?\s*\)/g, function(m,txt,u){
      var s = safeUrl(u);
      if (s) return '<a href="'+s+'" target="_blank" rel="noopener">'+txt+'</a>';
      if (/^#/.test(u)) return m;
      var link = ctx.linkFile ? ctx.linkFile(decodeSafe(u)) : "";
      if (link && link.charAt(0)==="#") return '<a href="'+esc(link)+'">'+txt+'</a>';
      if (link) return '<a href="'+esc(link)+'" target="_blank" rel="noopener">'+txt+'</a>';
      return txt;
    });
    t = t.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function(m,pre,u){ return pre+'<a href="'+u+'" target="_blank" rel="noopener">'+u+'</a>'; });
    t = t.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/__([^_]+)__/g,"<strong>$1</strong>");
    t = t.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g,"$1<em>$2</em>");
    t = t.replace(/~~([^~]+)~~/g,"<del>$1</del>");
    t = t.replace(/&lt;br\s*\/?&gt;/gi,"<br>");
    t = t.replace(/&lt;(\/?)(sup|sub|kbd|u)&gt;/gi,"<$1$2>");
    t = t.replace(/\u0000(\d+)\u0000/g, function(m,n){ return "<code>"+codes[+n]+"</code>"; });
    return t;
  }
  function isTableSep(s){ return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(s); }
  function cells(s){ s=s.trim().replace(/^\|/,"").replace(/\|$/,""); return s.split("|").map(function(c){return c.trim();}); }
  var fenceRe = new RegExp("^\\s*("+BT+"{3,}|~~~)");
  while (i < lines.length){
    var ln = lines[i];
    var fence = ln.match(fenceRe);
    if (fence){
      var buf=[], close = fence[1].charAt(0)==="~" ? /^\s*~~~/ : new RegExp("^\\s*"+BT+"{3,}\\s*$"); i++;
      while(i<lines.length && !close.test(lines[i])){ buf.push(lines[i]); i++; }
      i++; out.push("<pre><code>"+esc(buf.join("\n"))+"</code></pre>"); continue;
    }
    if (/^\s*$/.test(ln)){ i++; continue; }
    var h = ln.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (h){ var lv=h[1].length, id="h-"+heads.length+"-"+slug(h[2]); heads.push({lv:lv,text:h[2].replace(/[*_]/g,"").split(BT).join(""),id:id});
      out.push("<h"+lv+' id="'+id+'">'+inline(h[2])+"</h"+lv+">"); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)){ out.push("<hr>"); i++; continue; }
    if (/^\s*>/.test(ln)){
      var q=[]; while(i<lines.length && /^\s*>/.test(lines[i])){ q.push(lines[i].replace(/^\s*>\s?/,"")); i++; }
      var sub = md(q.join("\n"), ctx); out.push("<blockquote>"+sub.html+"</blockquote>"); continue;
    }
    if (/\|/.test(ln) && i+1<lines.length && isTableSep(lines[i+1])){
      var hd=cells(ln); i+=2; var rows=[];
      while(i<lines.length && /\|/.test(lines[i]) && !/^\s*$/.test(lines[i])){ rows.push(cells(lines[i])); i++; }
      var t='<div class="tablewrap"><table><thead><tr>'+hd.map(function(c){return "<th>"+inline(c)+"</th>";}).join("")+"</tr></thead><tbody>";
      rows.forEach(function(r){ t+="<tr>"+hd.map(function(_,k){return "<td>"+inline(r[k]||"")+"</td>";}).join("")+"</tr>"; });
      out.push(t+"</tbody></table></div>"); continue;
    }
    var liRe = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
    if (liRe.test(ln)){
      var stack=[], html="";
      while(i<lines.length){
        var m = lines[i].match(liRe);
        if(!m){
          if (/^\s*$/.test(lines[i]) && i+1<lines.length && liRe.test(lines[i+1])){ i++; continue; }
          if (/^\s{2,}\S/.test(lines[i]) && stack.length){ html += "<br>"+inline(lines[i].trim()); i++; continue; }
          break;
        }
        var ind=m[1].replace(/\t/g,"    ").length, ordered=/^\d/.test(m[2]);
        if(!stack.length || ind > stack[stack.length-1].indent+1){ stack.push({ordered:ordered, indent:ind}); html += ordered?"<ol>":"<ul>"; }
        else { while(stack.length>1 && ind < stack[stack.length-1].indent-1){ html += (stack.pop().ordered?"</ol>":"</ul>")+"</li>"; }
               html += "</li>"; }
        var body = m[3].replace(/^\[ \]\s*/, "☐ ").replace(/^\[[xX]\]\s*/, "☑ ");
        html += "<li>"+inline(body); i++;
      }
      while(stack.length){ html += stack.pop().ordered?"</ol>":"</ul>"; if(stack.length) html+="</li>"; }
      out.push(html); continue;
    }
    var p=[ln]; i++;
    while(i<lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,6})\s/.test(lines[i]) && !/^\s*>/.test(lines[i]) &&
          !liRe.test(lines[i]) && !fenceRe.test(lines[i]) &&
          !(/\|/.test(lines[i]) && i+1<lines.length && isTableSep(lines[i+1]))){ p.push(lines[i]); i++; }
    out.push("<p>"+p.map(inline).join("<br>")+"</p>");
  }
  return {html: out.join("\n"), heads: heads};
}

/* ---------- Lazy item detail loading via <script> (works on file://) ---------- */
window.LIBRARY_ITEM = function(d){ loaded[d.id] = d; var cbs = loading[d.id]||[]; delete loading[d.id]; cbs.forEach(function(cb){ cb(d); }); };
function loadItem(id, cb){
  if (loaded[id]) return cb(loaded[id]);
  if (loading[id]) { loading[id].push(cb); return; }
  loading[id] = [cb];
  var it = ITEMS[id]; if(!it){ window.LIBRARY_ITEM({id:id, missing:true}); return; }
  var s = document.createElement("script");
  s.src = "data/items/" + it.key + ".js";
  s.onerror = function(){ window.LIBRARY_ITEM({id:id, missing:true}); };
  document.head.appendChild(s);
}



/* Drop table columns/rows that are completely empty (leftover layout tables from saved web pages). */
function cleanTables(root){
  root.querySelectorAll("table").forEach(function(t){
    var rows = Array.prototype.slice.call(t.rows);
    if (!rows.length) return;
    var cols = 0; rows.forEach(function(r){ var n=0; Array.prototype.forEach.call(r.cells, function(c){ n += c.colSpan||1; }); cols = Math.max(cols, n); });
    var simple = rows.every(function(r){ return Array.prototype.every.call(r.cells, function(c){ return (c.colSpan||1)===1 && (c.rowSpan||1)===1; }) && r.cells.length === cols; });
    if (simple && cols > 1){
      for (var c = cols-1; c >= 0; c--){
        var empty = rows.every(function(r){ var cell=r.cells[c]; return !cell || (!cell.textContent.trim() && !cell.querySelector("img")); });
        if (empty) rows.forEach(function(r){ if (r.cells[c]) r.removeChild(r.cells[c]); });
      }
    }
    rows.forEach(function(r){
      var empty = Array.prototype.every.call(r.cells, function(c){ return !c.textContent.trim() && !c.querySelector("img"); });
      if (empty || !r.cells.length) r.parentNode.removeChild(r);
    });
    // Layout tables (many columns, mostly empty cells) become plain paragraphs, one per filled cell.
    rows = Array.prototype.slice.call(t.rows);
    var allCells = []; rows.forEach(function(r){ Array.prototype.forEach.call(r.cells, function(c){ allCells.push(c); }); });
    var filled = allCells.filter(function(c){ return c.textContent.trim() || c.querySelector("img"); });
    var ncols = 0; rows.forEach(function(r){ ncols = Math.max(ncols, r.cells.length); });
    if (ncols >= 5 && filled.length && filled.length <= allCells.length * 0.5){
      var wrapEl = t.parentNode && t.parentNode.classList.contains("tablewrap") ? t.parentNode : t;
      var holder = document.createDocumentFragment();
      filled.forEach(function(c){ var d = document.createElement("div"); d.className = "celltext"; while (c.firstChild) d.appendChild(c.firstChild); holder.appendChild(d); });
      wrapEl.parentNode.replaceChild(holder, wrapEl);
      return;
    }
    if (!t.rows.length || Array.prototype.every.call(t.rows, function(r){ return Array.prototype.every.call(r.cells, function(c){ return !c.textContent.trim() && !c.querySelector("img"); }); })){
      var w = t.closest ? t.closest(".tablewrap") : t.parentNode;
      if (w && w.parentNode) w.parentNode.removeChild(w);
    }
  });
}

/* ---------- Paged screens (Dec 15, 2026: J D asked for left/right arrow screens instead of a scroll list, with finger flip) ---------- */
var PAGER = null;          // current pager state
var pageMemory = {};       // remember page per view key
var pagerSeq = 0;

function pagerShell(topHtml, key){
  return '<div class="ptop" id="ptop">'+topHtml+'</div>'+
    '<div class="pview" id="pview"><div class="ptrack" id="ptrack"></div></div>'+
    '<nav class="pbar" id="pbar" aria-label="Pages">'+
      '<button class="parrow" id="pprev" type="button" aria-label="Previous page">◀</button>'+
      '<span class="pind" id="pind" aria-live="polite"></span>'+
      '<button class="parrow" id="pnext" type="button" aria-label="Next page">▶</button>'+
    '</nav>';
}
function pageKey(){ return currentHash()+"|"+qEl.value.trim()+"|"+filters.shelf+"|"+filters.type; }

/* Lay out a list of block elements into screen-sized pages. mode: "grid" | "cards" | "flow" */
function buildPages(blocks, mode, key){
  var view = document.getElementById("pview"), track = document.getElementById("ptrack");
  if (!view || !track) return;
  var W = view.clientWidth, H = view.clientHeight;
  if (!W || !H) return;
  var pages = [], cur = null;
  function newPage(){ cur = document.createElement("div"); cur.className = "pg pg-"+mode; cur.style.width = W+"px"; pages.push(cur); track.appendChild(cur); return cur; }
  track.innerHTML = "";
  newPage();
  var isHead = function(b){ return b && b.nodeType===1 && (/^H[1-6]$/.test(b.tagName) || (b.classList && b.classList.contains("pg-head"))); };
  if (mode === "sheet"){
    blocks.forEach(function(b, k){ if (k) newPage(); cur.appendChild(b); if (!fits(cur, H)) pgTall(cur); });
  }
  var queue = mode === "sheet" ? [] : blocks.slice();
  var guard = 0;
  while (queue.length && guard++ < 20000){
    var b = queue.shift();
    cur.appendChild(b);
    if (fits(cur, H)) continue;
    var others = Array.prototype.slice.call(cur.childNodes).filter(function(n){ return n !== b; });
    if (others.length && !others.every(isHead)){
      // move b to the next page, together with a heading right before it
      var moved = [];
      cur.removeChild(b);
      while (cur.childNodes.length && isHead(cur.lastChild) && moved.length < 2) moved.unshift(cur.lastChild), cur.removeChild(cur.lastChild);
      if (!cur.childNodes.length && pages.length > 1) { track.removeChild(cur); pages.pop(); }
      newPage();
      moved.forEach(function(m){ cur.appendChild(m); });
      queue.unshift(b);
      continue;
    }
    // b is alone on the page and still too tall: split it if we can
    var pieces = splitTall(b);
    if (pieces && pieces.length > 1){
      cur.removeChild(b);
      queue = pieces.concat(queue);
      continue;
    }
    pgTall(cur);
  }
  if (pages.length > 1 && !pages[pages.length-1].childNodes.length){ track.removeChild(pages.pop()); }
  var idx = pageMemory[key] || 0;
  PAGER = {pages: pages, index: Math.min(idx, pages.length-1), key: key, W: W, track: track, view: view, mode: mode};
  showPage(PAGER.index, false);
  wirePager();
  var imgs = Array.prototype.slice.call(track.querySelectorAll("img"));
  if (imgs.some(function(im){ return !im.complete; })){
    var seq = ++pagerSeq, timer = null;
    var again = function(){ clearTimeout(timer); timer = setTimeout(function(){ if (seq===pagerSeq && PAGER && PAGER.key===key && document.getElementById("ptrack")===track) relayout(blocks, mode, key); }, 120); };
    imgs.forEach(function(im){
      if (im.complete) return;
      im.loading = "eager";
      im.addEventListener("load", again); im.addEventListener("error", again);
    });
    // final pass once every picture has settled (or after 4 s)
    var tries = 0;
    var settle = setInterval(function(){
      tries++;
      if (seq!==pagerSeq || tries > 20){ clearInterval(settle); return; }
      if (imgs.every(function(im){ return im.complete; })){ clearInterval(settle); again(); }
    }, 200);
  }
}
function pgTall(pg){ pg.classList.add("pg-tall"); }
/* Split a too-tall block into smaller blocks: lists by items, tables by rows, text by words. */
function splitTall(b){
  if (!b || b.nodeType !== 1) return null;
  var H = document.getElementById("pview").clientHeight;
  if (b.tagName === "UL" || b.tagName === "OL"){
    var lis = Array.prototype.slice.call(b.children);
    if (lis.length < 2) {
      if (lis.length === 1 && lis[0].scrollHeight > H * 0.5) return splitListItem(b, lis[0]);
      return null;
    }
    return chunkChildren(b, lis, function(n){ return b.tagName === "OL" ? String(n+1) : null; });
  }
  if (b.classList && b.classList.contains("tablewrap")){
    var table = b.querySelector("table"); if (!table) return null;
    var body = table.tBodies[0]; if (!body) return null;
    var rows = Array.prototype.slice.call(body.rows);
    if (rows.length < 2){
      var headRows = table.tHead ? table.tHead.rows.length : 0;
      if (rows.length === 1 && headRows <= 1) return splitTableRow(b, table, rows[0]);
      return null;
    }
    var out = [];
    var mk = function(){ var w = b.cloneNode(false); var t = table.cloneNode(false); if (table.tHead) t.appendChild(table.tHead.cloneNode(true)); var tb = document.createElement("tbody"); t.appendChild(tb); w.appendChild(t); return {w:w, tb:tb}; };
    var probe = cur0(b);
    var p = mk(); probe.appendChild(p.w);
    rows.forEach(function(r){
      p.tb.appendChild(r);
      if (probe.scrollHeight > probe.clientHeight + 1 && p.tb.rows.length > 1){ p.tb.removeChild(r); out.push(p.w); p = mk(); while (probe.firstChild) probe.removeChild(probe.firstChild); probe.appendChild(p.w); p.tb.appendChild(r); }
    });
    out.push(p.w);
    probe.remove();
    return out.length > 1 ? out : null;
  }
  if (b.tagName === "P" || b.tagName === "BLOCKQUOTE" || (b.tagName === "DIV" && !b.querySelector("table,img,audio,ul,ol,details"))){
    return splitTextBlock(b);
  }
  return null;
}
/* Split the text of one table cell, measuring inside a copy of its table so column widths match. */
function splitCellText(cell, wrap){
  var pg = wrap.parentNode; while (pg && !(pg.classList && pg.classList.contains("pg"))) pg = pg.parentNode;
  if (!pg) return null;
  var probe = pg.cloneNode(false); probe.style.visibility = "hidden"; probe.classList.remove("pg-tall");
  probe.style.height = Math.max(80, pg.clientHeight - 28) + "px";
  pg.parentNode.appendChild(probe);
  var w = wrap.cloneNode(true); probe.appendChild(w);
  var pc = null;
  Array.prototype.forEach.call(w.querySelectorAll("td,th"), function(c){ if (!pc && c.cellIndex === cell.cellIndex && c.parentNode.rowIndex === cell.parentNode.rowIndex) pc = c; });
  if (!pc){ probe.remove(); return null; }
  var nodes = Array.prototype.slice.call(cell.childNodes), pieces = [];
  nodes.forEach(function(n){
    if (n.nodeType === 3){ n.textContent.split(/(\s+)/).forEach(function(x){ if (x) pieces.push(document.createTextNode(x)); }); }
    else pieces.push(n.cloneNode(true));
  });
  if (pieces.length < 3){ probe.remove(); return null; }
  while (pc.firstChild) pc.removeChild(pc.firstChild);
  var out = [], curParts = [];
  pieces.forEach(function(x){
    pc.appendChild(x); curParts.push(x);
    if (probe.scrollHeight > probe.clientHeight + 1 && curParts.length > 1){
      pc.removeChild(x); curParts.pop();
      var d = document.createElement("span"); curParts.forEach(function(y){ d.appendChild(y); }); out.push(d);
      while (pc.firstChild) pc.removeChild(pc.firstChild);
      curParts = [];
      if (!(x.nodeType===3 && !x.textContent.trim())){ pc.appendChild(x); curParts.push(x); }
    }
  });
  if (curParts.length){ var d2 = document.createElement("span"); curParts.forEach(function(y){ d2.appendChild(y); }); out.push(d2); }
  probe.remove();
  return out.length > 1 ? out : null;
}
function splitTableRow(wrap, table, row){
  var cells = Array.prototype.slice.call(row.cells);
  var big = null; cells.forEach(function(c){ if (!big || c.textContent.length > big.textContent.length) big = c; });
  if (!big || big.querySelector("table,img,ul,ol")) return null;
  var parts = splitCellText(big, wrap);
  if (!parts || parts.length < 2) return null;
  return parts.map(function(pc, i){
    var w = wrap.cloneNode(false), t = table.cloneNode(false);
    if (i === 0 && table.tHead) t.appendChild(table.tHead.cloneNode(true));
    var tb = document.createElement("tbody"), r = row.cloneNode(true);
    var idx = cells.indexOf(big);
    while (r.cells[idx].firstChild) r.cells[idx].removeChild(r.cells[idx].firstChild);
    while (pc.firstChild) r.cells[idx].appendChild(pc.firstChild);
    if (i > 0) Array.prototype.forEach.call(r.cells, function(c, k){ if (k !== idx) c.innerHTML = ""; });
    tb.appendChild(r); t.appendChild(tb); w.appendChild(t);
    return w;
  });
}
function cur0(b){
  var pg = b.parentNode;
  while (pg && !(pg.classList && pg.classList.contains("pg"))) pg = pg.parentNode;
  if (!pg) pg = b.parentNode;
  var probe = pg.cloneNode(false); probe.style.visibility = "hidden"; probe.classList.remove("pg-tall");
  pg.parentNode.appendChild(probe);
  // leave room for a heading (or other blocks) already on this page above b
  var used = 0;
  if (b.parentNode === pg){
    var prev = b.previousElementSibling;
    if (prev){
      var pb = parseFloat(getComputedStyle(pg).paddingBottom) || 0;
      used = prev.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(prev).marginBottom)||0) - pg.getBoundingClientRect().top + pb;
    }
  }
  probe.style.height = Math.max(80, pg.clientHeight - Math.max(0, used) - 28) + "px";
  return probe;
}
function chunkChildren(list, kids, startAttr){
  var probe = cur0(list);
  var out = [], curL = list.cloneNode(false);
  probe.appendChild(curL);
  kids.forEach(function(k, i){
    curL.appendChild(k);
    if (probe.scrollHeight > probe.clientHeight + 1 && curL.children.length > 1){
      curL.removeChild(k);
      out.push(curL);
      curL = list.cloneNode(false);
      if (startAttr && startAttr(i)) curL.setAttribute("start", startAttr(i));
      while (probe.firstChild) probe.removeChild(probe.firstChild); probe.appendChild(curL);
      curL.appendChild(k);
    }
  });
  out.push(curL);
  probe.remove();
  return out.length > 1 ? out : null;
}
function splitListItem(list, li){
  if (li.querySelector("table,img,ul,ol,pre")) return null;
  var parts = splitTextBlock(li);
  if (!parts || parts.length < 2) return null;
  return parts.map(function(pc){ var l = list.cloneNode(false); var item = document.createElement("li"); while (pc.firstChild) item.appendChild(pc.firstChild); l.appendChild(item); return l; });
}
function splitTextBlock(b){
  var probe = cur0(b);
  var nodes = Array.prototype.slice.call(b.childNodes);
  var pieces = [];
  nodes.forEach(function(n){
    if (n.nodeType === 3){ n.textContent.split(/(\s+)/).forEach(function(w){ if (w) pieces.push(document.createTextNode(w)); }); }
    else pieces.push(n);
  });
  if (pieces.length < 3){ probe.remove(); return null; }
  var out = [], curB = b.cloneNode(false);
  probe.appendChild(curB);
  pieces.forEach(function(pc){
    curB.appendChild(pc);
    if (probe.scrollHeight > probe.clientHeight + 1 && curB.childNodes.length > 1){
      curB.removeChild(pc);
      out.push(curB);
      curB = b.cloneNode(false);
      curB.className = (b.className ? b.className+" " : "") + "continued";
      while (probe.firstChild) probe.removeChild(probe.firstChild); probe.appendChild(curB);
      if (!(pc.nodeType===3 && !pc.textContent.trim())) curB.appendChild(pc);
    }
  });
  if (curB.childNodes.length) out.push(curB);
  probe.remove();
  return out.length > 1 ? out : null;
}
function relayout(blocks, mode, key){
  var all = [];
  if (PAGER) PAGER.pages.forEach(function(p){ blocksOf(p).forEach(function(b){ all.push(b); }); });
  var frag = all.length ? all : blocks;
  buildPages(frag, mode, key);
}
function fits(pg, H){
  if (pg.scrollHeight > pg.clientHeight + 1) return false;
  var kids = pg.children; if (!kids.length) return true;
  var last = kids[kids.length-1], r = last.getBoundingClientRect(), pr = pg.getBoundingClientRect();
  var mb = parseFloat(getComputedStyle(last).marginBottom) || 0;
  return r.bottom + mb <= pr.bottom - (parseFloat(getComputedStyle(pg).paddingBottom)||0) + 1;
}
function markTall(pg, b, H){
  // One block taller than a screen (a big table, long list or paragraph): that page may scroll inside itself.
  pg.classList.add("pg-tall");
}
function showPage(i, animate, offset){
  var P = PAGER; if (!P) return;
  i = Math.max(0, Math.min(P.pages.length-1, i));
  P.index = i; pageMemory[P.key] = i;
  var x = -i * P.W + (offset||0);
  P.track.style.transition = animate ? "transform .28s cubic-bezier(.22,.61,.36,1)" : "none";
  P.track.style.transform = "translate3d("+x+"px,0,0)";
  var ind = document.getElementById("pind");
  if (ind) ind.textContent = P.pages.length > 1 ? "Page "+(i+1)+" of "+P.pages.length : "Page 1 of 1";
  var pv = document.getElementById("pprev"), nx = document.getElementById("pnext");
  if (pv) pv.disabled = i === 0;
  if (nx) nx.disabled = i >= P.pages.length-1;
  var bar = document.getElementById("pbar");
  if (bar) bar.classList.toggle("single", P.pages.length <= 1);
  P.pages.forEach(function(p, k){ p.setAttribute("aria-hidden", k===i ? "false" : "true"); });
}
function pagerGo(d){ if (!PAGER) return; var t = PAGER.index + d; if (t < 0 || t >= PAGER.pages.length) { showPage(PAGER.index, true); return; } showPage(t, true); }
function pagerToEl(el){
  if (!PAGER || !el) return;
  for (var k=0;k<PAGER.pages.length;k++) if (PAGER.pages[k].contains(el)) { showPage(k, true); return; }
}
var pagerWired = false;
function wirePager(){
  var pv = document.getElementById("pprev"), nx = document.getElementById("pnext");
  if (pv) pv.onclick = function(){ pagerGo(-1); };
  if (nx) nx.onclick = function(){ pagerGo(1); };
  if (pagerWired) return;
  pagerWired = true;
  document.addEventListener("keydown", function(e){
    if (!PAGER || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT|AUDIO|VIDEO)$/.test(t.tagName)) return;
    if (e.key === "ArrowRight"){ e.preventDefault(); pagerGo(1); }
    else if (e.key === "ArrowLeft"){ e.preventDefault(); pagerGo(-1); }
  });
  // Finger flip: the page follows the finger, then snaps.
  var sx=0, sy=0, st=0, dx=0, active=false, horiz=false, pid=null, lastX=0, lastT=0, vx=0, suppressClick=false;
  function inScroller(el){
    while (el && el !== main){
      if (el.classList && (el.classList.contains("chips") || el.classList.contains("tablewrap"))) {
        if (el.scrollWidth > el.clientWidth + 2) return true;
      }
      if (el.tagName === "AUDIO" || el.tagName === "VIDEO" || el.tagName === "INPUT") return true;
      el = el.parentNode;
    }
    return false;
  }
  main.addEventListener("pointerdown", function(e){
    if (!PAGER || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (!PAGER.view.contains(e.target) || inScroller(e.target)) return;
    active = true; horiz = false; pid = e.pointerId;
    sx = lastX = e.clientX; sy = e.clientY; st = lastT = Date.now(); dx = 0; vx = 0;
  });
  main.addEventListener("pointermove", function(e){
    if (!active || e.pointerId !== pid) return;
    dx = e.clientX - sx; var dy = e.clientY - sy;
    if (!horiz){
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) <= Math.abs(dy)){ active = false; return; } // vertical gesture inside a tall page
      horiz = true;
      try{ main.setPointerCapture(pid); }catch(err){}
      PAGER.track.style.transition = "none";
    }
    var now = Date.now(); if (now > lastT){ vx = (e.clientX - lastX)/(now - lastT); lastX = e.clientX; lastT = now; }
    var off = dx;
    if ((PAGER.index === 0 && dx > 0) || (PAGER.index === PAGER.pages.length-1 && dx < 0)) off = dx * 0.3; // rubber band at the ends
    PAGER.track.style.transform = "translate3d("+(-PAGER.index*PAGER.W + off)+"px,0,0)";
    if (e.cancelable) e.preventDefault();
  });
  function end(e){
    if (!active || (e && e.pointerId !== pid)) return;
    active = false;
    if (!horiz) return;
    horiz = false; suppressClick = true; setTimeout(function(){ suppressClick = false; }, 350);
    var th = Math.min(90, PAGER.W * 0.2);
    var dt = Date.now() - lastT;
    if (dt > 120) vx = 0;
    if (dx < -th || (vx < -0.45 && dx < -20)) pagerGo(1);
    else if (dx > th || (vx > 0.45 && dx > 20)) pagerGo(-1);
    else showPage(PAGER.index, true);
  }
  main.addEventListener("pointerup", end);
  main.addEventListener("pointercancel", function(e){ if (active && horiz){ active=false; horiz=false; showPage(PAGER.index, true); } else active = false; });
  main.addEventListener("click", function(e){ if (suppressClick){ e.preventDefault(); e.stopPropagation(); } }, true);
  main.addEventListener("dragstart", function(e){ if (horiz) e.preventDefault(); });
  var rt;
  window.addEventListener("resize", function(){ clearTimeout(rt); rt = setTimeout(function(){ if (PAGER && PAGER.rebuild) PAGER.rebuild(); }, 150); });
}
function blocksOf(container){
  var out = [];
  Array.prototype.slice.call(container.childNodes).forEach(function(n){
    if (n.nodeType === 3 && !n.textContent.trim()) return;
    if (n.nodeType === 3){ var p = document.createElement("p"); p.textContent = n.textContent; out.push(p); return; }
    out.push(n);
  });
  return out;
}
/* Start a paged view. collect() returns {blocks, mode} from a staging element. */
function startPager(topHtml, stageHtml, mode, collect){
  var key = pageKey();
  main.innerHTML = pagerShell(topHtml, key);
  var stage = document.createElement("div");
  stage.className = "stage"; stage.innerHTML = stageHtml;
  main.appendChild(stage);
  var blocks = collect ? collect(stage) : blocksOf(stage);
  var rebuild = function(){
    // gather blocks back in order from current pages plus nothing else
    var all = [];
    if (PAGER) PAGER.pages.forEach(function(p){ blocksOf(p).forEach(function(b){ all.push(b); }); });
    buildPages(all.length ? all : blocks, mode, key);
    if (PAGER) PAGER.rebuild = rebuild;
  };
  buildPages(blocks, mode, key);
  if (PAGER) PAGER.rebuild = rebuild;
  stage.remove();
  return blocks;
}

/* ---------- Cards ---------- */
function typeBadges(it){ return '<span class="badges">'+(it.types||[]).map(function(t){ return '<span class="badge" title="'+t+'">'+TYPE_ICON[t]+"</span>"; }).join("")+"</span>"; }
function card(it, snip){
  return '<a class="card" href="'+itemHash(it.id)+'"><div class="t">'+esc(it.title)+typeBadges(it)+'</div>'+
    '<div class="m">'+esc(shelfName(it.shelf))+(it.saved_at?" · Saved "+esc(fmtDay(it.saved_at)):"")+'</div>'+
    (snip?'<div class="sn">'+snip+"</div>":"")+"</a>";
}

/* ---------- Views ---------- */
function guideBtn(g){
  return '<a class="guide" href="#/guide/'+encodeURIComponent(g.id)+'"><span class="ico">'+esc(g.icon||"⭐")+'</span><span><span class="nm">'+esc(g.title)+'</span><br><span class="sub">'+esc(g.sub||"Checklist")+"</span></span></a>";
}
function viewHome(){
  var stage = "";
  if ((L.guides||[]).length){
    stage += '<h2 class="pg-head">⭐ Your guides</h2>'+L.guides.map(guideBtn).join("");
  }
  stage += '<h2 class="pg-head">Shelves <span class="muted small">('+L.items.length+" items)</span></h2>"+L.shelves.map(function(s){
    return '<a class="shelf'+(s.count?"":" empty")+'" href="#/shelf/'+encodeURIComponent(s.id)+'"><span class="ico">'+(SHELF_ICONS[s.id]||"🗂️")+'</span><span><span class="nm">'+esc(s.name)+'</span><br><span class="ct">'+s.count+(s.count===1?" item":" items")+"</span></span></a>";
  }).join("");
  stage += '<a class="shelf browse" href="#/all"><span class="ico">🔎</span><span><span class="nm">Browse all items</span><br><span class="ct">'+L.items.length+' items</span></span></a>';
  var recent = L.items.slice().filter(function(i){return i.saved_at;}).sort(function(a,b){ return a.saved_at<b.saved_at?1:-1; }).slice(0,6);
  if (recent.length) stage += '<h2 class="pg-head">Recently saved</h2>'+recent.map(function(i){return card(i);}).join("");
  startPager("", stage, "home");
}

var filters = {shelf:"", type:""};
function viewList(opts){
  var shelf = opts.shelf || "";
  var q = qEl.value.trim();
  var h = '<div class="lhead"><a class="btn" href="#/">← Home</a><h1>'+esc(opts.title)+'</h1><span class="lcount" id="lcount"></span></div>';
  var chips = '<div class="chips" id="chips">';
  if (!shelf){
    chips += '<button class="chip" data-shelf="" aria-pressed="'+(filters.shelf==="")+'"><span class="lbl">Shelf:</span>All</button>';
    L.shelves.forEach(function(s){ if(s.count) chips += '<button class="chip" data-shelf="'+esc(s.id)+'" aria-pressed="'+(filters.shelf===s.id)+'">'+esc(s.name)+" ("+s.count+")</button>"; });
  }
  chips += '</div><div class="chips" id="typechips">';
  chips += '<button class="chip" data-type="" aria-pressed="'+(filters.type==="")+'"><span class="lbl">Type:</span>All</button>';
  ["text","images","audio","pdf"].forEach(function(t){ chips += '<button class="chip" data-type="'+t+'" aria-pressed="'+(filters.type===t)+'">'+TYPE_LABEL[t]+"</button>"; });
  chips += "</div>";
  var stage = "";
  var list = L.items.filter(function(it){
    if (shelf && it.shelf!==shelf) return false;
    if (!shelf && filters.shelf && it.shelf!==filters.shelf) return false;
    if (filters.type && (it.types||[]).indexOf(filters.type)<0) return false;
    return true;
  });
  var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
  var count = "";
  if (toks.length){
    var scored = [];
    list.forEach(function(it){
      var s = L.search[it.id] || "";
      var title = it.title.toLowerCase(), tags=(it.tags||[]).join(" ").toLowerCase(), notes=(it.notes||"").toLowerCase();
      var hay = title+" "+tags+" "+notes+" "+s.toLowerCase();
      if (!toks.every(function(k){ return hay.indexOf(k)>=0; })) return;
      var sc = 0;
      toks.forEach(function(k){ if(title.indexOf(k)>=0) sc+=10; if(tags.indexOf(k)>=0) sc+=4; if(notes.indexOf(k)>=0) sc+=2; sc += Math.min(5, hay.split(k).length-1); });
      scored.push({it:it, sc:sc, snip: snippet(s || it.notes || "", toks)});
    });
    scored.sort(function(a,b){ return b.sc-a.sc; });
    count = scored.length+" result"+(scored.length===1?"":"s")+' for “'+esc(q)+'”';
    stage = scored.map(function(x){return card(x.it, x.snip);}).join("") || '<p class="muted">No matches. Try another word or filter.</p>';
  } else {
    list.sort(function(a,b){ return (a.saved_at||"")<(b.saved_at||"")?1:-1; });
    count = list.length+" item"+(list.length===1?"":"s")+" · newest first";
    var gs = (shelf && !q) ? (L.guides||[]).filter(function(g){return g.shelf===shelf;}) : [];
    stage = gs.map(function(g){ return guideBtn(g).replace('class="guide"','class="guide card-guide"'); }).join("") + (list.map(function(i){return card(i);}).join("") || '<p>Nothing here yet.</p>');
  }
  startPager(h + chips, stage, "cards");
  var lc = document.getElementById("lcount"); if (lc) lc.innerHTML = count;
  main.querySelectorAll("[data-shelf]").forEach(function(b){ b.onclick=function(){ filters.shelf=b.getAttribute("data-shelf"); viewList(opts); }; });
  main.querySelectorAll("[data-type]").forEach(function(b){ b.onclick=function(){ filters.type=b.getAttribute("data-type"); viewList(opts); }; });
}
function snippet(text, toks){
  var low = text.toLowerCase(), p=-1;
  for (var k=0;k<toks.length && p<0;k++) p = low.indexOf(toks[k]);
  var start = Math.max(0, p-60), s = text.slice(start, start+200);
  s = esc((start>0?"…":"")+s+(start+200<text.length?"…":""));
  toks.forEach(function(t){ s = s.replace(new RegExp(t.replace(/[.*+?^$()|[\]\\{}]/g,"\\$&"),"gi"), function(m){ return "<mark>"+m+"</mark>"; }); });
  return s;
}

function itemContext(id){
  return {
    resolve: function(rel){ return mediaUrl(id, rel); },
    linkFile: function(u){
      var hash = u.indexOf("#")>0 ? u.slice(u.indexOf("#")) : "";
      var parts = u.split("#")[0].replace(/^\.\//,"");
      if (!parts) return "";
      return mediaUrl(id, parts) + hash;
    }
  };
}

function currentHash(){ return location.hash || "#/"; }

function viewItem(id, hash){
  var it = ITEMS[id];
  if (!it){ main.innerHTML = '<p class="back"><a class="btn" href="#/">← Home</a></p><h1>Item not found</h1><p>This item may have been moved.</p>'; return; }
  main.innerHTML = '<p class="back"><a class="btn" href="#/shelf/'+encodeURIComponent(it.shelf)+'">← '+esc(shelfName(it.shelf))+'</a> <a class="btn" href="#/">Home</a></p><div class="loading">Opening…</div>';
  loadItem(id, function(d){
    if (currentHash().split("#").slice(0,2).join("#") !== itemHash(id)) return;
    renderItem(it, d);
  });
}
function fileList(d, kind){ return (d.files && d.files[kind]) || []; }

function renderItem(it, d){
  var id = it.id;
  var top = '<div class="lhead"><a class="btn" href="#/shelf/'+encodeURIComponent(it.shelf)+'">← '+esc(shelfName(it.shelf))+'</a><a class="btn" href="#/">Home</a></div>';
  var h = '<div class="item-head"><h1>'+esc(it.title)+'</h1>';
  h += '<div class="meta">Shelf: <a href="#/shelf/'+encodeURIComponent(it.shelf)+'">'+esc(shelfName(it.shelf))+"</a>"+(it.saved_at?" · Saved "+esc(fmtDate(it.saved_at)):"")+"</div>";
  var src = safeUrl(it.source_url);
  if (src) h += '<div class="meta">Original source: <a href="'+esc(src)+'" target="_blank" rel="noopener">'+esc(src)+"</a></div>";
  else if (it.source_url) h += '<div class="meta">Original source: '+esc(it.source_url)+"</div>";
  if (it.notes) h += '<div class="notes">'+esc(it.notes)+"</div>";
  if ((it.tags||[]).length) h += '<div class="tags">'+it.tags.map(function(t){ return '<a class="tag" href="#/search" data-tag="'+esc(t)+'">'+esc(t)+"</a>"; }).join("")+"</div>";
  var learn = learningFor(it);
  var pdfs = fileList(d,"pdfs"), audio = fileList(d,"audio");
  h += '<div class="btnrow">';
  if (learn) h += '<a class="btn primary" href="#/learn/'+encodeURIComponent(learn)+'">🎓 Start learning</a>';
  if (pdfs.length) h += '<button class="btn" type="button" data-open="pdfs">📕 PDF'+(pdfs.length>1?"s ("+pdfs.length+")":"")+"</button>";
  if (audio.length) h += '<button class="btn" type="button" data-open="audio">🔊 Audio ('+audio.length+")</button>";
  h += "</div></div>";

  if (d.missing){ h += '<div class="section"><p>The saved text for this item could not be opened.</p></div>'; }

  if (audio.length){
    h += '<details class="files" id="audio"'+(audio.length<=3?" open":"")+'><summary>🔊 Audio ('+audio.length+")</summary>";
    audio.forEach(function(a){
      h += '<div class="audio-row"><div class="nm">'+esc(a.path)+(a.size?" · "+fmtSize(a.size):"")+'</div><audio controls preload="none" src="'+esc(mediaUrl(id,a.path))+'"></audio></div>';
    });
    h += "</details>";
  }
  if (pdfs.length){
    h += '<details class="files" id="pdfs" open><summary>📕 PDF'+(pdfs.length>1?"s ("+pdfs.length+")":"")+"</summary>";
    pdfs.forEach(function(p){
      h += '<div class="pdfrow">📕 <a href="'+esc(mediaUrl(id,p.path))+'" target="_blank" rel="noopener">'+esc(p.path)+"</a> <span class=\"muted small\">"+fmtSize(p.size)+"</span></div>";
    });
    h += '<p class="muted small">Tap a PDF to open it.</p></details>';
  }
  var r = md(d.markdown || "", itemContext(id));
  var toc = r.heads.filter(function(x){ return x.lv===2; });
  if (toc.length >= 4 && toc.length <= 120){
    h += '<details class="files"><summary>Contents ('+toc.length+" sections)</summary><div class=\"toc\">"+toc.map(function(x){ return '<a href="#" data-goto="'+x.id+'">'+esc(x.text)+"</a>"; }).join("")+"</div></details>";
  }
  h += '<div class="reader">'+(r.html || '<p class="muted">No saved text.</p>')+"</div>";

  var imgs = fileList(d,"images");
  var inText = {};
  (d.markdown||"").replace(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g, function(m,u){ u=decodeSafe(u); inText[u.replace(/^\.\//,"")]=1; return m; });
  var extra = imgs.filter(function(x){ return !inText[x.path]; });
  if (extra.length){
    h += '<details class="files"'+(extra.length<=12?" open":"")+'><summary>🖼️ '+(imgs.length===extra.length?"Images":"More saved images")+" ("+extra.length+')</summary><div class="gallery">'+
      extra.map(function(x){ var u=mediaUrl(id,x.path); return '<a href="'+esc(u)+'" target="_blank" rel="noopener"><img loading="lazy" src="'+esc(u)+'" alt="'+esc(x.path)+'"></a>'; }).join("")+"</div></details>";
  }
  var others = fileList(d,"others");
  if (others.length){
    h += '<details class="files"><summary>📎 Other saved files ('+others.length+")</summary>"+others.map(function(o){
      return '<div class="pdfrow">📎 <a href="'+esc(mediaUrl(id,o.path))+'" target="_blank" rel="noopener">'+esc(o.path)+'</a> <span class="muted small">'+fmtSize(o.size)+"</span></div>"; }).join("")+"</details>";
  }
  if (d.license) h += '<p class="muted small">Rights note: '+esc(d.license)+"</p>";
  startPager(top, h, "flow", function(stage){
    var out = [];
    cleanTables(stage);
    blocksOf(stage).forEach(function(n){
      if (n.classList && n.classList.contains("reader")) blocksOf(n).forEach(function(c){ out.push(c); });
      else out.push(n);
    });
    return out;
  });
  main.querySelectorAll("[data-tag]").forEach(function(a){ a.onclick=function(e){ e.preventDefault(); qEl.value=a.getAttribute("data-tag"); filters.shelf=""; filters.type=""; qClear.hidden=false; location.hash="#/search"; }; });
  main.querySelectorAll("[data-goto]").forEach(function(a){ a.onclick=function(e){ e.preventDefault(); var t=document.getElementById(a.getAttribute("data-goto")); pagerToEl(t); }; });
  main.querySelectorAll(".reader img, .gallery img").forEach(function(im){ im.onerror = function(){ var sp=document.createElement("span"); sp.className="ext-img"; sp.textContent="🖼️ "+(im.alt || "picture")+" (not saved)"; var a=im.parentNode; if(a && a.tagName==="A") a.parentNode.replaceChild(sp,a); else im.parentNode.replaceChild(sp, im); }; if (im.complete && im.naturalWidth===0 && im.getAttribute("src")) im.onerror(); });
  main.querySelectorAll("[data-open]").forEach(function(b){ b.onclick=function(){ var t=document.getElementById(b.getAttribute("data-open")); if(t){ t.open=true; pagerToEl(t); } }; });
}

function learningFor(it){
  var gs = (L.guides||[]).filter(function(g){ return g.learn && g.shelf===it.shelf; });
  var hay = it.title+" "+(it.tags||[]).join(" ")+" "+it.id;
  for (var k=0;k<gs.length;k++) if (gs[k].match && new RegExp(gs[k].match,"i").test(hay)) return gs[k].id;
  for (var j=0;j<gs.length;j++) if (!gs[j].match) return gs[j].id;
  return "";
}

/* Guides (checklists) */
var guideCache = {}, guideWait = {};
window.LIBRARY_GUIDE = function(g){ guideCache[g.id]=g; var cbs=guideWait[g.id]||[]; delete guideWait[g.id]; cbs.forEach(function(cb){cb(g);}); };
function loadGuide(id, cb){
  if (guideCache[id]) return cb(guideCache[id]);
  if (guideWait[id]) { guideWait[id].push(cb); return; }
  guideWait[id]=[cb];
  var s=document.createElement("script"); s.src="data/guides/"+encodeURIComponent(id)+".js";
  s.onerror=function(){ window.LIBRARY_GUIDE({id:id, missing:true}); };
  document.head.appendChild(s);
}
function resolveRef(shelf, ref){
  ref = String(ref||"").trim().replace(/^(?:\u2026|\.\.\.)/, "");
  if (!ref || ref.length < 6 || /\s/.test(ref)) return null;
  var cands = L.items.filter(function(i){ return !shelf || i.shelf===shelf; });
  var folder = function(i){ return i.id.split("/")[1]||""; };
  var exact = cands.filter(function(i){ return folder(i)===ref; });
  if (exact.length) return exact[0];
  var part = cands.filter(function(i){ var f=folder(i); return f.indexOf(ref)>=0; });
  if (part.length===1) return part[0];
  if (part.length>1){ part.sort(function(a,b){return folder(a).length-folder(b).length;}); return part[0]; }
  return null;
}
function guideContext(g){
  return {
    resolve: function(rel){ return PREFIX + encPath((g.shelf ? g.shelf+"/" : "") + rel.replace(/^(\.\.?\/)+/,"")); },
    linkFile: function(u){
      var clean = u.split("#")[0].replace(/\/content\.md$/,"").replace(/\/$/,"");
      clean = clean.split("/").pop();
      var it = resolveRef(g.shelf, clean);
      return it ? itemHash(it.id) : "";
    }
  };
}
function linkifyRefs(html, g){
  return html.replace(/<code>([^<]+)<\/code>/g, function(m, code){
    var raw = code.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
    var it = resolveRef(g.shelf, raw);
    return it ? '<a href="'+itemHash(it.id)+'"><code>'+code+"</code></a>" : m;
  });
}
function viewGuide(id, learnMode){
  var g = GUIDES[id];
  if (!g){ main.innerHTML='<p class="back"><a class="btn" href="#/">← Home</a></p><h1>Guide not found</h1>'; return; }
  main.innerHTML = '<p class="back"><a class="btn" href="#/">← Home</a></p><div class="loading">Opening…</div>';
  loadGuide(id, function(gd){
    var top = '<div class="lhead"><a class="btn" href="#/">← Home</a>'+(g.shelf?'<a class="btn" href="#/shelf/'+encodeURIComponent(g.shelf)+'">'+esc(shelfName(g.shelf))+" shelf</a>":"")+"</div>";
    if (gd.missing){ main.innerHTML = top+"<p>This guide could not be opened.</p>"; return; }
    var h = "";
    var ctx = guideContext(g);
    if (learnMode){
      h += renderLearn(g, gd, ctx);
    } else {
      var r = md(gd.markdown||"", ctx);
      h += '<div class="btnrow">'+(g.learn?'<a class="btn primary" href="#/learn/'+encodeURIComponent(id)+'">🎓 Start learning</a>':"")+"</div>";
      h += '<div class="reader">'+linkifyRefs(r.html, g)+"</div>";
    }
    startPager(top, h, learnMode ? "cards" : "flow", function(stage){
      var out = [];
      blocksOf(stage).forEach(function(n){
        if (n.classList && n.classList.contains("reader")) blocksOf(n).forEach(function(c){ out.push(c); });
        else out.push(n);
      });
      return out;
    });
    wireLearn(id);
  });
}

/* Learning assist: follow the checklist in order and tick steps off (saved on this device). */
function renderLearn(g, gd, ctx){
  var lines = String(gd.markdown||"").split("\n");
  var steps = [], section = "";
  lines.forEach(function(ln){
    var hh = ln.match(/^##\s+(.*)$/); if (hh){ section = hh[1].replace(/[*_]/g,"").split(BT).join(""); return; }
    var m = ln.match(/^\s*(?:[-*]|\d+[.)])\s+(.*)$/);
    var body = null;
    if (m) body = m[1];
    else if (/^\|/.test(ln) && /✅|🟡/.test(ln) && !/^\|\s*-/.test(ln)) body = ln.replace(/^\||\|$/g,"").split("|").map(function(c){return c.trim();}).filter(Boolean).join(" — ");
    if (body && /✅|🟡/.test(body)) steps.push({section:section, text:body});
  });
  var key = "library-learn-"+g.id, done = {};
  try{ done = JSON.parse(localStorage.getItem(key)||"{}"); }catch(e){}
  var nDone = steps.filter(function(s,k){ return done[k]; }).length;
  var h = "<h1>🎓 "+esc(g.title.replace(/ checklist$/i,""))+" — learning path</h1>";
  h += '<p class="muted">Follow the steps in order. Tick a step when you finish it; your ticks stay on this device only.</p>';
  h += '<div class="prog"><span style="width:'+(steps.length?Math.round(100*nDone/steps.length):0)+'%"></span></div><p class="small muted" id="learnCount">'+nDone+" of "+steps.length+' steps done · <a href="#" id="learnReset">reset</a></p>';
  if (!steps.length) h += '<p>This guide has no step list yet. <a href="#/guide/'+encodeURIComponent(g.id)+'">Open the guide</a>.</p>';
  var last = null;
  steps.forEach(function(s,k){
    if (s.section !== last){ h += "<h2>"+esc(s.section)+"</h2>"; last = s.section; }
    var r = md(s.text, ctx);
    var inner = linkifyRefs(r.html.replace(/^<p>/,"").replace(/<\/p>\n?$/,""), g);
    h += '<div class="learn-step'+(done[k]?" done":"")+'"><input type="checkbox" data-step="'+k+'"'+(done[k]?" checked":"")+' aria-label="Step done"><div class="t">'+inner+"</div></div>";
  });
  h += '<div class="btnrow">'+(hasLearn(g.id)?'<a class="btn primary" href="#/learn/'+encodeURIComponent(g.id)+'">📓 Workbook, flashcards and quizzes</a>':"")+'<a class="btn" href="#/guide/'+encodeURIComponent(g.id)+'">Open the full checklist</a></div>';
  return h;
}
function wireLearn(id){
  var key = "library-learn-"+id;
  var boxes = main.querySelectorAll("[data-step]");
  if (!boxes.length) return;
  function save(){
    var done = {}; boxes.forEach(function(b){ if(b.checked) done[b.getAttribute("data-step")]=1; });
    try{ localStorage.setItem(key, JSON.stringify(done)); }catch(e){}
    var n = Object.keys(done).length;
    var bar = main.querySelector(".prog>span"); if (bar) bar.style.width = Math.round(100*n/boxes.length)+"%";
    var c = document.getElementById("learnCount"); if (c) c.innerHTML = n+" of "+boxes.length+' steps done · <a href="#" id="learnReset">reset</a>';
    boxes.forEach(function(b){ b.parentNode.classList.toggle("done", b.checked); });
    var rs = document.getElementById("learnReset"); if (rs) rs.onclick = reset;
  }
  function reset(e){ e.preventDefault(); boxes.forEach(function(b){ b.checked=false; }); save(); }
  boxes.forEach(function(b){ b.onchange = save; });
  var rs = document.getElementById("learnReset"); if (rs) rs.onclick = reset;
}


/* ---------- Learning: workbook pages, flashcards, quizzes and unit tests ---------- */
var learnCache = {}, learnWait = {};
function loadLearn(id, cb){
  if (learnCache[id]) return cb(learnCache[id]);
  if (learnWait[id]) { learnWait[id].push(cb); return; }
  learnWait[id] = [cb];
  var s = document.createElement("script"); s.src = "data/learn/"+encodeURIComponent(id)+".js";
  s.onerror = function(){ window.LIBRARY_LEARN({id:id, missing:true}); };
  document.head.appendChild(s);
}
window.LIBRARY_LEARN = function(d){ learnCache[d.id] = d; var w = learnWait[d.id]||[]; learnWait[d.id]=null; w.forEach(function(f){ f(d); }); };
function hasLearn(id){ return (L.learn||[]).indexOf(id) >= 0; }
function progKey(id){ return "library-practice-"+id; }
function getProg(id){ try{ return JSON.parse(localStorage.getItem(progKey(id))||"{}") || {}; }catch(e){ return {}; } }
function setProg(id, p){ try{ localStorage.setItem(progKey(id), JSON.stringify(p)); }catch(e){} }
function secProg(id, sid){ var p = getProg(id); p.s = p.s || {}; p.s[sid] = p.s[sid] || {}; return [p, p.s[sid]]; }
function normAns(s){
  s = String(s==null?"":s).normalize ? String(s).normalize("NFC") : String(s);
  return s.toLowerCase().replace(/[.,!?;:"'“”‘’¿¡।?]/g, "").replace(/\s+/g, " ").trim();
}
function isRight(val, answers){ var v = normAns(val); if (!v) return false; return (answers||[]).some(function(a){ return normAns(a) === v; }); }
function pct(a,b){ return b ? Math.round(100*a/b) : 0; }
function lh(id, title, back){
  return '<div class="lhead"><a class="btn" href="'+back+'">← Back</a><h1>'+esc(title)+'</h1></div>';
}
function scoreBadge(rec){
  if (!rec) return '<span class="lscore none">not taken yet</span>';
  return '<span class="lscore'+(rec.best >= 0.8*rec.total ? " good" : "")+'">best '+rec.best+' / '+rec.total+'</span>';
}
function viewLearnHub(id){
  var g = GUIDES[id] || {id:id, title:id};
  main.innerHTML = '<div class="loading">Opening…</div>';
  loadLearn(id, function(d){
    if (d.missing || !d.sections){ viewGuide(id, true); return; }
    var p = getProg(id); p.s = p.s || {};
    var stage = '<h1 class="lhub-title">🎓 '+esc(d.title)+' — learning</h1>';
    stage += '<a class="guide lpath" href="#/learn/'+encodeURIComponent(id)+'/path"><span class="ico">📋</span><span><span class="nm">Learning path</span><br><span class="sub">Follow the checklist steps and tick them off</span></span></a>';
    d.sections.forEach(function(s, k){
      var sp = p.s[s.id] || {};
      var wbDone = Object.keys(sp.wb||{}).length;
      stage += '<div class="lsec"><div class="lsec-h"><span class="lsec-n">Section '+(k+1)+'</span><span class="lsec-t">'+esc(s.title.replace(/^\S+\.\s*/, ""))+'</span></div>'+
        '<div class="lgrid">'+
        '<a class="lbtn" href="#/learn/'+encodeURIComponent(id)+'/'+s.id+'/workbook"><span class="ico">📓</span><span class="nm">Workbook</span><span class="sub">'+s.workbook.length+' pages'+(wbDone?' · '+wbDone+' checked':'')+'</span></a>'+
        '<a class="lbtn" href="#/learn/'+encodeURIComponent(id)+'/'+s.id+'/cards"><span class="ico">🃏</span><span class="nm">Flashcards</span><span class="sub">'+s.cards.length+' cards'+(sp.cards?' · '+sp.cards.known+' known':'')+'</span></a>'+
        '<a class="lbtn" href="#/learn/'+encodeURIComponent(id)+'/'+s.id+'/quiz"><span class="ico">✏️</span><span class="nm">Quiz</span><span class="sub">'+s.quiz.length+' questions · '+scoreBadge(sp.quiz)+'</span></a>'+
        '<a class="lbtn ltest" href="#/learn/'+encodeURIComponent(id)+'/'+s.id+'/test"><span class="ico">📝</span><span class="nm">Unit test</span><span class="sub">'+s.test.length+' questions · '+scoreBadge(sp.test)+'</span></a>'+
        '</div></div>';
    });
    stage += '<div class="btnrow"><a class="btn" href="#/guide/'+encodeURIComponent(id)+'">Open the full checklist</a><a class="btn" href="#/">Home</a></div>';
    if (d.note) stage += '<p class="small muted">'+esc(d.note)+'</p>';
    var top = '<div class="lhead"><a class="btn" href="#/">← Home</a><h1>'+esc(g.title.replace(/ checklist$/i,""))+'</h1></div>';
    startPager(top, stage, "learn");
  });
}
function learnSection(d, sid){ for (var i=0;i<d.sections.length;i++) if (d.sections[i].id===sid) return d.sections[i]; return null; }
function wbHeader(s, k, n, label){
  return '<div class="wb-top"><span class="wb-name">'+esc(label)+'</span><span class="wb-no">'+esc(s.title)+'</span></div>';
}
function renderWbPage(s, pg, k, n, lang){
  var h = '<div class="wb" lang="'+esc(lang||"")+'">'+wbHeader(s, k, n, "Workbook · page "+(k+1)+" of "+n);
  h += '<h2 class="wb-title">'+esc(pg.title||"")+'</h2>';
  if (pg.intro) h += '<p class="wb-intro">'+esc(pg.intro)+'</p>';
  if (pg.kind === "script"){
    h += '<div class="wb-letters">'+pg.letters.map(function(L2, i){
      return '<div class="wl"><div class="wl-ch">'+esc(L2.ch)+'</div><div class="wl-rr">'+esc(L2.rr)+'</div>'+(L2.name?'<div class="wl-name">'+esc(L2.name)+'</div>':'')+'<div class="wl-copy" aria-hidden="true"><span></span><span></span><span></span></div></div>';
    }).join("")+'</div>';
    h += '<label class="wb-practiced"><input type="checkbox" data-practiced> I practiced writing these letters</label>';
  } else if (pg.kind === "match"){
    var right = pg.pairs.map(function(pr, i){ return {t: pr[1], i: i}; });
    var shift = (k % (right.length-1)) + 1; right = right.slice(shift).concat(right.slice(0, shift));
    if (right.every(function(r, j){ return r.i === j; })) right.reverse();
    h += '<p class="wb-intro">Tap a word on the left, then tap its match on the right.</p><div class="wb-match"><div class="wm-col">'+
      pg.pairs.map(function(pr, i){ return '<button type="button" class="wm" data-side="l" data-i="'+i+'"><span class="wm-n">'+(i+1)+'</span> '+esc(pr[0])+'</button>'; }).join("")+
      '</div><div class="wm-col">'+right.map(function(r, j){ return '<button type="button" class="wm" data-side="r" data-i="'+r.i+'"><span class="wm-l">'+String.fromCharCode(65+j)+'</span> '+esc(r.t)+'</button>'; }).join("")+'</div></div>';
  } else {
    var items = pg.items || [];
    h += '<div class="wb-items">'+items.map(function(it, i){
      var q = esc(it.q);
      var blank = '<input class="wb-in" type="text" data-i="'+i+'" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Answer '+(i+1)+'">';
      if (q.indexOf("___") >= 0) q = q.replace("___", blank); else q = q + " " + blank;
      return '<div class="wb-li"><span class="wb-num">'+(i+1)+'.</span><span class="wb-q">'+q+'</span><span class="wb-fb" data-fb="'+i+'"></span></div>';
    }).join("")+'</div>';
  }
  h += '<div class="wb-actions">'+(pg.kind==="script"?'':'<button type="button" class="btn primary wb-check">Check my answers</button>')+'<span class="wb-score" aria-live="polite"></span></div>';
  h += '</div>';
  return h;
}
function viewWorkbook(id, sid){
  loadLearn(id, function(d){
    var s = d.sections && learnSection(d, sid); if (!s){ viewLearnHub(id); return; }
    var hub = "#/learn/"+encodeURIComponent(id);
    var stage = s.workbook.map(function(pg, k){ return renderWbPage(s, pg, k, s.workbook.length, d.lang); }).join("");
    startPager(lh(id, "📓 Workbook", hub), stage, "sheet");
    var pp = secProg(id, sid), sp = pp[1]; sp.wb = sp.wb || {};
    Array.prototype.forEach.call(main.querySelectorAll(".wb"), function(wb, k){
      var pg = s.workbook[k];
      var scoreEl = wb.querySelector(".wb-score");
      if (pg.kind === "script"){
        var cb = wb.querySelector("[data-practiced]");
        cb.checked = !!(sp.wb[k] && sp.wb[k].practiced);
        cb.onchange = function(){ var q = secProg(id, sid); q[1].wb = q[1].wb || {}; q[1].wb[k] = {practiced: cb.checked}; setProg(id, q[0]); };
        return;
      }
      var btn = wb.querySelector(".wb-check");
      btn.onclick = function(){
        var right = 0, total = 0;
        if (pg.kind === "match"){
          total = pg.pairs.length;
          pg.pairs.forEach(function(pr, i){
            var lb = wb.querySelector('.wm[data-side="l"][data-i="'+i+'"]');
            var chosen = lb.getAttribute("data-pick");
            var ok = chosen !== null && Number(chosen) === i;
            if (ok) right++;
            lb.classList.remove("ok","bad"); lb.classList.add(ok ? "ok" : "bad");
            var mk = lb.querySelector(".wm-fb"); if (mk) mk.remove();
            var f = document.createElement("span"); f.className = "wm-fb";
            f.textContent = ok ? " ✓" : " ✗ "+pr[1];
            lb.appendChild(f);
          });
        } else {
          total = pg.items.length;
          pg.items.forEach(function(it, i){
            var inp = wb.querySelector('.wb-in[data-i="'+i+'"]');
            var ok = isRight(inp.value, it.a);
            if (ok) right++;
            inp.classList.remove("ok","bad"); inp.classList.add(ok ? "ok" : "bad");
            var fb = wb.querySelector('[data-fb="'+i+'"]');
            fb.className = "wb-fb "+(ok ? "ok" : "bad");
            fb.textContent = ok ? "✓ Correct" : "✗ Answer: "+it.a[0];
          });
        }
        scoreEl.innerHTML = '<span class="lscore'+(right===total?" good":"")+'">'+right+' / '+total+' right</span>';
        var q = secProg(id, sid); q[1].wb = q[1].wb || {};
        var prev = q[1].wb[k]; if (!prev || right >= (prev.score||0)) q[1].wb[k] = {score: right, total: total};
        setProg(id, q[0]);
      };
      wb.addEventListener("keydown", function(e){ if (e.key === "Enter" && e.target.classList.contains("wb-in")){ e.preventDefault(); btn.click(); } });
    });
    // matching taps
    var sel = null;
    main.addEventListener("click", function(e){
      var b = e.target.closest ? e.target.closest(".wm") : null; if (!b) return;
      var wb = b.closest(".wb");
      if (b.getAttribute("data-side") === "l"){
        wb.querySelectorAll('.wm[data-side="l"]').forEach(function(x){ x.classList.remove("sel"); });
        sel = b; b.classList.add("sel"); return;
      }
      if (!sel || sel.closest(".wb") !== wb){
        // tapping right first: pick an unmatched left? just highlight
        return;
      }
      var i = b.getAttribute("data-i");
      wb.querySelectorAll('.wm[data-side="l"]').forEach(function(x){ if (x !== sel && x.getAttribute("data-pick") === i){ x.removeAttribute("data-pick"); var t=x.querySelector(".wm-pick"); if (t) t.remove(); } });
      sel.setAttribute("data-pick", i);
      var old = sel.querySelector(".wm-pick"); if (old) old.remove();
      var tag = document.createElement("span"); tag.className = "wm-pick"; tag.textContent = " → "+b.querySelector(".wm-l").textContent; sel.appendChild(tag);
      sel.classList.remove("sel"); sel.classList.add("picked"); sel = null;
    });
  });
}
function viewCards(id, sid){
  loadLearn(id, function(d){
    var s = d.sections && learnSection(d, sid); if (!s){ viewLearnHub(id); return; }
    var hub = "#/learn/"+encodeURIComponent(id);
    var pp = secProg(id, sid), known = (pp[1].cards && pp[1].cards.map) || {};
    var stage = s.cards.map(function(c, k){
      return '<div class="fc-wrap" data-k="'+k+'"><div class="fc-head">Flashcards · '+esc(s.title)+' · card '+(k+1)+' of '+s.cards.length+'</div>'+
        '<button type="button" class="fc" aria-label="Flashcard. Tap to flip."><span class="fc-in"><span class="fc-face fc-front" lang="'+esc(d.lang||"")+'"><span class="fc-lbl">Front</span><span class="fc-txt">'+esc(c[0])+'</span><span class="fc-hint">Tap to flip</span></span>'+
        '<span class="fc-face fc-back"><span class="fc-lbl">Back</span><span class="fc-txt">'+esc(c[1])+'</span><span class="fc-hint">Tap to flip back</span></span></span></button>'+
        '<div class="fc-actions"><button type="button" class="btn fc-again'+(known[k]===0?" on":"")+'">↻ Again</button><button type="button" class="btn primary fc-know'+(known[k]===1?" on":"")+'">✓ I know it</button></div>'+
        '<p class="fc-count small muted"></p></div>';
    }).join("") + '<div class="fc-wrap fc-end"><h2>End of the flashcards</h2><p class="fc-sum"></p><div class="btnrow"><a class="btn primary" href="#/learn/'+encodeURIComponent(id)+'/'+sid+'/quiz">Take the quiz ✏️</a><a class="btn" href="'+hub+'">Back to learning</a></div></div>';
    startPager(lh(id, "🃏 Flashcards", hub), stage, "sheet");
    function refresh(){
      var q = secProg(id, sid)[1]; var m = (q.cards && q.cards.map) || {};
      var kn = Object.keys(m).filter(function(x){ return m[x]===1; }).length;
      main.querySelectorAll(".fc-count").forEach(function(el){ el.textContent = kn+" of "+s.cards.length+" marked “I know it”"; });
      var sm = main.querySelector(".fc-sum"); if (sm) sm.textContent = "You marked "+kn+" of "+s.cards.length+" cards as known.";
    }
    main.querySelectorAll(".fc").forEach(function(b){ b.onclick = function(){ b.classList.toggle("flipped"); }; });
    main.querySelectorAll(".fc-wrap[data-k]").forEach(function(w){
      var k = w.getAttribute("data-k");
      function mark(v){ var q = secProg(id, sid); q[1].cards = q[1].cards || {map:{}}; q[1].cards.map = q[1].cards.map || {}; q[1].cards.map[k] = v;
        q[1].cards.known = Object.keys(q[1].cards.map).filter(function(x){ return q[1].cards.map[x]===1; }).length; setProg(id, q[0]);
        w.querySelector(".fc-again").classList.toggle("on", v===0); w.querySelector(".fc-know").classList.toggle("on", v===1); refresh(); pagerGo(1); }
      w.querySelector(".fc-again").onclick = function(){ mark(0); };
      w.querySelector(".fc-know").onclick = function(){ mark(1); };
    });
    refresh();
  });
}
function renderQuestion(q, k, n, label, lang){
  var h = '<div class="qz" data-k="'+k+'" lang="'+esc(lang||"")+'"><div class="wb-top"><span class="wb-name">'+esc(label)+'</span><span class="wb-no">Question '+(k+1)+' of '+n+'</span></div>';
  h += '<p class="qz-q">'+esc(q.q)+'</p>';
  if (q.type === "mc"){
    h += '<div class="qz-choices">'+q.choices.map(function(c, i){ return '<button type="button" class="qz-c" data-i="'+i+'"><span class="qz-l">'+String.fromCharCode(65+i)+'</span> '+esc(c)+'</button>'; }).join("")+'</div>';
  } else {
    h += '<input class="wb-in qz-in" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer" aria-label="Your answer">';
  }
  h += '<div class="wb-actions"><button type="button" class="btn primary qz-check">Check</button><span class="qz-fb" aria-live="polite"></span></div></div>';
  return h;
}
function viewQuiz(id, sid, kind){
  loadLearn(id, function(d){
    var s = d.sections && learnSection(d, sid); if (!s){ viewLearnHub(id); return; }
    var qs = kind === "test" ? s.test : s.quiz;
    var label = kind === "test" ? "📝 Unit test" : "✏️ Quiz";
    var hub = "#/learn/"+encodeURIComponent(id);
    var answers = qs.map(function(){ return null; });
    var stage = qs.map(function(q, k){ return renderQuestion(q, k, qs.length, label+" · "+s.title, d.lang); }).join("");
    var pp = secProg(id, sid)[1]; var prev = pp[kind];
    stage += '<div class="qz qz-result"><h2>'+esc(label)+' result</h2><p class="muted">'+esc(s.title)+'</p><div class="qz-big" id="qzBig">—</div><p id="qzMsg"></p>'+
      '<ul class="qz-review" id="qzReview"></ul>'+(prev?'<p class="small muted">Best so far: '+prev.best+' / '+prev.total+'</p>':'')+
      '<div class="btnrow"><button type="button" class="btn primary" id="qzRetry">Try again</button><a class="btn" href="'+hub+'">Back to learning</a></div></div>';
    startPager(lh(id, label, hub), stage, "sheet");
    var saved = false;
    function grade(box, k){
      var q = qs[k];
      if (answers[k] !== null) return;
      var ok;
      if (q.type === "mc"){
        var pick = box.querySelector(".qz-c.sel"); if (!pick) { box.querySelector(".qz-fb").textContent = "Pick an answer first."; return; }
        var i = Number(pick.getAttribute("data-i")); ok = i === q.a; answers[k] = {ok: ok, given: q.choices[i]};
        box.querySelectorAll(".qz-c").forEach(function(c, j){ c.disabled = true; if (j === q.a) c.classList.add("ok"); else if (j === i) c.classList.add("bad"); });
      } else {
        var inp = box.querySelector(".qz-in"); if (!inp.value.trim()) { box.querySelector(".qz-fb").textContent = "Type an answer first."; return; }
        ok = isRight(inp.value, q.a); answers[k] = {ok: ok, given: inp.value};
        inp.disabled = true; inp.classList.add(ok ? "ok" : "bad");
      }
      var fb = box.querySelector(".qz-fb");
      fb.className = "qz-fb "+(ok ? "ok" : "bad");
      fb.textContent = ok ? "✓ Correct!" : "✗ Not quite. Answer: "+(q.type === "mc" ? q.choices[q.a] : q.a[0]);
      box.querySelector(".qz-check").textContent = "Next ▶";
      finishIfDone();
    }
    function finishIfDone(){
      if (saved || answers.some(function(a){ return a === null; })) return;
      saved = true;
      var right = answers.filter(function(a){ return a.ok; }).length, total = qs.length;
      var qp = secProg(id, sid); qp[1][kind] = qp[1][kind] || {best: 0, total: total, tries: 0};
      var rec = qp[1][kind]; rec.tries = (rec.tries||0) + 1; rec.last = right; rec.total = total; if (right > (rec.best||0)) rec.best = right;
      setProg(id, qp[0]);
      var big = document.getElementById("qzBig"); if (big){ big.textContent = right+" / "+total; big.className = "qz-big "+(right >= 0.8*total ? "good" : "low"); }
      var msg = document.getElementById("qzMsg"); if (msg) msg.textContent = pct(right,total)+"% · "+(right === total ? "Perfect! 🎉" : right >= 0.8*total ? "Great job!" : "Keep practicing — try the workbook and flashcards again.");
      var rv = document.getElementById("qzReview");
      if (rv) rv.innerHTML = qs.map(function(q, k){ var a = answers[k]; return '<li class="'+(a.ok?"ok":"bad")+'">'+(a.ok?"✓":"✗")+' '+esc(q.q)+(a.ok?"":' <span class="muted">— you: '+esc(a.given)+'; answer: '+esc(q.type==="mc"?q.choices[q.a]:q.a[0])+'</span>')+'</li>'; }).join("");
    }
    main.querySelectorAll(".qz[data-k]").forEach(function(box){
      var k = Number(box.getAttribute("data-k"));
      box.querySelectorAll(".qz-c").forEach(function(c){ c.onclick = function(){ if (answers[k] !== null) return; box.querySelectorAll(".qz-c").forEach(function(x){ x.classList.remove("sel"); }); c.classList.add("sel"); box.querySelector(".qz-fb").textContent = ""; }; });
      var chk = box.querySelector(".qz-check");
      chk.onclick = function(){ if (answers[k] !== null){ pagerGo(1); return; } grade(box, k); };
      box.addEventListener("keydown", function(e){ if (e.key === "Enter" && e.target.classList.contains("qz-in")){ e.preventDefault(); chk.click(); } });
    });
    var rt = document.getElementById("qzRetry"); if (rt) rt.onclick = function(){ pageMemory[pageKey()] = 0; route(); };
  });
}

/* ---------- Router ---------- */
var lastView = null;
function route(){
  var hsh = currentHash();
  var parts = hsh.replace(/^#\/?/,"").split("/").map(function(p){ try{return decodeURIComponent(p);}catch(e){return p;} });
  var view = parts[0] || "";
  var vk = view + "/" + (parts[1]||"");
  if (vk !== lastView) { filters.shelf = ""; filters.type = ""; lastView = vk; }
  qClear.hidden = !qEl.value;
  if (view === "shelf" && parts[1]) viewList({shelf:parts[1], title:(SHELF_ICONS[parts[1]]||"")+" "+shelfName(parts[1])});
  else if (view === "search" || view === "all") viewList({shelf:"", title:"🔎 "+(qEl.value.trim()?"Search":"All items")});
  else if (view === "item" && parts[1]) viewItem(parts.slice(1).join("/"));
  else if (view === "guide" && parts[1]) viewGuide(parts[1], false);
  else if (view === "learn" && parts[1]){
    if (parts[2] === "path" || !hasLearn(parts[1])) viewGuide(parts[1], true);
    else if (parts[2] && parts[3] === "workbook") viewWorkbook(parts[1], parts[2]);
    else if (parts[2] && parts[3] === "cards") viewCards(parts[1], parts[2]);
    else if (parts[2] && (parts[3] === "quiz" || parts[3] === "test")) viewQuiz(parts[1], parts[2], parts[3]);
    else viewLearnHub(parts[1]);
  }
  else viewHome();
  document.title = (L.title || "My Library");
  window.scrollTo(0,0);
}
window.addEventListener("hashchange", route);

var tmr;
qEl.addEventListener("input", function(){
  clearTimeout(tmr);
  tmr = setTimeout(function(){
    qClear.hidden = !qEl.value;
    var hsh = currentHash();
    if (qEl.value.trim() && !/^#\/(search|all|shelf)/.test(hsh)) { location.hash = "#/search"; return; }
    if (!qEl.value.trim() && /^#\/search/.test(hsh)) { location.hash = "#/all"; return; }
    route();
  }, 80);
});
qEl.addEventListener("keydown", function(e){ if(e.key==="Enter"){ qEl.blur(); } });
qClear.onclick = function(){ qEl.value=""; qClear.hidden=true; if(/^#\/search/.test(currentHash())) location.hash="#/all"; else route(); qEl.focus(); };

if (L.demo){ var b=document.getElementById("demoBanner"); b.hidden=false; b.textContent = L.demo_note || "Demo: sample items only."; }
document.getElementById("footNote").textContent = (L.demo ? "Demo library · " : "Private library · ") + L.items.length + " items · built " + fmtDate(L.generated_at);
if (L.title) document.querySelector(".brand span").textContent = L.title;
route();
})();
