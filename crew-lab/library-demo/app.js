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
  var h = "";
  if ((L.guides||[]).length){
    h += '<h2>⭐ Your guides</h2><div class="guides">'+L.guides.map(guideBtn).join("")+"</div>";
  }
  h += '<h2>Shelves <span class="muted small">('+L.items.length+" items)</span></h2><div class=\"grid\">"+L.shelves.map(function(s){
    return '<a class="shelf'+(s.count?"":" empty")+'" href="#/shelf/'+encodeURIComponent(s.id)+'"><span class="ico">'+(SHELF_ICONS[s.id]||"🗂️")+'</span><span><span class="nm">'+esc(s.name)+'</span><br><span class="ct">'+s.count+(s.count===1?" item":" items")+"</span></span></a>";
  }).join("")+"</div>";
  h += '<p class="btnrow"><a class="btn" href="#/all">Browse all items</a></p>';
  var recent = L.items.slice().filter(function(i){return i.saved_at;}).sort(function(a,b){ return a.saved_at<b.saved_at?1:-1; }).slice(0,6);
  if (recent.length) h += '<h2>Recently saved</h2><div class="list">'+recent.map(function(i){return card(i);}).join("")+"</div>";
  main.innerHTML = h;
}

var filters = {shelf:"", type:""};
function viewList(opts){
  var shelf = opts.shelf || "";
  var q = qEl.value.trim();
  var h = '<p class="back"><a class="btn" href="#/">← Home</a></p>';
  h += "<h1>"+esc(opts.title)+"</h1>";
  if (shelf && SHELVES[shelf] && SHELVES[shelf].description && !q) h += '<p class="muted">'+esc(SHELVES[shelf].description)+"</p>";
  if (shelf && !q){
    var gs=(L.guides||[]).filter(function(g){return g.shelf===shelf;});
    if (gs.length) h += '<div class="guides">'+gs.map(guideBtn).join("")+"</div>";
  }
  var chips = '<div class="chips" id="chips">';
  if (!shelf){
    chips += '<button class="chip" data-shelf="" aria-pressed="'+(filters.shelf==="")+'"><span class="lbl">Shelf:</span>All</button>';
    L.shelves.forEach(function(s){ if(s.count) chips += '<button class="chip" data-shelf="'+esc(s.id)+'" aria-pressed="'+(filters.shelf===s.id)+'">'+esc(s.name)+" ("+s.count+")</button>"; });
  }
  chips += '</div><div class="chips" id="typechips">';
  chips += '<button class="chip" data-type="" aria-pressed="'+(filters.type==="")+'"><span class="lbl">Type:</span>All</button>';
  ["text","images","audio","pdf"].forEach(function(t){ chips += '<button class="chip" data-type="'+t+'" aria-pressed="'+(filters.type===t)+'">'+TYPE_LABEL[t]+"</button>"; });
  chips += "</div>";
  h += chips + '<div id="results"></div>';
  main.innerHTML = h;
  var res = document.getElementById("results");
  var list = L.items.filter(function(it){
    if (shelf && it.shelf!==shelf) return false;
    if (!shelf && filters.shelf && it.shelf!==filters.shelf) return false;
    if (filters.type && (it.types||[]).indexOf(filters.type)<0) return false;
    return true;
  });
  var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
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
    res.innerHTML = '<p class="muted">'+scored.length+" result"+(scored.length===1?"":"s")+' for “'+esc(q)+'”</p><div class="list">'+scored.map(function(x){return card(x.it, x.snip);}).join("")+"</div>";
  } else {
    list.sort(function(a,b){ return (a.saved_at||"")<(b.saved_at||"")?1:-1; });
    res.innerHTML = '<p class="muted">'+list.length+" item"+(list.length===1?"":"s")+(shelf?"":" in your library")+' · newest first</p><div class="list">'+list.map(function(i){return card(i);}).join("")+"</div>"+
      (list.length?"":'<p>Nothing here yet.</p>');
  }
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
  var h = '<p class="back"><a class="btn" href="#/shelf/'+encodeURIComponent(it.shelf)+'">← '+esc(shelfName(it.shelf))+'</a> <a class="btn" href="#/">Home</a></p>';
  h += '<div class="item-head"><h1>'+esc(it.title)+'</h1>';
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
  h += '<article class="reader">'+(r.html || '<p class="muted">No saved text.</p>')+"</article>";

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
  main.innerHTML = h;
  main.querySelectorAll("[data-tag]").forEach(function(a){ a.onclick=function(e){ e.preventDefault(); qEl.value=a.getAttribute("data-tag"); filters.shelf=""; filters.type=""; qClear.hidden=false; location.hash="#/search"; }; });
  main.querySelectorAll("[data-goto]").forEach(function(a){ a.onclick=function(e){ e.preventDefault(); var t=document.getElementById(a.getAttribute("data-goto")); if(t) t.scrollIntoView({behavior:"smooth",block:"start"}); }; });
  main.querySelectorAll(".reader img, .gallery img").forEach(function(im){ im.onerror = function(){ var sp=document.createElement("span"); sp.className="ext-img"; sp.textContent="🖼️ "+(im.alt || "picture")+" (not saved)"; var a=im.parentNode; if(a && a.tagName==="A") a.parentNode.replaceChild(sp,a); else im.parentNode.replaceChild(sp, im); }; if (im.complete && im.naturalWidth===0 && im.getAttribute("src")) im.onerror(); });
  main.querySelectorAll("[data-open]").forEach(function(b){ b.onclick=function(){ var t=document.getElementById(b.getAttribute("data-open")); if(t){ t.open=true; t.scrollIntoView({behavior:"smooth",block:"start"}); } }; });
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
    var h = '<p class="back"><a class="btn" href="#/">← Home</a>'+(g.shelf?' <a class="btn" href="#/shelf/'+encodeURIComponent(g.shelf)+'">'+esc(shelfName(g.shelf))+" shelf</a>":"")+"</p>";
    if (gd.missing){ main.innerHTML = h+"<p>This guide could not be opened.</p>"; return; }
    var ctx = guideContext(g);
    if (learnMode){
      h += renderLearn(g, gd, ctx);
    } else {
      var r = md(gd.markdown||"", ctx);
      h += '<div class="btnrow">'+(g.learn?'<a class="btn primary" href="#/learn/'+encodeURIComponent(id)+'">🎓 Start learning</a>':"")+"</div>";
      h += '<article class="reader">'+linkifyRefs(r.html, g)+"</article>";
    }
    main.innerHTML = h;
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
  h += '<div class="btnrow"><a class="btn" href="#/guide/'+encodeURIComponent(g.id)+'">Open the full checklist</a></div>';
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
  else if (view === "learn" && parts[1]) viewGuide(parts[1], true);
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
