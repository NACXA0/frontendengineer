/**
 * Browser-iframe visual editor — pick / hover / drag / resize / insert.
 * Webflow-like local layout edit via postMessage (host ↔ guest).
 */
export const PREVIEW_TOKEN = "fe-local-preview-v1";

/** Injected into Frame srcDoc — keep self-contained (no imports). */
export function guestPickerScript(): string {
  return `
(function(){
  var T=${JSON.stringify(PREVIEW_TOKEN)};
  var armed = true;
  var hovered = null;
  var selectedId = null;
  var drag = null;
  var resize = null;
  var overlay = null;
  var hoverBox = null;
  var selectBox = null;
  var handles = [];
  var dropLine = null;
  var guideV = null;
  var guideH = null;
  var snapOff = false; /* Alt / Ctrl / Meta held — temporary disable magnetic snap */
  var SNAP_TOL = 6;
  var HANDLES = ['nw','n','ne','e','se','s','sw','w'];

  function ensureOverlay(){
    if(overlay) return overlay;
    overlay = document.createElement('div');
    overlay.setAttribute('data-studio-picker','overlay');
    Object.assign(overlay.style,{
      position:'fixed',inset:'0',pointerEvents:'none',zIndex:'2147483647'
    });
    document.documentElement.appendChild(overlay);
    hoverBox = document.createElement('div');
    selectBox = document.createElement('div');
    Object.assign(hoverBox.style,{
      position:'fixed',boxSizing:'border-box',border:'1px solid #3d8bfd',
      borderRadius:'2px',pointerEvents:'none',display:'none'
    });
    Object.assign(selectBox.style,{
      position:'fixed',boxSizing:'border-box',border:'2px solid #3d8bfd',
      borderRadius:'2px',pointerEvents:'none',display:'none',
      boxShadow:'0 0 0 1px rgba(61,139,253,.35)'
    });
    overlay.appendChild(hoverBox);
    overlay.appendChild(selectBox);
    HANDLES.forEach(function(dir){
      var h = document.createElement('div');
      h.setAttribute('data-studio-picker','handle');
      h.setAttribute('data-dir', dir);
      Object.assign(h.style,{
        position:'fixed',width:'8px',height:'8px',marginLeft:'-4px',marginTop:'-4px',
        background:'#fff',border:'1.5px solid #3d8bfd',borderRadius:'1px',
        pointerEvents:'auto',display:'none',zIndex:'2',boxSizing:'border-box',
        cursor: dir+'-resize'
      });
      handles.push(h);
      overlay.appendChild(h);
    });
    dropLine = document.createElement('div');
    dropLine.setAttribute('data-studio-picker','drop');
    Object.assign(dropLine.style,{
      position:'fixed',height:'2px',background:'#3d8bfd',display:'none',
      pointerEvents:'none',zIndex:'3',boxShadow:'0 0 0 1px rgba(61,139,253,.35)'
    });
    overlay.appendChild(dropLine);
    guideV = document.createElement('div');
    guideH = document.createElement('div');
    Object.assign(guideV.style,{
      position:'fixed',top:'0',bottom:'0',width:'1px',background:'#ff4fd8',
      display:'none',pointerEvents:'none',zIndex:'3',boxShadow:'0 0 0 0.5px rgba(255,79,216,.4)'
    });
    Object.assign(guideH.style,{
      position:'fixed',left:'0',right:'0',height:'1px',background:'#ff4fd8',
      display:'none',pointerEvents:'none',zIndex:'3',boxShadow:'0 0 0 0.5px rgba(255,79,216,.4)'
    });
    guideV.setAttribute('data-testid','align-guide-v');
    guideH.setAttribute('data-testid','align-guide-h');
    overlay.appendChild(guideV);
    overlay.appendChild(guideH);
    return overlay;
  }

  function clearGuides(){
    if(guideV) guideV.style.display='none';
    if(guideH) guideH.style.display='none';
  }

  function showGuides(vx, hy){
    ensureOverlay();
    if(guideV){
      if(vx==null){ guideV.style.display='none'; }
      else { guideV.style.display='block'; guideV.style.left = vx+'px'; }
    }
    if(guideH){
      if(hy==null){ guideH.style.display='none'; }
      else { guideH.style.display='block'; guideH.style.top = hy+'px'; }
    }
  }

  /** Magnetic snap against sibling data-fe-id boxes. Hold Alt/Ctrl/Meta to disable. */
  function snapPos(el, left, top, w, h){
    if(snapOff) return { left:left, top:top, gv:null, gh:null };
    var others = Array.prototype.slice.call(document.querySelectorAll('[data-fe-id]')).filter(function(n){
      return n !== el && n.getAttribute('data-fe-id');
    });
    var parent = el.offsetParent || document.body;
    var pr = parent.getBoundingClientRect();
    var mL = left, mR = left + w, mMX = left + w/2;
    var mT = top, mB = top + h, mMY = top + h/2;
    var bestDx = 0, bestDy = 0, bestAx = SNAP_TOL+1, bestAy = SNAP_TOL+1;
    var gv = null, gh = null;
    others.forEach(function(o){
      var r = o.getBoundingClientRect();
      var ol = r.left - pr.left + (parent.scrollLeft||0);
      var ot = r.top - pr.top + (parent.scrollTop||0);
      var ow = r.width, oh = r.height;
      var edgesX = [ol, ol+ow/2, ol+ow];
      var edgesY = [ot, ot+oh/2, ot+oh];
      var mineX = [mL, mMX, mR];
      var mineY = [mT, mMY, mB];
      mineX.forEach(function(a){
        edgesX.forEach(function(b){
          var d = b - a; var ad = Math.abs(d);
          if(ad <= SNAP_TOL && ad < bestAx){ bestAx = ad; bestDx = d; gv = pr.left + b - (parent.scrollLeft||0); }
        });
      });
      mineY.forEach(function(a){
        edgesY.forEach(function(b){
          var d = b - a; var ad = Math.abs(d);
          if(ad <= SNAP_TOL && ad < bestAy){ bestAy = ad; bestDy = d; gh = pr.top + b - (parent.scrollTop||0); }
        });
      });
    });
    return {
      left: left + (bestAx <= SNAP_TOL ? bestDx : 0),
      top: top + (bestAy <= SNAP_TOL ? bestDy : 0),
      gv: bestAx <= SNAP_TOL ? gv : null,
      gh: bestAy <= SNAP_TOL ? gh : null
    };
  }

  function place(box, el){
    if(!el || !box){ if(box) box.style.display='none'; return; }
    var r = el.getBoundingClientRect();
    box.style.display='block';
    box.style.top = r.top+'px';
    box.style.left = r.left+'px';
    box.style.width = Math.max(0,r.width)+'px';
    box.style.height = Math.max(0,r.height)+'px';
  }

  function placeHandles(el){
    if(!el){
      handles.forEach(function(h){ h.style.display='none'; });
      return;
    }
    var r = el.getBoundingClientRect();
    var pts = {
      nw:[r.left, r.top], n:[r.left+r.width/2, r.top], ne:[r.left+r.width, r.top],
      e:[r.left+r.width, r.top+r.height/2], se:[r.left+r.width, r.top+r.height],
      s:[r.left+r.width/2, r.top+r.height], sw:[r.left, r.top+r.height],
      w:[r.left, r.top+r.height/2]
    };
    handles.forEach(function(h){
      var d = h.getAttribute('data-dir');
      var p = pts[d];
      h.style.display = 'block';
      h.style.left = p[0]+'px';
      h.style.top = p[1]+'px';
    });
  }

  function isPicker(el){
    return !!(el && el.closest && el.closest('[data-studio-picker]'));
  }

  function hit(x,y){
    ensureOverlay();
    handles.forEach(function(h){ h.style.pointerEvents='none'; });
    var el = document.elementFromPoint(x,y);
    handles.forEach(function(h){ h.style.pointerEvents='auto'; });
    if(!el || isPicker(el)) return null;
    var t = el.closest ? el.closest('[data-fe-id]') : null;
    return t || (el.getAttribute && el.getAttribute('data-fe-id') ? el : null);
  }

  function rect(el){
    var r=el.getBoundingClientRect();
    return {top:r.top,left:r.left,width:r.width,height:r.height};
  }

  function domPath(el){
    var parts=[]; var cur=el;
    while(cur && cur.nodeType===1 && parts.length<64){
      var tag=cur.tagName.toLowerCase(); var nth=1; var sib=cur.previousElementSibling;
      while(sib){ if(sib.tagName===cur.tagName) nth++; sib=sib.previousElementSibling; }
      parts.unshift(tag+':nth-of-type('+nth+')');
      cur=cur.parentElement;
      if(cur && (cur.tagName==='BODY'||cur.tagName==='HTML')) break;
    }
    return parts.join('>');
  }

  function evidence(el){
    return {
      kind:'element',
      id: el.getAttribute('data-fe-id') || el.id || ('el-'+Math.random().toString(36).slice(2,8)),
      tag: el.tagName.toLowerCase(),
      domPath: domPath(el),
      outerHtmlSnippet: (el.outerHTML||'').slice(0,2048),
      textContent: (el.textContent||'').trim().slice(0,512),
      classes: Array.prototype.slice.call(el.classList||[],0,32),
      frameUrl: location.href || 'about:blank',
      styleSnippet: (el.getAttribute('style')||'').slice(0,512)
    };
  }

  function post(msg){ parent.postMessage(Object.assign({channel:'fe-preview',token:T}, msg), '*'); }

  function selectedEl(){
    if(!selectedId) return null;
    return document.querySelector('[data-fe-id="'+String(selectedId).replace(/"/g,'')+'"]');
  }

  function refreshSelection(){
    var el = selectedEl();
    place(selectBox, el);
    placeHandles(el);
  }

  function setSelected(id){
    selectedId = id;
    refreshSelection();
  }

  function ensureAbsolute(el){
    var cs = window.getComputedStyle(el);
    if(cs.position === 'static'){
      var r = el.getBoundingClientRect();
      var parent = el.offsetParent || document.body;
      var pr = parent.getBoundingClientRect();
      el.style.position = 'absolute';
      el.style.left = (r.left - pr.left + (parent.scrollLeft||0)) + 'px';
      el.style.top = (r.top - pr.top + (parent.scrollTop||0)) + 'px';
      el.style.width = r.width + 'px';
      el.style.height = r.height + 'px';
      el.style.margin = '0';
    }
  }

  function onHover(x,y){
    if(!armed || drag || resize){ place(hoverBox,null); return; }
    var el = hit(x,y);
    hovered = el;
    place(hoverBox, el && el.getAttribute('data-fe-id')!==selectedId ? el : null);
    if(el) post({type:'hover', domId:el.getAttribute('data-fe-id'), rect:rect(el)});
    else post({type:'hover', domId:null});
  }

  function onPick(x,y,shiftKey){
    if(!armed) return;
    var el = hit(x,y);
    if(!el){
      setSelected(null);
      post({type:'clear'});
      return;
    }
    var id = el.getAttribute('data-fe-id');
    setSelected(id);
    post({
      type:'hit',
      domId:id,
      tagName:el.tagName.toLowerCase(),
      rect:rect(el),
      evidence:evidence(el),
      shiftKey:!!shiftKey
    });
  }

  function insertHtml(html, x, y){
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var node = wrap.firstElementChild;
    if(!node) return null;
    if(!node.getAttribute('data-fe-id')){
      node.setAttribute('data-fe-id', 'el-'+Math.random().toString(36).slice(2,9));
    }
    var page = document.querySelector('.page') || document.body;
    var target = hit(x,y);
    if(target && target !== page){
      var tr = target.getBoundingClientRect();
      if(y > tr.top + tr.height/2 && target.parentElement){
        target.parentElement.insertBefore(node, target.nextSibling);
      } else if(target.parentElement){
        target.parentElement.insertBefore(node, target);
      } else {
        page.appendChild(node);
      }
    } else {
      page.appendChild(node);
      ensureAbsolute(node);
      var pr = page.getBoundingClientRect();
      node.style.left = Math.max(0, x - pr.left) + 'px';
      node.style.top = Math.max(0, y - pr.top) + 'px';
    }
    dropLine.style.display = 'none';
    setSelected(node.getAttribute('data-fe-id'));
    post({ type:'inserted', evidence:evidence(node), rect:rect(node) });
    return node;
  }

  window.addEventListener('message', function(ev){
    var d = ev.data;
    if(!d || d.channel!=='fe-preview' || d.token!==T) return;
    if(d.type==='arm'){ armed = true; }
    if(d.type==='disarm'){ armed = false; place(hoverBox,null); placeHandles(null); }
    if(d.type==='select'){ setSelected(d.domId||null); }
    if(d.type==='hoverAt' && d.point){ onHover(d.point.x, d.point.y); }
    if(d.type==='pickAt' && d.point){ onPick(d.point.x, d.point.y, d.shiftKey); }
    if(d.type==='insert' && d.html){
      var pt = d.point || { x: 40, y: 40 };
      insertHtml(d.html, pt.x, pt.y);
    }
    if(d.type==='applyStyle' && d.domId && d.style){
      var el = document.querySelector('[data-fe-id="'+String(d.domId).replace(/"/g,'')+'"]');
      if(el){
        Object.keys(d.style).forEach(function(k){ el.style[k] = d.style[k]; });
        refreshSelection();
        post({ type:'resized', evidence:evidence(el), rect:rect(el) });
      }
    }
    if(d.type==='applyText' && d.domId){
      var tel = document.querySelector('[data-fe-id="'+String(d.domId).replace(/"/g,'')+'"]');
      if(tel){
        tel.textContent = d.text == null ? '' : String(d.text);
        refreshSelection();
        post({ type:'moved', evidence:evidence(tel), rect:rect(tel) });
      }
    }
    if(d.type==='move' && d.domId){
      var mel = document.querySelector('[data-fe-id="'+String(d.domId).replace(/"/g,'')+'"]');
      if(!mel) return;
      var mparent = d.parentId
        ? document.querySelector('[data-fe-id="'+String(d.parentId).replace(/"/g,'')+'"]')
        : (document.querySelector('.page') || document.body);
      if(!mparent) return;
      /* Never nest under self / descendant. */
      if(mel === mparent || mel.contains(mparent)) return;
      var feKids = Array.prototype.filter.call(mparent.children, function(c){
        return c !== mel && c.getAttribute && c.getAttribute('data-fe-id');
      });
      var idx = typeof d.index === 'number' ? d.index : feKids.length;
      if(idx < 0) idx = 0;
      if(idx >= feKids.length) mparent.appendChild(mel);
      else mparent.insertBefore(mel, feKids[idx]);
      /* Flow layout after tree reparent (clear canvas absolute coords). */
      if(mel.style){
        mel.style.position = '';
        mel.style.left = '';
        mel.style.top = '';
        mel.style.width = mel.style.width || '';
      }
      refreshSelection();
      post({ type:'moved', evidence:evidence(mel), rect:rect(mel) });
    }
    if(d.type==='applyAttrs' && d.domId && d.attrs){
      var ael = document.querySelector('[data-fe-id="'+String(d.domId).replace(/"/g,'')+'"]');
      if(ael){
        var map = {
          elementId:'id', className:'class', href:'href', target:'target', rel:'rel',
          src:'src', alt:'alt', placeholder:'placeholder', nameAttr:'name', valueAttr:'value',
          inputType:'type', buttonType:'type', typeAttr:'type', htmlFor:'for',
          action:'action', formMethod:'method', poster:'poster', titleAttr:'title',
          ariaLabel:'aria-label', dateTime:'datetime', citeUrl:'cite', viewBox:'viewBox',
          colSpan:'colspan', rowSpan:'rowspan', loading:'loading', srcSet:'srcset',
          media:'media', allow:'allow', sandbox:'sandbox', widthAttr:'width',
          heightAttr:'height', rowsAttr:'rows', startAttr:'start', summaryAttr:'summary',
          scope:'scope'
        };
        Object.keys(d.attrs).forEach(function(k){
          var v = d.attrs[k];
          if(k==='visibility'){
            ael.style.visibility = v === 'hidden' ? 'hidden' : 'visible';
            return;
          }
          if(k==='objectFit'){ ael.style.objectFit = v; return; }
          if(k==='listStyleType'){ ael.style.listStyleType = v; return; }
          if(k==='navDisplay'){ ael.style.display = v; return; }
          var bools = {
            disabled:1, required:1, checked:1, controls:1, autoplay:1, loop:1,
            muted:1, multiple:1, openAttr:1
          };
          if(bools[k]){
            var attrName = k === 'openAttr' ? 'open' : k;
            if(v === 'true' || v === true) ael.setAttribute(attrName, '');
            else ael.removeAttribute(attrName);
            return;
          }
          var domAttr = map[k];
          if(!domAttr) return;
          if(v == null || v === '') ael.removeAttribute(domAttr);
          else ael.setAttribute(domAttr, String(v));
        });
        refreshSelection();
        post({ type:'moved', evidence:evidence(ael), rect:rect(ael) });
      }
    }
  });

  // Double-click → inline contentEditable (Onlook-style direct text edit, no modal).
  document.addEventListener('dblclick', function(e){
    if(!armed) return;
    var el = hit(e.clientX, e.clientY);
    if(!el) return;
    e.preventDefault(); e.stopPropagation();
    var prev = el.getAttribute('contenteditable');
    el.setAttribute('contenteditable','true');
    el.focus();
    var done = function(){
      el.removeEventListener('blur', done);
      el.removeEventListener('keydown', onKey);
      if(prev==null) el.removeAttribute('contenteditable');
      else el.setAttribute('contenteditable', prev);
      refreshSelection();
      post({ type:'moved', evidence:evidence(el), rect:rect(el) });
    };
    var onKey = function(ev){
      if(ev.key==='Enter' && !ev.shiftKey){ ev.preventDefault(); el.blur(); }
      if(ev.key==='Escape'){ el.blur(); }
    };
    el.addEventListener('blur', done);
    el.addEventListener('keydown', onKey);
  }, true);

  document.addEventListener('mousemove', function(e){
    if(resize){
      var dx = e.clientX - resize.x0;
      var dy = e.clientY - resize.y0;
      var left = resize.left, top = resize.top, w = resize.w, h = resize.h;
      var dir = resize.dir;
      if(dir.indexOf('e')>=0) w = Math.max(24, resize.w + dx);
      if(dir.indexOf('s')>=0) h = Math.max(16, resize.h + dy);
      if(dir.indexOf('w')>=0){ w = Math.max(24, resize.w - dx); left = resize.left + (resize.w - w); }
      if(dir.indexOf('n')>=0){ h = Math.max(16, resize.h - dy); top = resize.top + (resize.h - h); }
      resize.el.style.left = left+'px';
      resize.el.style.top = top+'px';
      resize.el.style.width = w+'px';
      resize.el.style.height = h+'px';
      refreshSelection();
      place(hoverBox, null);
      return;
    }
    if(drag){
      snapOff = !!(e.altKey || e.ctrlKey || e.metaKey);
      var ddx = e.clientX - drag.x0;
      var ddy = e.clientY - drag.y0;
      var rawL = drag.ox + ddx;
      var rawT = drag.oy + ddy;
      var rw = drag.el.offsetWidth || 40;
      var rh = drag.el.offsetHeight || 24;
      var sn = snapPos(drag.el, rawL, rawT, rw, rh);
      drag.el.style.left = sn.left+'px';
      drag.el.style.top = sn.top+'px';
      showGuides(sn.gv, sn.gh);
      drag.moved = Math.abs(ddx)>2 || Math.abs(ddy)>2;
      refreshSelection();
      place(hoverBox, null);
      return;
    }
    if(!armed) return;
    onHover(e.clientX, e.clientY);
  }, true);

  document.addEventListener('mousedown', function(e){
    if(!armed) return;
    var handle = e.target && e.target.getAttribute && e.target.getAttribute('data-studio-picker')==='handle'
      ? e.target : null;
    if(handle){
      e.preventDefault(); e.stopPropagation();
      var el = selectedEl();
      if(!el) return;
      ensureAbsolute(el);
      var r = el.getBoundingClientRect();
      var parent = el.offsetParent || document.body;
      var pr = parent.getBoundingClientRect();
      resize = {
        el: el,
        dir: handle.getAttribute('data-dir'),
        x0: e.clientX, y0: e.clientY,
        left: r.left - pr.left + (parent.scrollLeft||0),
        top: r.top - pr.top + (parent.scrollTop||0),
        w: r.width, h: r.height
      };
      return;
    }
    var el = hit(e.clientX, e.clientY);
    if(!el) return;
    var id = el.getAttribute('data-fe-id');
    if(!id || e.shiftKey) return;
    // Select-then-drag in one gesture: press starts a pending drag; move >4px relocates.
    e.preventDefault(); e.stopPropagation();
    if(id !== selectedId){
      setSelected(id);
      place(selectBox, el);
      placeHandles(el);
      post({ type:'hit', evidence:evidence(el), rect:rect(el), shiftKey:false });
    }
    ensureAbsolute(el);
    var left = parseFloat(el.style.left||'0')||0;
    var top = parseFloat(el.style.top||'0')||0;
    // If still in flow layout, seed left/top from current box so first drag isn't a jump.
    if(!el.style.left && !el.style.top){
      var r0 = el.getBoundingClientRect();
      var parent0 = el.offsetParent || document.body;
      var pr0 = parent0.getBoundingClientRect();
      left = r0.left - pr0.left + (parent0.scrollLeft||0);
      top = r0.top - pr0.top + (parent0.scrollTop||0);
      el.style.left = left+'px';
      el.style.top = top+'px';
    }
    drag = { el:el, x0:e.clientX, y0:e.clientY, ox:left, oy:top, moved:false };
  }, true);

  document.addEventListener('mouseup', function(e){
    clearGuides();
    if(resize){
      var el = resize.el;
      resize = null;
      refreshSelection();
      post({ type:'resized', evidence:evidence(el), rect:rect(el) });
      return;
    }
    if(drag){
      var moved = drag.moved;
      var el2 = drag.el;
      drag = null;
      refreshSelection();
      if(moved){
        post({ type:'moved', evidence:evidence(el2), rect:rect(el2) });
      }
      // Unmoved press already posted hit on mousedown — no second pick.
      return;
    }
  }, true);

  document.addEventListener('click', function(e){
    if(!armed) return;
    if(isPicker(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    // Selection + pending drag already handled on mousedown; only shift-multi uses click.
    if(drag || resize) return;
    if(e.shiftKey) onPick(e.clientX, e.clientY, true);
  }, true);

  document.addEventListener('keydown', function(e){
    if(e.key==='Alt' || e.key==='Control' || e.key==='Meta'){ snapOff = true; return; }
    if(!armed || !selectedId) return;
    var el = selectedEl();
    if(!el) return;
    var step = e.shiftKey ? 10 : 1;
    if(e.key==='Delete' || e.key==='Backspace'){
      e.preventDefault();
      var id = selectedId;
      el.remove();
      setSelected(null);
      post({ type:'deleted', domId:id });
      return;
    }
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key)>=0){
      e.preventDefault();
      ensureAbsolute(el);
      var left = parseFloat(el.style.left||'0')||0;
      var top = parseFloat(el.style.top||'0')||0;
      if(e.key==='ArrowLeft') left -= step;
      if(e.key==='ArrowRight') left += step;
      if(e.key==='ArrowUp') top -= step;
      if(e.key==='ArrowDown') top += step;
      el.style.left = left+'px';
      el.style.top = top+'px';
      refreshSelection();
      post({ type:'moved', evidence:evidence(el), rect:rect(el) });
    }
  }, true);
  document.addEventListener('keyup', function(e){
    if(e.key==='Alt' || e.key==='Control' || e.key==='Meta'){
      snapOff = e.altKey || e.ctrlKey || e.metaKey;
    }
  }, true);

  ['dragover','dragenter'].forEach(function(evName){
    document.addEventListener(evName, function(e){
      if(!armed) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch(_){}
      var target = hit(e.clientX, e.clientY);
      if(target){
        var r = target.getBoundingClientRect();
        dropLine.style.display = 'block';
        dropLine.style.left = r.left+'px';
        dropLine.style.width = r.width+'px';
        dropLine.style.top = (e.clientY > r.top + r.height/2 ? r.bottom : r.top)+'px';
      } else {
        dropLine.style.display = 'none';
      }
    }, true);
  });

  document.addEventListener('dragleave', function(){
    if(dropLine) dropLine.style.display = 'none';
  }, true);

  document.addEventListener('drop', function(e){
    if(!armed) return;
    e.preventDefault();
    e.stopPropagation();
    var html = null;
    try {
      html = e.dataTransfer.getData('application/x-fe-component-html')
        || e.dataTransfer.getData('text/html')
        || null;
    } catch(_){}
    if(!html){
      post({ type:'dropRequest', point:{ x:e.clientX, y:e.clientY } });
      dropLine.style.display = 'none';
      return;
    }
    insertHtml(html, e.clientX, e.clientY);
  }, true);

  ensureOverlay();
  post({type:'ready'});
})();
`.trim();
}

const FRAME_CSS = `
html,body{margin:0;font-family:IBM Plex Sans,Noto Sans SC,system-ui,sans-serif;background:#fff;color:#18181b}
.page{display:flex;flex-direction:column;gap:1rem;padding:1.5rem;min-height:27.5rem;position:relative}
.btn,.fe-c-btn{display:inline-flex;align-items:center;justify-content:center;height:2.5rem;padding:0 1rem;border-radius:0.5rem;font-weight:600;background:#18181b;color:#fff;border:0;cursor:pointer}
.badge,.fe-c-badge{display:inline-flex;height:1.5rem;min-width:4rem;align-items:center;justify-content:center;border-radius:0.375rem;background:#e4e4e7;font-size:0.75rem;padding:0 0.5rem}
.ghost{height:5rem;width:12.5rem;border:1px dashed #a1a1aa;border-radius:0.5rem;background:rgba(244,244,245,.6)}
.card,.fe-c-card{padding:1rem;border:1px solid #e4e4e7;border-radius:0.75rem;max-width:17.5rem}
.card h2,.fe-c-card strong,.fe-c-h2{margin:0 0 0.5rem;font-size:1.125rem;display:block}
.card p,.fe-c-card p,.fe-c-p{margin:0;color:#52525b;font-size:0.8125rem;line-height:1.45}
.fe-c-input{height:2.25rem;padding:0 0.75rem;border:1px solid #d4d4d8;border-radius:0.5rem;font:inherit;min-width:12rem}
.fe-c-switch{width:2.75rem;height:1.5rem;border-radius:999px;border:0;background:#d4d4d8;position:relative;cursor:pointer}
.fe-c-switch::after{content:'';position:absolute;top:0.125rem;left:0.125rem;width:1.25rem;height:1.25rem;border-radius:999px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2)}
.fe-c-tabs{display:inline-flex;gap:0.25rem;padding:0.25rem;border:1px solid #e4e4e7;border-radius:0.5rem;background:#fafafa}
.fe-c-tabs button{border:0;background:transparent;padding:0.375rem 0.75rem;border-radius:0.375rem;cursor:pointer;font:inherit}
.fe-c-tabs button[aria-selected="true"]{background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.fe-c-img{width:10rem;height:6.25rem;border-radius:0.5rem;background:linear-gradient(135deg,#e4e4e7,#f4f4f5);border:1px solid #d4d4d8}
.fe-c-icon{display:inline-block;vertical-align:middle;color:#18181b}
`;

export function buildSampleFrameHtml(_selectedId: string | null = null): string {
  const script = guestPickerScript();
  void _selectedId;
  return `<!doctype html><html><head><meta charset="utf-8"/><style>${FRAME_CSS}</style></head><body>
<div class="page" data-fe-id="frame-hero">
  <div class="card" data-fe-id="hero-card">
    <h2 data-fe-id="hero-title">Sample Board</h2>
    <p data-fe-id="hero-copy">Click to select · drag to move · handles to resize · drop components from the panel</p>
  </div>
  <button class="btn" data-fe-id="btn-main">Continue</button>
  <div class="badge" data-fe-id="badge-1">Badge</div>
  <div class="ghost" data-fe-id="plain-div"></div>
</div>
<script>${script}</script>
</body></html>`;
}
