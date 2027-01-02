
// Builds the catalogue table rows from window.__PRODUCTS. The static HTML ships
// only <tbody data-cat="..."></tbody> (Task 8: keep index.html light). Runs
// before the filter / cart / sort IIFEs (they read the rows).
(function () {
  var SZ6 = ['4', '7.5', '10', '20', '30'];
  var SZ_LBL = ['4ml', '7.5ml', '10ml', '20ml', '30ml'];
  var SRCS = ['scent', 'season', 'occasion', 'time', 'weather', 'mood', 'family'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(n) { return Number(n).toLocaleString('en-IN'); }
  function cheapest(p) {
    var c = null, any = null;
    for (var i = 0; i < SZ6.length; i++) {
      var k = SZ6[i], v = p.prices[k];
      if (!v) continue;
      if (any === null || v < any) any = v;
      if (p.statusPerSize[k] !== 'ok') continue;
      if (c === null || v < c) c = v;
    }
    return c !== null ? c : any;
  }
  function build(cat) {
    var list = (window.__PRODUCTS || []).filter(function (p) { return p.cat === cat; });
    var blocks = [];
    list.forEach(function (p) {
      var last = blocks[blocks.length - 1];
      if (last && last.brand === p.brand) last.items.push(p);
      else blocks.push({ brand: p.brand, items: [p] });
    });
    var rows = [];
    blocks.forEach(function (b) {
      // in-stock first, coming next, sold out last (stable)
      var rank = function (x) { return x.status === 'soldout' ? 2 : x.status === 'coming' ? 1 : 0; };
      b.items = b.items.map(function (x, i) { return { x: x, i: i }; })
        .sort(function (a, c) { return (rank(a.x) - rank(c.x)) || (a.i - c.i); })
        .map(function (o) { return o.x; });
      b.items.forEach(function (p, idx) {
        var h = '<tr' + (idx === 0 ? ' class="brand-sep"' : '') + '>';
        if (idx === 0) {
          h += '<td class="brand-cell" rowspan="' + b.items.length + '">'
            + (p.brandImg ? '<img src="' + esc(String(p.brandImg).replace(/\.png$/, '.webp')) + '" alt="' + esc(b.brand) + '" style="background:#fff;padding:2px;border-radius:4px">' : '')
            + esc(b.brand) + '</td>';
        }
        var price = cheapest(p);
        h += '<td class="frag-cell"';
        SRCS.forEach(function (a) { if (p[a]) h += ' data-' + a + '="' + esc(p[a]) + '"'; });
        if(p.added) h += ' data-added="' + esc(p.added) + '"';
        h += ' data-brand="' + esc(p.brand) + '"';
        if (price !== null) h += ' data-price="' + price + '"';
        h += ' data-pid="' + esc(p.key) + '">'
          + '<a href="fragrance/' + esc(p.slug) + '.html" style="text-decoration:none;color:inherit">' + esc(p.name) + '</a>';
        if (p.gender) h += '<span class="tag tag-' + esc(p.gender.toLowerCase()) + '">' + esc(p.gender) + '</span>';
        if (p.status === 'soldout') h += '<span class="tag" style="background:#e94560;color:#fff;margin-left:6px">SOLD OUT</span>';
        else if (p.status === 'coming') h += '<span class="tag" style="background:#2e7d32;color:#fff;margin-left:6px">COMING SOON</span>';
        h += '</td>';
        SZ6.forEach(function (k, i) {
          var st = p.statusPerSize[k], v = p.prices[k];
          var body = v == null ? '\u2014'
            : st === 'struck' ? '<s class="u-price">' + num(v) + '</s>'
            : st === 'coming' ? '<span class="u-price">' + num(v) + '</span>'
            : String(num(v));
          h += '<td class="size-cell">' + (i === 5 ? '<strong>' + body + '</strong>' : body) + '</td>';
        });
        h += '<td class="inspired-cell">' + (p.inspired || '') + '</td>';
        h += '<td class="links-cell">' + (p.links || '') + '</td>';
        h += '</tr>';
        rows.push(h);
      });
    });
    return rows.join('\n');
  }
  function ensure() {
    var done = false;
    document.querySelectorAll('tbody[data-cat]').forEach(function (tb) {
      if (tb.getAttribute('data-built') === '1') return;
      var cat = tb.getAttribute('data-cat');
      tb.innerHTML = build(cat);
      tb.setAttribute('data-built', '1');
      done = true;
    });
    return done;
  }
  function hydrateCards(){
    var list=(window.__PRODUCTS||[]);
    var byKey={};
    list.forEach(function(p){byKey[p.key]=p});
    document.querySelectorAll('.frag-card[data-pid]').forEach(function(c){
      var p=byKey[c.getAttribute('data-pid')];
      if(!p)return;
      ['scent','season','occasion','time','weather','mood','family'].forEach(function(a){
        if(p[a]&&!c.getAttribute('data-'+a))c.setAttribute('data-'+a,p[a]);
      });
      if(p.brand&&!c.getAttribute('data-brand'))c.setAttribute('data-brand',p.brand);
      if(p.gender&&!c.getAttribute('data-gender'))c.setAttribute('data-gender',p.gender);
      if(p.added&&!c.getAttribute('data-added'))c.setAttribute('data-added',p.added);
      if(!c.getAttribute('data-price')){
        var sz=['4','7.5','10','20','30'],best=null,any=null;
        sz.forEach(function(k){var v=p.prices[k];if(!v)return;if(any===null||v<any)any=v;if(p.statusPerSize[k]!=='ok')return;if(best===null||v<best)best=v});
        var pr=best!==null?best:any;
        if(pr!==null)c.setAttribute('data-price',String(pr));
      }
      // price line (was shipped per card; rebuilt from __PRODUCTS)
      var pl=c.querySelector('.pc-price-line[data-price-line]');
      if(pl){
        var SZ=['4','7.5','10','20','30'];
        var avail=SZ.map(function(k){return p.statusPerSize[k]==='ok'});
        var vals=SZ.map(function(k){return p.prices[k]||0});
        var minAvail=null,minIdx=-1,maxIdx=-1,nAvail=0;
        for(var i2=0;i2<vals.length;i2++){if(avail[i2]){if(minAvail===null||vals[i2]<minAvail)minAvail=vals[i2];if(minIdx<0)minIdx=i2;maxIdx=i2;nAvail++}}
        var fmtR=function(n){return n?('\u20B9'+Number(n).toLocaleString('en-IN')):''};
        var h='';
        if(minIdx>=0)h+='<span class="pc-from"><span class="pc-fsz">'+SZ[minIdx]+'ml</span><span class="pc-fw">from</span> <b>'+fmtR(minAvail)+'</b></span>';
        if(avail[5])h+='<span class="pc-30">30ml '+fmtR(vals[5])+'</span>';
        if(nAvail>1)h+='<span class="pc-rmax">'+SZ[maxIdx]+'ml <b>'+fmtR(vals[maxIdx])+'</b></span>';
        pl.innerHTML=h;
        if(minIdx>=0)pl.classList.add('pc-has-range');
      }
      // slot: inspired-by or family
      var slot=c.querySelector('.pc-inspired[data-slot]');
      if(slot){
        var iText=String(p.inspired||'').replace(/\s+/g,' ').trim();
        var fam=String(p.family||'').split(',').slice(0,2).join(' \u00b7 ');
        var showInsp=!!(iText&&iText.length>1&&iText!=='Original');
        var txt=showInsp?iText:fam;
        if(txt){
          slot.innerHTML=(showInsp?'&#8618; ':'')+txt.replace(/&/g,'&amp;').replace(/</g,'&lt;');
          if(showInsp)slot.setAttribute('title','Reminds me of: '+iText);
        }
      }
      var lk=c.querySelector('.card-links[data-links]');
      if(lk&&p.links&&!lk.firstChild)lk.innerHTML=p.links;
    });
  }
  hydrateCards();
  window.__buildTables = ensure;
  // Build immediately on every viewport: filters, the cart registry, the sort
  // and the price slider all read the .frag-cell rows even on mobile (the
  // table itself is just CSS-hidden there).
  ensure();
  // and when the user switches to table view
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('[data-catalogue-view]')) {
      if (t.closest('[data-catalogue-view="table"]')) ensure();
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(min-width: 1024px)');
    if (mq.addEventListener) mq.addEventListener('change', function () { if (mq.matches) ensure(); });
  }
})();

try{(function(){var NEW_MS=window.IRAM_NEW_DAYS_MS||7*864e5;var now=new Date();document.querySelectorAll('.frag-cell[data-added]').forEach(function(c){var added=new Date(c.getAttribute('data-added'));if(now-added<NEW_MS&&!c.querySelector('.tag-new')){var t=document.createElement('span');t.className='tag tag-new';t.textContent='NEW';c.appendChild(t)}else if(now-added>=NEW_MS){c.removeAttribute('data-added')}});document.querySelectorAll('.frag-card[data-added]').forEach(function(card){var added=new Date(card.getAttribute('data-added')),fresh=!isNaN(added)&&(now-added)<NEW_MS;var badge=card.querySelector('.pc-badge-new');if(fresh){if(!badge){var b=document.createElement('span');b.className='pc-badge pc-badge-new';b.textContent='NEW';var media=card.querySelector('.pc-media');if(media){var w=media.querySelector('.pc-wish');media.insertBefore(b,w||null)}}card.classList.add('pc-new')}else{if(badge)badge.remove();card.removeAttribute('data-added');card.classList.remove('pc-new')}})})();}catch(e){console.warn('NEW tag init failed:',e)}

try{(function(){
  var cats=['brand','gender','scent','season','occasion','time','weather','mood','family','stock','price'];
  var f={};cats.forEach(function(c){f[c]='all'});
  window.__filterState=f;
  function priceMatch(val,spec){
    if(!spec||spec==='all')return true;
    var p=parseFloat(val);
    if(isNaN(p))return false;
    var parts=String(spec).split('-');
    var lo=parseFloat(parts[0]),hi=parseFloat(parts[1]);
    if(isNaN(lo))return false;
    if(isNaN(hi))return p>=lo;
    return p>=lo&&p<=hi;
  }
  window.__priceMatch=priceMatch;
  var resultsDiv=document.createElement('div');
  resultsDiv.id='filterResults';
  resultsDiv.style.display='none';
  resultsDiv.innerHTML='<table><thead><tr><th>Fragrance</th><th>4ml</th><th>7.5ml</th><th>10ml</th><th>20ml</th><th>30ml</th><th>Reminds Me Of</th><th>Links</th></tr></thead><tbody></tbody></table>';
  var container=document.querySelector('.container');
  var resultsAnchor=document.getElementById('catalogue');
  if(!resultsAnchor||resultsAnchor.parentNode!==container)resultsAnchor=null;
  resultsAnchor=resultsAnchor||container.querySelector(':scope > .table-wrap')||container.querySelector(':scope > .section-heading');
  container.insertBefore(resultsDiv,resultsAnchor||null);
  var brandCounts={};
  document.querySelectorAll('.frag-cell[data-brand]').forEach(function(frag){
    var b=frag.getAttribute('data-brand');
    if(b)brandCounts[b]=(brandCounts[b]||0)+1;
  });
  var filterBody=document.getElementById('filterPanelBody');
  var CHEV='<svg class="filter-group-chev" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  if(filterBody){
    var brands=Object.keys(brandCounts).sort(),brandHtml='<div class="filter-group filter-group-collapsed" data-cat="brand" id="filterBrandGroup"><button type="button" class="filter-group-h" id="fgBrand" aria-expanded="false" aria-controls="fgBrandBody"><span class="filter-group-name">Brand</span><span class="filter-group-n" aria-hidden="true" hidden></span>'+CHEV+'</button><div class="filter-group-body" id="fgBrandBody" hidden><div class="filter-group-inner"><div class="filter-opts wide" role="radiogroup" aria-labelledby="fgBrand"><button type="button" class="filter-btn active" data-filter="all" role="radio" aria-checked="true"><i class="filter-dot" aria-hidden="true"></i>Any brand</button>';
    brands.forEach(function(brand){brandHtml+='<button type="button" class="filter-btn" data-brand="'+brand.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'" role="radio" aria-checked="false"><i class="filter-dot" aria-hidden="true"></i>'+brand+' ('+brandCounts[brand]+')</button>'});
    brandHtml+='</div></div></div></div>';
    var stockRow=filterBody.querySelector('.filter-stock-row');
    if(stockRow)stockRow.insertAdjacentHTML('afterend',brandHtml);
    else filterBody.insertAdjacentHTML('afterbegin',brandHtml);
  }
  var reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  function setGroupOpen(group,open){
    if(!group)return;
    var h=group.querySelector('.filter-group-h');
    var bd=group.querySelector('.filter-group-body');
    if(!h||!bd)return;
    h.setAttribute('aria-expanded',open?'true':'false');
    if(reduceMotion){group.classList.toggle('filter-group-collapsed',!open);bd.hidden=!open;return}
    if(open){
      bd.hidden=false;
      void bd.offsetHeight;
      group.classList.remove('filter-group-collapsed');
    }else{
      group.classList.add('filter-group-collapsed');
      clearTimeout(bd._ft);
      bd._ft=setTimeout(function(){if(h.getAttribute('aria-expanded')!=='true')bd.hidden=true},240);
    }
  }
  window.__setFilterGroupOpen=function(cat,open){
    if(!filterBody)return;
    setGroupOpen(filterBody.querySelector('.filter-group[data-cat="'+cat+'"]'),open);
  };
  window.__expandFilterGroupsForState=function(){
    if(!filterBody)return;
    filterBody.querySelectorAll('.filter-group[data-cat]').forEach(function(g){
      var cat=g.getAttribute('data-cat');
      if(f[cat]&&f[cat]!=='all')setGroupOpen(g,true);
    });
  };
  if(filterBody)filterBody.addEventListener('click',function(e){
    var h=e.target&&e.target.closest?e.target.closest('.filter-group-h'):null;
    if(!h||!filterBody.contains(h))return;
    var g=h.closest('.filter-group');
    if(g)setGroupOpen(g,h.getAttribute('aria-expanded')!=='true');
  });
  var emptyDiv=document.createElement('div');
  emptyDiv.id='filterEmpty';
  emptyDiv.className='filter-empty';
  emptyDiv.hidden=true;
  emptyDiv.innerHTML='<p class="filter-empty-title">No fragrances match these filters</p><p class="filter-empty-sub">Try removing a filter or clearing them all.</p><button type="button" class="filter-clear" id="filterEmptyClear">Clear filters</button>';
  container.insertBefore(emptyDiv,resultsDiv.nextSibling);
  document.querySelectorAll('.filter-btn').forEach(function(b){
    b.addEventListener('click',function(){
      var toggle=this.hasAttribute('data-toggle');
      if(this.classList.contains('active')){
        if(!toggle)return;
        this.classList.remove('active');
        var tcat=null;
        for(var i=0;i<cats.length;i++){if(this.dataset[cats[i]]){tcat=cats[i];break}}
        if(tcat)f[tcat]='all';
        applyFilter();
        return;
      }
      var group=this.parentElement;
      group.querySelectorAll('.filter-btn').forEach(function(o){o.classList.remove('active')});
      this.classList.add('active');
      var cat=null;
      for(var i=0;i<cats.length;i++){if(this.dataset[cats[i]]){cat=cats[i];break}}
      if(cat){f[cat]=this.dataset[cat]}
      else if(this.dataset.filter==='all'){
        for(var i=0;i<cats.length;i++){if(group.querySelector('[data-'+cats[i]+']')){f[cats[i]]='all';break}}
      }
      applyFilter();
    });
  });
  function applyFilter(){
    var showAll=true;
    var isMobile=window.innerWidth<=768;
    for(var i=0;i<cats.length;i++){if(f[cats[i]]!=='all'){showAll=false;break}}
    var tbody=resultsDiv.querySelector('tbody');
    // Never write an inline display onto .frag-table: the table/card view is
    // driven by the body.catalogue-table class in CSS, and an inline value wins
    // over it, so filtering used to yank the user out of table view (and back
    // into it when cleared). Filtering only ever toggles rows/cards; the view
    // mode stays whatever the user picked.
    if(showAll){
      document.querySelectorAll('.section-heading,.three-ml-section,#catalogue').forEach(function(s){s.style.display=''});
      resultsDiv.style.display='none';
      document.querySelectorAll('.frag-card').forEach(function(c){c.style.display=''});
      document.querySelectorAll('.table-wrap>.frag-table tbody tr').forEach(function(tr){tr.style.display=''});
    }else{
      document.querySelectorAll('.frag-card').forEach(function(card){
        var match=true;
        for(var i=0;i<cats.length;i++){
          var cat=cats[i];
          if(f[cat]==='all')continue;
          if(cat==='price'){if(!priceMatch(card.dataset.price,f.price)){match=false;break}continue}
          if(cat==='stock'){if(f.stock==='instock'&&!card.querySelector('.pc-add:not([disabled])')){match=false;break}continue}
          var vals=card.dataset[cat]?card.dataset[cat].split(','):[];
          if(vals.indexOf(f[cat])===-1){match=false;break}
        }
        card.style.display=match?'':'none';
      });
      tbody.innerHTML='';
      document.querySelectorAll('.table-wrap>.frag-table tbody tr').forEach(function(row){
        var cell=row.querySelector('.frag-cell');
        if(!cell)return;
        for(var i=0;i<cats.length;i++){
          var cat=cats[i];
          if(f[cat]==='all')continue;
          var hit;
          if(cat==='price')hit=priceMatch(cell.dataset.price,f.price);
          else if(cat==='stock')hit=!(f.stock==='instock'&&!cell.querySelector('.cart-btn:not([disabled])'));
          else{var vals=cell.dataset[cat]?cell.dataset[cat].split(','):[];hit=vals.indexOf(f[cat])>-1}
          if(!hit){
            // hide the row in place so table view filters like card view does
            row.style.display='none';
            return;
          }
        }
        var nr=document.createElement('tr');
        var nt=document.createElement('td');
        nt.className='frag-cell';
        nt.innerHTML=cell.innerHTML;
        for(var ai=0;ai<cell.attributes.length;ai++){
          var at=cell.attributes[ai];
          if(at.name.indexOf('data-')===0)nt.setAttribute(at.name,at.value);
        }
        if(cell._cartData)nt._cartData=cell._cartData;
        if(cell.dataset.brand){
          var bd=document.createElement('div');
          bd.className='res-brand';
          bd.textContent=cell.dataset.brand;
          var cb=nt.querySelector('.cart-btn');
          nt.insertBefore(bd,cb||null);
        }
        nr.appendChild(nt);
        row.querySelectorAll('.size-cell').forEach(function(pc){
          var td=document.createElement('td');
          td.className='size-cell';
          td.innerHTML=pc.innerHTML;
          nr.appendChild(td);
        });
        var ic=row.querySelector('.inspired-cell');
        if(ic){var itd=document.createElement('td');itd.className='inspired-cell';itd.innerHTML=ic.innerHTML;nr.appendChild(itd)}
        var lc=row.querySelector('.links-cell');
        if(lc){var ltd=document.createElement('td');ltd.className='links-cell';ltd.innerHTML=lc.innerHTML;nr.appendChild(ltd)}
        tbody.appendChild(nr);
      });
      // Filtering keeps the current view (grid or table) — the old desktop results
      // table is never shown; the cards/tables filter in place instead.
      document.querySelectorAll('.frag-cards').forEach(function(grid){
        var any=false,cards=grid.querySelectorAll('.frag-card');
        for(var i=0;i<cards.length;i++){ if(cards[i].style.display!=='none'){ any=true; break; } }
        var wrap=grid.closest('.table-wrap');
        var head=wrap?wrap.previousElementSibling:null;
        if(head&&(head.classList.contains('section-heading')||head.id==='catalogue')) head.style.display=any?'':'none';
      });
      resultsDiv.style.display='none';
    }
    if(window.__onFilterChange)window.__onFilterChange();
  }
  window.__applyFilter=applyFilter;
  window.__revealSearchProduct=function(pid){
    var cell=null;
    document.querySelectorAll('.frag-cell[data-pid]').forEach(function(el){if(!cell&&el.getAttribute('data-pid')===pid)cell=el});
    if(!cell)return false;
    var clear=[];
    cats.forEach(function(cat){
      var value=f[cat];
      if(!value||value==='all')return;
      var match=true;
      if(cat==='price')match=window.__priceMatch?window.__priceMatch(cell.dataset.price,value):true;
      else if(cat==='stock')match=value!=='instock'||!!cell.querySelector('.cart-btn:not([disabled])');
      else match=(cell.dataset[cat]||'').split(',').indexOf(value)>-1;
      if(!match)clear.push(cat);
    });
    if(!clear.length)return true;
    clear.forEach(function(cat){
      f[cat]='all';
      if(cat==='price'){
        if(window.__setPriceRange)window.__setPriceRange('all');
        return;
      }
      if(cat==='stock'){
        var stockBtn=filterBody&&filterBody.querySelector('.filter-stock-row [data-stock="instock"]');
        if(stockBtn){stockBtn.classList.remove('active');stockBtn.setAttribute('aria-checked','false')}
        return;
      }
      var group=filterBody&&filterBody.querySelector('.filter-group[data-cat="'+cat+'"]');
      if(!group)return;
      group.querySelectorAll('.filter-btn').forEach(function(btn){btn.classList.remove('active');btn.setAttribute('aria-checked','false')});
      var any=group.querySelector('.filter-btn[data-filter="all"]');
      if(any){any.classList.add('active');any.setAttribute('aria-checked','true')}
    });
    applyFilter();
    return true;
  };
})();}catch(e){console.warn('Filters init failed:',e)}

try{(function(){
  var mn=document.getElementById('priceMin'),mx=document.getElementById('priceMax');
  if(!mn||!mx)return;
  var fill=document.getElementById('priceFill'),vLo=document.getElementById('priceValLo'),vHi=document.getElementById('priceValHi');
  var mnNum=document.getElementById('priceMinNum'),mxNum=document.getElementById('priceMaxNum'),errEl=document.getElementById('priceRangeErr');
  var anyBtn=document.querySelector('#filterPriceGroup .filter-btn[data-filter="all"]');
  var f=window.__filterState;
  if(!f)return;
  var vals=[];
  document.querySelectorAll('.frag-cell[data-price]').forEach(function(c){var p=parseInt(c.getAttribute('data-price'),10);if(!isNaN(p))vals.push(p)});
  if(!vals.length)return;
  var MIN=Math.floor(Math.min.apply(null,vals)/10)*10;
  var MAX=Math.ceil(Math.max.apply(null,vals)/10)*10;
  mn.min=MIN;mn.max=MAX;mn.step=5;
  mx.min=MIN;mx.max=MAX;mx.step=5;
  mn.value=MIN;mx.value=MAX;
  if(mnNum){mnNum.min=MIN;mnNum.max=MAX}
  if(mxNum){mxNum.min=MIN;mxNum.max=MAX}
  function err(msg){
    if(!errEl)return;
    if(!msg){errEl.hidden=true;errEl.textContent='';return}
    errEl.textContent=msg;errEl.hidden=false;
    clearTimeout(errEl._t);
    errEl._t=setTimeout(function(){errEl.hidden=true},3600);
  }
  function money(n){return '\u20B9'+Number(n).toLocaleString('en-IN')}
  function label(spec){
    if(!spec||spec==='all')return 'Any price';
    var p=String(spec).split('-');
    var lo=parseInt(p[0],10),hi=parseInt(p[1],10);
    if(isNaN(lo))return 'Any price';
    if(isNaN(hi)||hi>=MAX)return money(lo)+' and above';
    return money(lo)+'\u2013'+money(hi);
  }
  window.__priceLabel=label;
  function paint(){
    var a=parseInt(mn.value,10),b=parseInt(mx.value,10);
    var span=(MAX-MIN)||1;
    var l=((a-MIN)/span)*100,r=((b-MIN)/span)*100;
    if(fill){fill.style.left=l+'%';fill.style.width=Math.max(0,r-l)+'%'}
    if(vLo)vLo.textContent=money(a);
    if(vHi)vHi.textContent=money(b)+(b>=MAX?'+':'');
    if(mnNum&&document.activeElement!==mnNum)mnNum.value=a;
    if(mxNum&&document.activeElement!==mxNum)mxNum.value=b;
  }
  function setAnyActive(on){
    if(!anyBtn)return;
    anyBtn.classList.toggle('active',!!on);
    anyBtn.setAttribute('aria-checked',on?'true':'false');
  }
  function currentSpec(){
    var a=parseInt(mn.value,10),b=parseInt(mx.value,10);
    if(a<=MIN&&b>=MAX)return 'all';
    return a+'-'+b;
  }
  function sync(apply){
    var a=parseInt(mn.value,10),b=parseInt(mx.value,10);
    if(a>b){if(document.activeElement===mn){mx.value=a}else{mn.value=b}}
    paint();
    var spec=currentSpec();
    f.price=spec;
    setAnyActive(spec==='all');
    if(apply&&window.__applyFilter)window.__applyFilter();
  }
  mn.addEventListener('input',function(){sync(true)});
  mx.addEventListener('input',function(){sync(true)});
  mn.addEventListener('change',function(){sync(true)});
  mx.addEventListener('change',function(){sync(true)});
  function numCommit(which){
    var src=which==='min'?mnNum:mxNum;
    if(!src)return;
    var raw=src.value;
    var n=parseInt(raw,10);
    var msg='';
    if(raw===''||isNaN(n)){
      src.value=which==='min'?mn.value:mx.value;
      err('Enter a price between '+money(MIN)+' and '+money(MAX));
      sync(true);
      return;
    }
    if(n<MIN){n=MIN;msg='Minimum price adjusted to '+money(MIN)}
    if(n>MAX){n=MAX;msg='Maximum price adjusted to '+money(MAX)}
    if(which==='min'){
      mn.value=n;
      if(parseInt(mx.value,10)<n){mx.value=n;msg='Range adjusted so the minimum is not above the maximum'}
    }else{
      mx.value=n;
      if(parseInt(mn.value,10)>n){mn.value=n;msg='Range adjusted so the maximum is not below the minimum'}
    }
    if(!msg&&n!==parseInt(raw,10))msg='Price adjusted to '+money(n);
    src.blur();
    err(msg);
    sync(true);
  }
  if(mnNum)mnNum.addEventListener('change',function(){numCommit('min')});
  if(mxNum)mxNum.addEventListener('change',function(){numCommit('max')});
  if(anyBtn)anyBtn.addEventListener('click',function(){mn.value=MIN;mx.value=MAX;paint();setAnyActive(true)});
  window.__setPriceRange=function(spec){
    if(!spec||spec==='all'){mn.value=MIN;mx.value=MAX}
    else{var p=String(spec).split('-');mn.value=parseInt(p[0],10)||MIN;mx.value=parseInt(p[1],10)||MAX}
    sync(false);
  };
  window.__priceRangeReady=true;
  sync(false);
})();}catch(e){console.warn('Price range init failed:',e)}

try{(function(){
  function slugify(brand,name){return(brand+'-'+name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function fmt(n){return n?('\u20B9'+Number(n).toLocaleString('en-IN')):''}
  var szLabels=['4ml','7.5ml','10ml','20ml','30ml'];
  document.querySelectorAll('.table-wrap').forEach(function(wrap){
    var table=wrap.querySelector('.frag-table');
    if(!table)return;
    // seo-gen pre-renders the .frag-cards grid (products.json is the source of
    // truth) — only build cards dynamically when that static grid is absent
    var hasStatic=!!wrap.querySelector(':scope>.frag-cards');
    var heading=wrap.previousElementSibling;
    var division=heading?heading.textContent.trim():'';
    var cc=null;
    if(!hasStatic){
      cc=document.createElement('div');
      cc.className='frag-cards';
      cc.setAttribute('aria-label',division);
    }
    var bName='',bSrc='';
    table.querySelectorAll('tbody tr').forEach(function(row){
      var bc=row.querySelector('.brand-cell');
      if(bc){
        bName=bc.textContent.replace(/\s+/g,' ').trim();
        var img=bc.querySelector('img');
        bSrc=img?img.getAttribute('src'):'';
      }
      var fc=row.querySelector('.frag-cell');
      if(!fc)return;
      if(hasStatic){
        fc.querySelectorAll('.tag').forEach(function(t){
          if(t.textContent.trim()==='SOLD OUT')row.classList.add('pc-sold');
        });
        return;
      }
      var nameA=fc.querySelector('a');
      var fName=nameA?nameA.textContent.replace(/\s+/g,' ').trim():'';
      var gTag='',isSO=false,isCS=false,isNew=false;
      fc.querySelectorAll('.tag').forEach(function(t){
        var st=t.textContent.trim();
        if(st==='SOLD OUT'){isSO=true}
        else if(st==='COMING SOON'){isCS=true}
        else if(st==='NEW'){isNew=true}
        if(t.classList.contains('tag-men'))gTag='Men';
        else if(t.classList.contains('tag-women'))gTag='Women';
        else if(t.classList.contains('tag-unisex'))gTag='Unisex';
      });
      var cells=row.querySelectorAll('.size-cell');
      var prices=[],available=[];
      cells.forEach(function(c){
        prices.push(parseInt(c.textContent.replace(/[^0-9]/g,''),10)||0);
        available.push(!c.querySelector('s')&&!c.querySelector('.u-price'));
      });
      var ic=row.querySelector('.inspired-cell');
      var iText=ic?ic.textContent.replace(/\s+/g,' ').trim():'';
      var lc=row.querySelector('.links-cell');
      var linksHtml=lc?lc.innerHTML:'';
      var pid=bName+'|'+fName;
      var slug=nameA?nameA.getAttribute('href').replace(/^fragrance\//,'').replace(/\.html$/,''):slugify(bName,fName);
      var minAvail=null,minIdx=-1,maxIdx=-1,nAvail=0;
      for(var i=0;i<prices.length;i++){if(available[i]){if(minAvail===null||prices[i]<minAvail)minAvail=prices[i];if(minIdx<0)minIdx=i;maxIdx=i;nAvail++}}
      var badges='';
      if(isSO){badges+='<span class="pc-badge pc-badge-so">SOLD OUT</span>'}
      else if(isCS){badges+='<span class="pc-badge pc-badge-cs">COMING SOON</span>'}
      if(isNew){badges+='<span class="pc-badge pc-badge-new">NEW</span>'}
      var card=document.createElement('div');
      card.className='frag-card'+(isSO?' pc-sold':'');
      card.setAttribute('data-pid',pid);
      card.setAttribute('data-product',slug);
      card.setAttribute('data-division',division);
      for(var i=0;i<fc.attributes.length;i++){
        var a=fc.attributes[i];
        if(a.name.indexOf('data-')===0&&!card.getAttribute(a.name))card.setAttribute(a.name,a.value);
      }
        if(gTag)card.setAttribute('data-gender',gTag);
      if(isSO)row.classList.add('pc-sold');
      if(fc.getAttribute('data-added'))card.setAttribute('data-added',fc.getAttribute('data-added'));
      if(isNew)card.classList.add('pc-new');
      var famTxt=fc.getAttribute('data-family')?fc.getAttribute('data-family').split(',').slice(0,2).join(' · '):'';
      var slotInsp=(iText||'').replace(/\s+/g,' ').trim();
      var showInsp=!!(slotInsp&&slotInsp.length>1&&slotInsp!=='Original');
      var slotTxt=showInsp?slotInsp:famTxt;
      var slotHtml=slotTxt?'<span class="card-inspired pc-inspired"'+(showInsp?' title="Reminds me of: '+esc(slotInsp)+'"':'')+'>'+(showInsp?'&#8618; ':'')+esc(slotTxt)+'</span>':'';
      card.innerHTML='<div class="pc-media" role="button" tabindex="0" data-open>'
        +'<span class="pc-ph" aria-hidden="true"></span>'
        +'<img class="pc-img" alt="'+esc(fName)+'" loading="lazy" data-img-base="images/bottles/'+slug+'">'
        +badges
        +'<button type="button" class="pc-wish" aria-label="Save '+esc(fName)+'" data-wish></button>'
        +(isSO||isCS?'':'<button type="button" class="pc-cmp" aria-label="Add '+esc(fName)+' to compare" data-cmp aria-pressed="false"></button>')
        +(gTag?'<span class="pc-gender pc-gender-'+gTag.toLowerCase()+'">'+gTag+'</span>':'')
        +'</div>'
        +'<div class="card-top">'+(bSrc?'<img src="'+esc(bSrc)+'" alt="" class="card-brand-logo" loading="lazy">':'')+'<span class="card-brand-name">'+esc(bName)+'</span></div>'
        +'<button type="button" class="card-frag-name pc-name" data-open>'+esc(fName)+'</button>'
        +slotHtml
        +'<div class="pc-price-line'+(minIdx>=0?' pc-has-range':'')+'">'
        +(minIdx>=0?'<span class="pc-from"><span class="pc-fsz">'+szLabels[minIdx]+'</span><span class="pc-fw">from</span> <b>'+fmt(minAvail)+'</b></span>':'')
        +(available[5]?'<span class="pc-30">30ml '+fmt(prices[5])+'</span>':'')
        +(nAvail>1?'<span class="pc-rmax">'+szLabels[maxIdx]+' <b>'+fmt(prices[maxIdx])+'</b></span>':'')
        +'</div>'
        +(linksHtml?'<div class="card-links">'+linksHtml+'</div>':'')
        +'<button type="button" class="pc-add'+(isSO?' pc-add-so':isCS?' pc-add-cs':'')+'" data-open '+(isSO||isCS?'disabled':'')+'>'+(isSO?'SOLD OUT':isCS?'COMING SOON':'Add')+'</button>';
      cc.appendChild(card);
    });
    if(cc)wrap.appendChild(cc);
  });
  function initImg(el){
    el.classList.add('pc-img-err');
    var base=el.getAttribute('data-img-base'),exts=['.webp','.png','.jpg','.jpeg'],i=0;
    function loadNext(){
      if(!base||i>=exts.length)return;
      var im=new Image();
      im.onload=function(){
        el.src=im.src;
        if(exts[i-1]==='.webp'){
          el.srcset=base+'-500.webp 500w, '+base+'.webp 1024w';
          el.sizes='152px';
        }
        el.classList.remove('pc-img-err');el.classList.add('loaded');var ph=el.parentElement&&el.parentElement.querySelector('.pc-ph');if(ph)ph.style.display='none'
      };
      im.onerror=loadNext;
      im.src=base+exts[i++];
    }
    loadNext();
  }
  var io='IntersectionObserver' in window?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){initImg(e.target);io.unobserve(e.target)}});
  },{rootMargin:'200px'}):null;
  document.querySelectorAll('.pc-img').forEach(function(el){if(io)io.observe(el);else initImg(el)});
  var brandTrack=document.getElementById('mobileBrandTrack');
  if(brandTrack&&brandTrack.children.length){
    brandTrack.addEventListener('click',function(e){
      var chip=e.target.closest('.mobile-brand-chip');if(!chip)return;
      var brand=chip.getAttribute('data-brand');
      var card=Array.prototype.slice.call(document.querySelectorAll('.frag-card')).find(function(c){var n=c.querySelector('.card-brand-name');return n&&n.textContent.trim()===brand&&c.style.display!=='none'});
      if(card)card.scrollIntoView({behavior:'smooth',block:'center'});
    });
  }
  function wireRail(track){
    if(!track)return;
    // Task 5: gold '01/12 →' counter that follows the scroll-snap position
    var cnt=document.querySelector('[data-rail-count="'+track.id+'"]');
    function syncCount(){
      if(!cnt)return;
      var n=track.children.length, w=track.clientWidth||1, i=Math.round(track.scrollLeft/w)+1;
      if(i<1)i=1; if(i>n)i=n;
      cnt.textContent=(i<10?'0':'')+i+'/'+(n<10?'0':'')+n+' \u2192';
    }
    if(cnt){track.addEventListener('scroll',syncCount,{passive:true});syncCount();}
    track.addEventListener('click',function(e){
      var f=e.target.closest('.feat-card,.best-card');if(!f)return;
      var pid=f.getAttribute('data-pid');
      var card=pid?document.querySelector('.frag-card[data-pid="'+pid+'"]'):null;
      if(!card)return;
      card.scrollIntoView({behavior:'smooth',block:'center'});
      var opener=card.querySelector('[data-open]');
      if(opener)setTimeout(function(){opener.click()},350);
    });
  }
  wireRail(document.getElementById('featuredTrack'));
  wireRail(document.getElementById('bestsellersTrack'));
  function wishIds(){try{return JSON.parse(localStorage.getItem('iram_wishlist')||'[]')}catch(e){return[]}}
  function syncWishes(){var on={};wishIds().forEach(function(id){on[id]=true});document.querySelectorAll('.frag-card').forEach(function(card){var btn=card.querySelector('[data-wish]');if(btn)btn.classList.toggle('active',!!on[card.getAttribute('data-product')])})}
  syncWishes();
  document.addEventListener('click',function(e){var b=e.target.closest('[data-wish]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();var card=b.closest('.frag-card'),id=card&&card.getAttribute('data-product');if(!id)return;var ids=wishIds(),at=ids.indexOf(id);if(at>-1)ids.splice(at,1);else ids.push(id);try{localStorage.setItem('iram_wishlist',JSON.stringify(ids))}catch(e){}syncWishes();if(window.__syncWishlist)window.__syncWishlist();if(window.__toast){var nm=(card.querySelector('.card-frag-name')||{textContent:''}).textContent.trim();window.__toast(nm+(at>-1?' removed from':' saved to')+' wishlist')}});
  var total=document.querySelectorAll('.frag-card').length,count=document.getElementById('mobileCatalogueCount');if(count)count.textContent=total+'+ fragrances';
})();}catch(e){console.warn('Mobile cards init failed:',e)}

try{(function(){
  var listOverlay=document.getElementById('pcListOverlay');
  var wishSheet=document.getElementById('pcWishSheet'),wishBody=document.getElementById('pcWishBody');
  var cmpSheet=document.getElementById('pcCmpSheet'),cmpBody=document.getElementById('pcCmpBody');
  if(!listOverlay||!wishSheet||!cmpSheet)return;
  var WISH='iram_wishlist',CMP='iram_compare',MAXCMP=4;
  var SIZES=['4ml','7.5ml','10ml','20ml','30ml'];
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function fmt(n){return n?('\u20B9'+Number(n).toLocaleString('en-IN')):''}
  function read(k){try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(e){return[]}}
  function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function prodOf(id){
    if(!id)return null;
    var P=window._products||{};
    if(P[id])return P[id];
    var card=document.querySelector('.frag-card[data-product="'+id+'"]');
    var pid=card&&card.getAttribute('data-pid');
    return pid&&P[pid]?P[pid]:null;
  }
  function cheapest(d){
    if(!d)return null;
    var best=null;
    (d.prices||[]).forEach(function(p,i){if(d.available[i]&&p>0&&(best===null||p<best.price))best={price:p,i:i}});
    if(best===null)return null;
    best.size=SIZES[best.i]||'4ml';
    return best;
  }
  function thumbOf(id){
    var card=null;
    if(id.indexOf('|')>-1)card=document.querySelector('.frag-card[data-pid="'+id.replace(/"/g,'')+'"]');
    if(!card)card=document.querySelector('.frag-card[data-product="'+id+'"]');
    if(card){
      var img=card.querySelector('.pc-img[data-img-base]');
      if(img)return img.getAttribute('data-img-base')+'.png';
    }
    return '';
  }
  function open(sheet){
    listOverlay.classList.add('open');
    sheet.classList.add('open');
    document.body.classList.add('pc-lock');
    var c=sheet.querySelector('.pc-sheet-close');if(c)c.focus();
  }
  function closeAll(){
    listOverlay.classList.remove('open');
    wishSheet.classList.remove('open');
    cmpSheet.classList.remove('open');
    document.body.classList.remove('pc-lock');
  }
  function syncCmpBtns(){
    var on={};read(CMP).forEach(function(id){on[id]=true});
    document.querySelectorAll('.frag-card [data-cmp]').forEach(function(b){
      var card=b.closest('.frag-card'),id=card&&card.getAttribute('data-pid');
      var sel=!!(id&&on[id]);
      b.classList.toggle('active',sel);
      b.setAttribute('aria-pressed',sel?'true':'false');
    });
  }
  function rowHtml(id,kind){
    var d=prodOf(id);
    if(!d)return '';
    var c=cheapest(d);
    var img=thumbOf(id);
    var stock=d.isSoldOut?'<span class="lt-out">Sold out</span>':d.isComingSoon?'<span class="lt-soon">Coming soon</span>':'';
    var price=c?fmt(c.price)+' <small>/ '+c.size+'</small>':stock;
    var acts='';
    if(kind==='wish'){
      acts='<button type="button" class="lt-act" data-lt-move="'+esc(id)+'"'+(c?'':' disabled')+'>Move to cart</button>'
        +'<button type="button" class="lt-act lt-ghost" data-lt-drop="'+esc(id)+'" aria-label="Remove from wishlist">Remove</button>';
    }else{
      acts='<button type="button" class="lt-act" data-lt-add="'+esc(id)+'"'+(c?'':' disabled')+'>Add</button>'
        +'<button type="button" class="lt-act lt-ghost" data-lt-un="'+esc(id)+'" aria-label="Remove from compare">Remove</button>';
    }
    return '<div class="lt-row'+(d.isSoldOut?' pc-sold':'')+'" data-lt-id="'+esc(id)+'">'
      +'<span class="lt-thumb">'+(img?'<img src="'+esc(img)+'" alt="" loading="lazy">':'')+'</span>'
      +'<span class="lt-meta"><b>'+esc(d.frag)+'</b><small>'+esc(d.brand)+(d.gender?' · '+esc(d.gender):'')+'</small><span class="lt-price">'+price+'</span></span>'
      +'<span class="lt-acts">'+acts+'</span></div>';
  }
  function renderWish(){
    var ids=read(WISH).filter(function(id){return prodOf(id)});
    wishBody.innerHTML=ids.length?ids.map(function(id){return rowHtml(id,'wish')}).join(''):'<div class="cart-empty">Your wishlist is empty<br><small>Tap the ♥ on any fragrance to save it.</small></div>';
    var t=document.getElementById('pcWishTitle');
    if(t)t.textContent=ids.length?'Wishlist ('+ids.length+')':'Wishlist';
  }
  function renderCmp(){
    var ids=read(CMP).filter(function(id){return prodOf(id)});
    var cnt=document.getElementById('pcCmpCount');
    if(cnt)cnt.textContent=ids.length?'('+ids.length+'/'+MAXCMP+')':'';
    if(!ids.length){
      cmpBody.innerHTML='<div class="cart-empty">Nothing to compare yet<br><small>Add up to 4 fragrances using the ⇄ button.</small></div>';
      return;
    }
    var rows=ids.map(function(id){return rowHtml(id,'cmp')}).join('');
    var prods=ids.map(function(id){return prodOf(id)}).filter(Boolean);
    var grid='<div class="lt-specs"><table class="lt-table"><tbody>'
      +specRow('Brand',prods.map(function(p){return p.brand}))
      +specRow('Gender',prods.map(function(p){return p.gender||'—'}))
      +specRow('Inspired by',prods.map(function(p){return p.inspired||'—'}))
      +specRow('Size range',prods.map(function(p){
        var ok=(p.available||[]).filter(Boolean).length;
        return ok?ok+' sizes':'—';
      }))
      +specRow('From',prods.map(function(p){var c=cheapest(p);return c?fmt(c.price):'—'}))
      +specRow('30ml',prods.map(function(p){return (p.available||[])[5]?fmt((p.prices||[])[5]):'—'}))
      +'</tbody></table></div>';
    cmpBody.innerHTML=rows+grid;
  }
  function specRow(label,vals){
    if(!vals.length)return '';
    return '<tr><th scope="row">'+esc(label)+'</th>'+vals.map(function(v){return '<td>'+esc(v)+'</td>'}).join('')+'</tr>';
  }
  window.__openWishlist=function(){renderWish();open(wishSheet)};
  window.__openCompare=function(){renderCmp();open(cmpSheet)};
  window.__syncCompare=syncCmpBtns;
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-cmp]');
    if(b){
      e.preventDefault();e.stopImmediatePropagation();
      var card=b.closest('.frag-card'),id=card&&card.getAttribute('data-pid');
      if(!id)return;
      var ids=read(CMP).filter(function(x){return prodOf(x)});
      var at=ids.indexOf(id);
      if(at>-1)ids.splice(at,1);
      else if(ids.length>=MAXCMP){ids.shift();ids.push(id)}
      else ids.push(id);
      write(CMP,ids);
      syncCmpBtns();
      if(cmpSheet.classList.contains('open'))renderCmp();
      if(window.__toast){
        var nm2=(card.querySelector('.card-frag-name')||{textContent:''}).textContent.trim();
        window.__toast(at>-1?nm2+' removed from compare':ids.length+' of '+MAXCMP+' in compare');
      }
      return;
    }
    var t=e.target.closest('[data-lt-move],[data-lt-add]');
    if(t){
      var pid=t.getAttribute('data-lt-move')||t.getAttribute('data-lt-add');
      var d=prodOf(pid),c=d&&cheapest(d);
      if(d&&c&&window.__iramAddToCart){
        window.__iramAddToCart(d.brand,d.frag,c.size,c.price,d.qty||1,d.id);
        t.textContent='Added ✓';t.disabled=true;
        setTimeout(function(){t.textContent='Move to cart';t.disabled=false},1400);
      }
      return;
    }
    var dd=e.target.closest('[data-lt-drop],[data-lt-un]');
    if(dd){
      var pid2=dd.getAttribute('data-lt-drop')||dd.getAttribute('data-lt-un');
      var key=dd.hasAttribute('data-lt-drop')?WISH:CMP;
      write(key,read(key).filter(function(x){return x!==pid2}));
      if(key===WISH){renderWish();syncWish()}
      else{renderCmp();syncCmpBtns()}
      return;
    }
  });
  function syncWish(){
    var on={};read(WISH).forEach(function(id){on[id]=true});
    document.querySelectorAll('.frag-card').forEach(function(card){var btn=card.querySelector('[data-wish]');if(btn)btn.classList.toggle('active',!!on[card.getAttribute('data-product')])});
  }
  window.__syncWishlist=syncWish;
  document.getElementById('pcWishClose').addEventListener('click',closeAll);
  document.getElementById('pcCmpClose').addEventListener('click',closeAll);
  listOverlay.addEventListener('click',closeAll);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&listOverlay.classList.contains('open'))closeAll()});
  setTimeout(syncCmpBtns,0);
})();}catch(e){console.warn('Wishlist/Compare init failed:',e)}

try{(function(){
  var CATS=['brand','gender','scent','season','occasion','time','weather','mood','family','stock','price'];
  var bar=document.getElementById('filterBar');
  var panel=document.getElementById('filterPanel');
  if(!panel)return;
  var body=document.getElementById('filterPanelBody');
  var panelHome=panel.parentElement,panelNext=panel.nextSibling;
  var sheet=document.getElementById('pcFilterSheet');
  var fb=document.getElementById('pcFilterBody');
  var overlay=document.getElementById('pcFilterOverlay');
  var btn=document.getElementById('pcFilterBtn');
  var brandBtn=document.getElementById('pcBrandBtn');
  var trig=document.getElementById('filterTrigger');
  var closeBtn=document.getElementById('pcFilterClose');
  var panelX=document.getElementById('filterPanelX');
  var countEl=document.getElementById('pcFilterCount');
  var trigN=document.getElementById('filterTriggerN');
  var cntDesk=document.getElementById('filterCount');
  var cntMob=document.getElementById('filterCountMobile');
  var chipBoxDesk=document.getElementById('filterChips');
  var chipBoxMob=document.getElementById('filterChipsMobile');
  var chipBoxPanel=document.getElementById('filterPanelChips');
  var clearDesk=document.getElementById('filterClear');
  var clearMob=document.getElementById('filterClearMobile');
  var applyBtn=document.getElementById('filterApply');
  function isSheetOpen(){return sheet&&sheet.classList.contains('open')}
  function activeList(){
    var st=window.__filterState||{},out=[];
    for(var i=0;i<CATS.length;i++){
      var v=st[CATS[i]];
      if(v&&v!=='all'){
        var b,label;
        if(CATS[i]==='price'){
          b=body.querySelector('#filterPriceGroup .filter-btn[data-filter="all"]');
          label=window.__priceLabel?window.__priceLabel(v):v;
        }else{
          b=body.querySelector('.filter-btn[data-'+CATS[i]+'="'+v+'"]');
          label=b?b.textContent.trim():v;
        }
        out.push({cat:CATS[i],val:v,btn:b,label:label});
      }
    }
    return out;
  }
  function resultCount(){
    var act=activeList();
    if(!act.length)return document.querySelectorAll('.table-wrap .frag-cell').length;
    return document.querySelectorAll('#filterResults tbody tr').length;
  }
  function clearAll(){
    for(var g=0;g<24;g++){
      var a=activeList();
      if(!a.length)return;
      var first=a[0];
      if(first.btn&&first.btn.hasAttribute('data-toggle')){first.btn.click();continue}
      var any=first.btn&&first.btn.parentElement.querySelector('.filter-btn[data-filter="all"]');
      if(!any)return;
      any.click();
    }
  }
  function chipHtml(a){
    return '<button type="button" class="filter-chip" data-cat="'+a.cat+'" data-val="'+a.val+'" aria-label="Remove filter '+a.label+'" title="Remove '+a.label+'">'+a.label+'<span class="filter-chip-x" aria-hidden="true">&times;</span></button>';
  }
  function renderChips(list,box){
    if(!box)return;
    if(!list.length){box.innerHTML='';box.hidden=true;return}
    box.innerHTML=list.map(chipHtml).join('');
    box.hidden=false;
  }
  function setText(el,txt){if(el)el.textContent=txt}
  function updateUI(){
    var act=activeList();
    var n=act.length;
    var total=resultCount();
    if(countEl){countEl.textContent=n;countEl.hidden=!n}
    if(trigN){trigN.textContent=n;trigN.hidden=!n}
    if(btn)btn.classList.toggle('active',n>0);
    if(trig)trig.classList.toggle('active',n>0);
    if(brandBtn)brandBtn.classList.toggle('active',(window.__filterState||{}).brand!=='all');
    var label=n?(total===1?'1 fragrance found':total+' fragrances found'):(total===1?'1 fragrance':total+' fragrances');
    setText(cntDesk,label);
    setText(cntMob,label);
    if(clearMob)clearMob.hidden=!n;
    renderChips(act,chipBoxDesk);
    renderChips(act,chipBoxMob);
    renderChips(act,chipBoxPanel);
    if(applyBtn){
      applyBtn.textContent=n?(total===1?'Show 1 fragrance':'Show '+total+' fragrances'):'Show all fragrances';
      applyBtn.disabled=!total;
    }
    var groups=body.querySelectorAll('.filter-opts');
    for(var i=0;i<groups.length;i++){
      var opts=groups[i].querySelectorAll('.filter-btn');
      for(var j=0;j<opts.length;j++)opts[j].setAttribute('aria-checked',opts[j].classList.contains('active')?'true':'false');
    }
    var stockBtn=document.getElementById('filterStock');
    if(stockBtn)stockBtn.setAttribute('aria-checked',stockBtn.classList.contains('active')?'true':'false');
    var st=window.__filterState||{};
    var gRows=body.querySelectorAll('.filter-group[data-cat]');
    for(var gi=0;gi<gRows.length;gi++){
      var gb=gRows[gi].querySelector('.filter-group-n');
      if(!gb)continue;
      var gcat=gRows[gi].getAttribute('data-cat');
      var gOn=!!st[gcat]&&st[gcat]!=='all';
      gb.hidden=!gOn;
      gb.textContent=gOn?'1':'';
    }
    var emptyEl=document.getElementById('filterEmpty');
    if(emptyEl)emptyEl.hidden=!(n>0&&total===0);
    var resEl=document.getElementById('filterResults');
    if(resEl&&n>0&&total===0)resEl.style.display='none';
  }
  function onChip(e){
    var c=e.target.closest('.filter-chip');
    if(!c)return;
    var b;
    if(c.dataset.cat==='price'){
      b=body.querySelector('#filterPriceGroup .filter-btn[data-filter="all"]');
    }else{
      b=body.querySelector('.filter-btn[data-'+c.dataset.cat+'="'+c.dataset.val+'"]');
    }
    if(!b)return;
    if(b.hasAttribute('data-toggle')){if(b.classList.contains('active'))b.click();return}
    var any=b.parentElement.querySelector('.filter-btn[data-filter="all"]');
    if(any)any.click();
  }
  [chipBoxDesk,chipBoxMob,chipBoxPanel].forEach(function(b){if(b)b.addEventListener('click',onChip)});
  if(clearDesk)clearDesk.addEventListener('click',clearAll);
  if(clearMob)clearMob.addEventListener('click',clearAll);
  var emptyClear=document.getElementById('filterEmptyClear');
  if(emptyClear)emptyClear.addEventListener('click',clearAll);
  function setExpanded(v){
    if(trig)trig.setAttribute('aria-expanded',v?'true':'false');
    if(btn)btn.setAttribute('aria-expanded',v?'true':'false');
    if(brandBtn)brandBtn.setAttribute('aria-expanded',v?'true':'false');
  }
  function toSheet(){if(panel.parentElement!==fb)fb.appendChild(panel)}
  function toHome(){if(panel.parentElement===fb&&panelHome)panelHome.insertBefore(panel,panelNext)}
  var draftSnap=null;
  function snapState(){
    var s={},st=window.__filterState||{};
    for(var k in st)s[k]=st[k];
    return s;
  }
  function restoreState(snap){
    var st=window.__filterState||{};
    Object.keys(snap).forEach(function(k){
      if(st[k]===snap[k])return;
      if(k==='price'){if(window.__setPriceRange)window.__setPriceRange(snap[k]);return}
      if(k==='stock'){
        var sb=body.querySelector('.filter-btn[data-stock="instock"]');
        if(sb){
          var want=snap[k]==='instock';
          if(sb.classList.contains('active')!==want)sb.click();
        }
        return;
      }
      var sel=snap[k]==='all'?null:body.querySelector('.filter-btn[data-'+k+'="'+String(snap[k]).replace(/"/g,'&quot;')+'"]');
      var grp=sel?sel.parentElement:body.querySelector('.filter-group[data-cat="'+k+'"]');
      var any=grp&&grp.querySelector('.filter-btn[data-filter="all"]');
      if(any)any.click();
    });
    if(window.__applyFilter)window.__applyFilter();
  }
  function openSheet(){
    closePanel(false);
    toSheet();
    draftSnap=snapState();
    window.__filterDraftActive=true;
    sheet.classList.add('open');
    overlay.classList.add('open');
    document.body.classList.add('pc-lock');
    setExpanded(true);
    if(closeBtn)closeBtn.focus();
  }
  function closeSheet(commit){
    if(!commit&&draftSnap)restoreState(draftSnap);
    draftSnap=null;
    window.__filterDraftActive=false;
    toHome();
    sheet.classList.remove('open');
    overlay.classList.remove('open');
    document.body.classList.remove('pc-lock');
    setExpanded(false);
    if(btn)btn.focus();
    if(window.__syncUrl)window.__syncUrl();
  }
  function fitPanel(){
    if(!panel||panel.hidden)return;
    panel.style.maxHeight='';
    if(window.innerWidth<=1023)return;
    var host=document.getElementById('filterPanelHost');
    if(!host)return;
    var top=host.getBoundingClientRect().bottom+8;
    var avail=window.innerHeight-top-12;
    if(avail>180)panel.style.maxHeight=Math.min(580,Math.floor(avail))+'px';
  }
  function openPanel(){
    if(isSheetOpen())return;
    panel.hidden=false;
    fitPanel();
    setExpanded(true);
    panel.focus();
  }
  function closePanel(refocus){
    if(panel.hidden)return;
    panel.hidden=true;
    setExpanded(false);
    if(refocus&&trig)trig.focus();
  }
  if(btn)btn.addEventListener('click',function(e){e.preventDefault();openSheet()});
  function openBrandFilters(e){
    if(e){e.preventDefault();e.stopPropagation()}
    var mob=window.innerWidth<=1023;
    if(mob)openSheet();else openPanel();
    setTimeout(function(){
      var g=document.getElementById('filterBrandGroup');
      if(!g)return;
      if(window.__setFilterGroupOpen)window.__setFilterGroupOpen('brand',true);
      g.scrollIntoView({block:'start',behavior:'smooth'});
      var first=g.querySelector('.filter-btn:not(.active)');
      if(first&&mob===false)first.focus();
    },80);
  }
  if(brandBtn)brandBtn.addEventListener('click',openBrandFilters);
  var navBrand=document.getElementById('desktopNavBrands');
  if(navBrand)navBrand.addEventListener('click',openBrandFilters);
  if(trig)trig.addEventListener('click',function(e){
    e.preventDefault();
    e.stopPropagation();
    if(panel.hidden)openPanel();else closePanel(true);
  });
  if(closeBtn)closeBtn.addEventListener('click',function(){closeSheet()});
  if(panelX)panelX.addEventListener('click',function(){if(isSheetOpen())closeSheet();else closePanel(true)});
  if(applyBtn)applyBtn.addEventListener('click',function(){if(isSheetOpen())closeSheet(true);else closePanel(true)});
  if(overlay)overlay.addEventListener('click',function(){closeSheet()});
  document.addEventListener('click',function(e){
    if(panel.hidden||isSheetOpen())return;
    if(!e.target||!e.target.isConnected)return;
    if(bar.contains(e.target)||(trig&&trig.contains(e.target)))return;
    closePanel(false);
  });
  function trapTab(e,box){
    if(e.key!=='Tab')return;
    var f=box.querySelectorAll('a[href],button:not([disabled]),select:not([disabled]),input,[tabindex]:not([tabindex="-1"])');
    if(!f.length)return;
    var first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){
      if(isSheetOpen()){closeSheet();return}
      if(!panel.hidden){closePanel(true);return}
    }
    if(e.key==='Tab'){
      if(isSheetOpen())trapTab(e,sheet);
      else if(!panel.hidden)trapTab(e,panel);
    }
  });
  window.addEventListener('resize',function(){
    if(window.innerWidth>1023){
      if(isSheetOpen())closeSheet();
      toHome();
      closePanel(false);
    }else if(!isSheetOpen()&&!panel.hidden){
      closePanel(false);
    }
  });
  window.__onFilterChange=updateUI;
  updateUI();
})();}catch(e){console.warn('Filter sheet init failed:',e)}

try{(function(){
  var sel=document.getElementById('pcSort');
  if(!sel)return;
  function pcCost(d){
    var cost=null;
    if(d&&d.prices){
      for(var i=0;i<d.prices.length;i++){
        if(d.available[i]&&(cost===null||d.prices[i]<cost))cost=d.prices[i];
      }
    }
    return cost;
  }
  function pcStatusRank(el){
    // featured order: in-stock first, coming soon next, sold out last
    var st=el.getAttribute('data-status');
    if(!st){ var d=(window._products||{})[el.getAttribute('data-pid')]; if(d)st=d.isSoldOut?'soldout':d.isComingSoon?'coming':'instock'; }
    return st==='soldout'?2:st==='coming'?1:0;
  }
  function pcCompare(mode){
    return function(a,b){
      if(mode==='low')return (a._pcCost===null?1e9:a._pcCost)-(b._pcCost===null?1e9:b._pcCost);
      if(mode==='high')return (b._pcCost===null?-1:b._pcCost)-(a._pcCost===null?-1:a._pcCost);
      if(mode==='name')return a._pcName<b._pcName?-1:a._pcName>b._pcName?1:0;
      if(mode==='new')return b._pcAdded<a._pcAdded?-1:b._pcAdded>a._pcAdded?1:0;
      return 0;
    };
  }
  // desktop catalogue: sort product rows GLOBALLY across the whole table (all
  // brand blocks). Brand labels (.brand-cell) and their .brand-sep top border are
  // hidden while a global sort is active; the pristine order + labels come back
  // for the default "Recommended" view.
  function sortTable(table,mode){
    if(!table._pcOrig){
      // snapshot the pristine row order once (rows can move between tbodies)
      var snap=[];
      Array.prototype.slice.call(table.querySelectorAll('tbody')).forEach(function(tb){
        Array.prototype.slice.call(tb.children).forEach(function(r){
          snap.push({row:r,tb:tb,sep:r.classList.contains('brand-sep')});
        });
      });
      table._pcOrig=snap;
    }
    var orig=table._pcOrig;
    if(!orig.length)return;
    // always start from the pristine arrangement (restores parents, order, labels)
    var parents=[],groups=[];
    orig.forEach(function(e){
      var found=-1;
      for(var i=0;i<parents.length;i++){if(parents[i]===e.tb){found=i;break}}
      if(found<0){parents.push(e.tb);groups.push([]);found=parents.length-1}
      e.row.style.display='';
      if(e.sep)e.row.classList.add('brand-sep');
      var bc=e.row.querySelector('.brand-cell');
      if(bc)bc.style.display='';
      groups[found].push(e.row);
    });
    for(var gi=0;gi<parents.length;gi++){
      for(var ri=0;ri<groups[gi].length;ri++)parents[gi].appendChild(groups[gi][ri]);
    }
    if(mode==='featured'){
      for(var gi2=0;gi2<groups.length;gi2++){
        var rows=groups[gi2];
        var before={}; rows.forEach(function(r,i){before[r]=i});
        rows.slice().sort(function(a,b){return (pcStatusRank(a)-pcStatusRank(b))||(before[a]-before[b])}).forEach(function(r){parents[gi2].appendChild(r)});
      }
      return;
    }
    var products=[];
    orig.forEach(function(e){
      var cell=e.row.querySelector('.frag-cell');
      if(!cell)return;
      var d=(window._products||{})[cell.getAttribute('data-pid')];
      e.row._pcCost=pcCost(d);
      var a=cell.querySelector('a[href*="fragrance/"]');
      e.row._pcName=a?a.textContent.trim().toLowerCase():'';
      e.row._pcAdded=cell.getAttribute('data-added')||'';
      products.push(e.row);
    });
    products.sort(pcCompare(mode));
    orig.forEach(function(e){
      var bc=e.row.querySelector('.brand-cell');
      if(bc)bc.style.display='none';
      e.row.classList.remove('brand-sep');
    });
    var mainTb=orig[0].tb;
    products.forEach(function(r){mainTb.appendChild(r)});
  }
  function applySort(mode){
    var cmp=pcCompare(mode);
    document.querySelectorAll('.frag-cards').forEach(function(grid){
      var cards=Array.prototype.slice.call(grid.querySelectorAll('.frag-card'));
      cards.forEach(function(c){
        c._pcCost=pcCost(c._cartData);
        var nm=c.querySelector('.card-frag-name');
        c._pcName=nm?nm.textContent.trim().toLowerCase():'';
        c._pcAdded=c.getAttribute('data-added')||'';
      });
      if(mode==='featured'){
        var idx={}; cards.forEach(function(c,i){idx[c]=i});
        cards.slice().sort(function(a,b){return (pcStatusRank(a)-pcStatusRank(b))||(idx[a]-idx[b])}).forEach(function(c,i){c.style.order=i});
      }else{
        cards.sort(cmp);
        cards.forEach(function(c,i){c.style.order=i});
      }
    });
    if(window.innerWidth>1023){
      document.querySelectorAll('.table-wrap>.frag-table').forEach(function(t){sortTable(t,mode)});
      if(window.__applyFilter)window.__applyFilter();
    }
  }
  window.__applySort=applySort;
  function syncSort(v){
    if(sel.value!==v)sel.value=v;
    var b=document.getElementById('filterSort');
    if(b&&b.value!==v)b.value=v;
  }
  window.__syncSort=syncSort;
  sel.addEventListener('change',function(){applySort(sel.value);syncSort(sel.value)});
  var bs=document.getElementById('filterSort');
  if(bs)bs.addEventListener('change',function(){applySort(bs.value);syncSort(bs.value)});
})();}catch(e){console.warn('Sort init failed:',e)}

try{(function(){
  var ORDER=['brand','gender','scent','season','occasion','time','weather','mood','family','stock','price'];
  function writeUrl(){
    try{
      if(window.__filterDraftActive)return;
      var st=window.__filterState||{},q=[];
      ORDER.forEach(function(k){if(st[k]&&st[k]!=='all')q.push(k+'='+encodeURIComponent(st[k]))});
      if(st.price&&st.price!=='all')q.push('price='+encodeURIComponent(st.price));
      var ss=document.getElementById('filterSort');
      if(ss&&ss.value&&ss.value!=='featured')q.push('sort='+ss.value);
      var url=location.pathname+(q.length?'?'+q.join('&'):'')+location.hash;
      history.replaceState(null,'',url);
    }catch(e){}
  }
  window.__syncUrl=writeUrl;
  var prev=window.__onFilterChange;
  window.__onFilterChange=function(){if(prev)prev();writeUrl()};
  ['filterSort','pcSort'].forEach(function(id){
    var el=document.getElementById(id);
    if(el)el.addEventListener('change',function(){setTimeout(writeUrl,0)});
  });
  function readUrl(){
    try{
      var q=new URLSearchParams(location.search);
      if(!q.toString())return;
      var body=document.getElementById('filterPanelBody');
      if(!body)return;
      var clicked=false;
      ORDER.forEach(function(k){
        var v=q.get(k);if(!v)return;
        var b=body.querySelector('.filter-btn[data-'+k+'="'+v.replace(/"/g,'&quot;')+'"]');
        if(b){b.click();clicked=true}
      });
      var price=q.get('price');
      if(price&&/^\d+-\d+$/.test(price)){if(window.__setPriceRange)window.__setPriceRange(price);if(window.__applyFilter)window.__applyFilter();clicked=true}
      var sort=q.get('sort');
      if(sort){
        ['filterSort','pcSort'].forEach(function(id){var s=document.getElementById(id);if(s&&s.querySelector('option[value="'+sort+'"]'))s.value=sort});
        if(window.__applySort)window.__applySort(sort);
        if(window.__syncSort)window.__syncSort(sort);
      }
      if(window.__expandFilterGroupsForState)window.__expandFilterGroupsForState();
      writeUrl();
    }catch(e){console.warn('URL restore failed:',e)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',readUrl);else readUrl();
})();}catch(e){console.warn('URL sync init failed:',e)}

try{(function(){
  var sizes=['4ml','7.5ml','10ml','20ml','30ml'];
  var attrs=['scent','season','occasion','time','weather','mood','family'];
  var _products={};
  // registry is built from the inline products payload (products.json via
  // seo-gen) instead of scraping the table DOM — one source of truth
  function dec(s){return String(s==null?'':s).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&')}
  var list=window.__PRODUCTS||[];
  if(!list.length)throw new Error('window.__PRODUCTS missing');
  list.forEach(function(p){
    var prices=[],available=[];
    sizes.forEach(function(sz){
      var k=sz.replace('ml','');
      prices.push(p.prices[k]||0);
      available.push(p.statusPerSize[k]==='ok');
    });
    var data={id:p.key,brand:p.brand,frag:p.name,gender:p.gender||'',badges:(p.tags||[]).join(' '),prices:prices,retailPrice:p.retailPrice||0,retailLabel:p.retailLabel||'',retailSize:p.retailSize||'',mrp:p.mrp||0,available:available,inspired:dec(p.inspired||''),links:p.links||'',attrs:{},isSoldOut:p.status==='soldout',isComingSoon:p.status==='coming'};
    attrs.forEach(function(a){if(p[a])data.attrs[a]=p[a].split(',')});
    _products[p.key]=data;
  });

  document.querySelectorAll('.frag-table').forEach(function(table){
    var curBrand='';
    table.querySelectorAll('tbody tr').forEach(function(row){
      var bc=row.querySelector('.brand-cell');
      if(bc)curBrand=bc.textContent.trim();
      var fc=row.querySelector('.frag-cell');
      if(!fc)return;
      var cartBtn=document.createElement('button');
      cartBtn.className='cart-btn';
      cartBtn.innerHTML='\uD83D\uDED2 Add to Cart';
      fc.appendChild(cartBtn);
      var pid=fc.getAttribute('data-pid');
      if(!pid){
        var nameA=fc.querySelector('a');
        var fragName=nameA?nameA.textContent.replace(/\s+/g,' ').trim():'';
        pid=curBrand+'|'+fragName;
      }
      var data=_products[pid];
      if(!data){console.warn('[Cart] no registry entry for',pid);return}
      fc._cartData=data;
      fc.setAttribute('data-pid',pid);
      if(data.gender)fc.setAttribute('data-gender',data.gender);
      if(data.isSoldOut||data.isComingSoon){cartBtn.disabled=true;cartBtn.textContent=data.isComingSoon?'Coming soon':'Sold out';cartBtn.classList.add('cart-btn-so')}
    });
  });

  document.querySelectorAll('.frag-card').forEach(function(card){
    var pid=card.getAttribute('data-pid');
    if(!pid){
      var bn=card.querySelector('.card-brand-name');
      var fn=card.querySelector('.card-frag-name');
      if(!bn||!fn)return;
      pid=bn.textContent.trim()+'|'+fn.textContent.trim();
    }
    if(_products[pid]){card._cartData=_products[pid];card.setAttribute('data-pid',pid)}
  });

  window._products=_products;
})();}catch(e){console.warn('Cart data init failed:',e)}
try{(function(){
  if(!window._products)return;
  // 4ml is a real bottle size in the shop (not the old 3ml option), so the
  // registry needs it in its size list or cart items are dropped as unavailable.
  var defs=[
    ['Plastic Atomizer Bottle',{0:35,1:35,2:35}],
    ['Metal Black Atomizer Bottle',{0:45,1:45,2:45,3:48}],
    ['Metal Gold Atomizer Bottle',{0:45,1:45,2:45,3:48}],
    ['Round Gold Bottle',{4:50}],
    ['Round Black Bottle',{4:50}],
    ['Square Gold Bottle',{5:55}],
    ['Square Black Bottle',{5:55}],
    ['Oval Gold Bottle',{5:55}],
    ['Oval Black Bottle',{5:55}],
    ['Crimp Tool',{0:150,1:150,2:150,3:150,4:150,5:150}],
    ['Plastic Atomizer Bottle 4ml',{6:35}],
    ['Metal Black Atomizer Bottle 4ml',{6:45}]
  ];
  for(var i=0;i<defs.length;i++){
    var name=defs[i][0],slots=defs[i][1];
    var prices=[0,0,0,0,0,0,0],available=[false,false,false,false,false,false,false];
    for(var k in slots){prices[k]=slots[k];available[k]=true}
    window._products['Bottles|'+name]={id:'Bottles|'+name,brand:'Bottles',frag:name,gender:'',badges:'',prices:prices,available:available,inspired:'',links:'',attrs:{},isSoldOut:false,isComingSoon:false};
  }
})();}catch(e){console.warn('Bottle registry init failed:',e)}
try{(function(){
  var vials=window.__VIALS||[];
  for(var i=0;i<vials.length;i++){
    var v=vials[i],available=v.status!=='soldout',prices=[available?v.price:0,0,0,0,0,0],slots=[available,false,false,false,false,false];
    window._products['Vials|'+v.id]={id:'Vials|'+v.id,brand:'Vials',frag:v.brand+' '+v.name,gender:'',badges:'',prices:prices,available:slots,inspired:'',links:'',attrs:{},isSoldOut:!available,isComingSoon:v.status==='coming'};
  }
})();}catch(e){console.warn('Vial registry init failed:',e)}
try{(function(){
  var cart=[];
  try{var _raw=localStorage.getItem('iram_cart');cart=_raw?JSON.parse(_raw):[]}catch(e){cart=[]}
  if(!Array.isArray(cart))cart=[];
  var sizes=['4ml','7.5ml','10ml','20ml','30ml'];
  (function reconcileCart(){
    var data=window._products||{};
    if(!data||!Object.keys(data).length)return;
    var changed=false,unavailableCount=0,repriced=0,kept=[];
    for(var ri=0;ri<cart.length;ri++){
      var it=cart[ri];
      if(!it||typeof it!=='object'||!it.brand||!it.frag){changed=true;continue}
      var d=productLookup(it.brand,it.frag,it.pid);
      // normalise the stored id so it survives renames of the display name
      if(d&&d.id&&it.pid!==d.id){it.pid=d.id;changed=true}
      // Bottles are single-price products whose "size" is a label (including
      // shop-only sizes such as 4ml that are not in the fragrance size list).
      // Resolve availability from the registry entry rather than a slot index,
      // otherwise a valid bottle reads as unavailable once it reaches the cart.
      var isBottle=it.brand==='Bottles',isVial=it.brand==='Vials',isRetail=/^Retail/.test(it.size);
      var idx=sizes.indexOf(it.size);
      var available=isBottle
        ? !!(d&&d.available&&d.available.some(function(a){return a}))
        : isVial ? !!(d&&d.available&&d.available[0])
        : isRetail ? !!(d&&d.retailPrice&&!d.isSoldOut&&!d.isComingSoon)
        : !!(d&&idx>=0&&d.available&&d.available[idx]);
      if(!available){
        if(!it.unavailable){it.unavailable=true;changed=true}
        unavailableCount++;
        kept.push(it);
        continue
      }
      if(it.unavailable){delete it.unavailable;changed=true}
      var q=Math.max(1,Math.min(99,parseInt(it.qty,10)||1));
      if(q!==it.qty){it.qty=q;changed=true}
      var cur=isVial?d.prices[0]:isRetail?d.retailPrice:d.prices[idx];
      if(cur&&Number(it.price)!==cur){it.price=cur;changed=true;repriced++}
      it.key=(it.pid||(it.brand+'|'+it.frag))+'|'+it.size;
      kept.push(it);
    }
    if(kept.length!==cart.length)cart=kept;
    if(changed){
      save();
      setTimeout(function(){
        if(!window.__toast)return;
        if(unavailableCount)window.__toast(unavailableCount+' unavailable item'+(unavailableCount===1?' remains':'s remain')+' in your cart','err');
        else if(repriced)window.__toast('Cart prices updated to current values','ok');
      },600);
    }
  })();
  var floatBtn=document.getElementById('cartFloat');
  var floatCount=document.getElementById('cartFloatCount');
  var drawer=document.getElementById('cartDrawer');
  var drawerOverlay=document.getElementById('cartDrawerOverlay');
  var drawerBody=document.getElementById('cartDrawerBody');
  var closeDrawerBtn=document.getElementById('cartCloseDrawer');
  var subtotalEl=document.getElementById('cartSubtotal');
  var shippingEl=document.getElementById('cartShipping');
  var totalEl=document.getElementById('cartTotal');
  var cartMinimumNotice=document.getElementById('cartMinimumNotice');
  var copyBtn=document.getElementById('cartCopyOrder');
  var whatsappBtn=document.getElementById('cartWhatsApp');
  var ssPopup=document.getElementById('sizeSelector');
  var ssOverlay=document.getElementById('sizeSelectorOverlay');
  var shipProgress=document.getElementById('shipProgress');
  var shipProgressFill=document.getElementById('shipProgressFill');
  var shipProgressText=document.getElementById('shipProgressText');
  var shipProgressTitle=document.getElementById('shipProgressTitle');
  var cartStats=document.getElementById('cartStats');
  var cartStatItems=document.getElementById('cartStatItems');
  var cartStatFrags=document.getElementById('cartStatFrags');
  var cartStatDecants=document.getElementById('cartStatDecants');
  var headerCount=document.getElementById('cartHeaderCount');
  var clearBtn=document.getElementById('cartClearBtn');
  var shipPartners=document.getElementById('shipPartners');
  var cartShipLabel=document.getElementById('cartShipLabel');
  var mobileCartBar=document.getElementById('mobileCartBar');
  var mobileCartSummary=document.getElementById('mobileCartSummary');
  var mobileCartThumbs=document.getElementById('mobileCartThumbs');
  var mobileCartHeadCount=document.getElementById('mobileCartHeadCount');

  var PARTNERS={
    tirupati:{name:'Tirupati',fee:0},
    dtdc:{name:'DTDC',fee:0},
    xpressbee:{name:'Xpressbee',fee:20},
    delhivery:{name:'Delhivery',fee:40}
  };
  var partnerId='tirupati';
  try{var _dp=localStorage.getItem('iram_delivery');if(PARTNERS[_dp])partnerId=_dp}catch(e){}

  function save(){try{localStorage.setItem('iram_cart',JSON.stringify(cart))}catch(e){}}
  function partner(){return PARTNERS[partnerId]}
  function surcharge(){return partner().fee}
  function parsePrice(c){return parseInt(c.textContent.trim().replace(/[^0-9]/g,''),10)||0}
  function isAvail(c){return!c.querySelector('s')&&!c.querySelector('.u-price')}
  function fmt(n){return'\u20B9'+n.toLocaleString('en-IN')}
  function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function itemAvailable(it){
    if(it.unavailable)return false;
    var d=productLookup(it.brand,it.frag,it.pid),idx=sizes.indexOf(it.size);
    if(/^Retail/.test(it.size))return !!(d&&d.retailPrice&&!d.isSoldOut&&!d.isComingSoon);
    // bottles are single-price; their size label may not be a fragrance slot
    if(it.brand==='Bottles')return !!(d&&d.available&&d.available.some(function(a){return a}));
    if(it.brand==='Vials')return !!(d&&d.available&&d.available[0]);
    return !!(d&&idx>=0&&d.available&&d.available[idx]);
  }
  function totalItems(){var n=0;for(var i=0;i<cart.length;i++)if(itemAvailable(cart[i]))n+=cart[i].qty;return n}
  function subtotal(){var t=0;for(var i=0;i<cart.length;i++)if(itemAvailable(cart[i]))t+=cart[i].price*cart[i].qty;return t}
  function unavailableLabel(it){
    var d=productLookup(it.brand,it.frag,it.pid);
    return d&&d.isComingSoon?'Coming soon':d&&d.isSoldOut?'Sold out':'Unavailable';
  }
  var CFG=window.IRAM_CONFIG||{};
  var MIN_CART_VALUE=CFG.minCartValue||499;
  var FREE_SHIP_MIN=CFG.freeShipMin||999,FREE_SHIP_MIN_QTY=CFG.freeShipMinQty||2,FLAT_SHIP=CFG.shippingFlat||100;
  function baseShipping(s){return(s>=FREE_SHIP_MIN&&totalItems()>=FREE_SHIP_MIN_QTY)?0:FLAT_SHIP}
  function shipping(s){return s>0?baseShipping(s)+surcharge():0}

  // ---- duplicate-decant guard -------------------------------------------------
  // Two situations are worth checking before something is added:
  //   same size  -> adding again silently becomes qty 2
  //   other size -> the same perfume ends up as two separate cart lines
  // Both ask for confirmation first. Bottles (Bottles|*) are exempt.
  var dupSheet=document.getElementById('pcDupSheet');
  var dupOverlay=document.getElementById('pcDupOverlay');
  var dupMsg=document.getElementById('pcDupMsg');
  var dupPending=null;
  function fmtRs(n){return '\u20B9'+Number(n).toLocaleString('en-IN')}

  function duplicateReason(brand,frag,size,pid){
    if(brand==='Bottles'||brand==='Vials')return null;
    var key=pid||(brand+'|'+frag);
    var sameSize=null,otherSizes=[];
    for(var i=0;i<cart.length;i++){
      var it=cart[i];
      var itKey=it.pid||(it.brand+'|'+it.frag);
      if(itKey!==key)continue;
      if(it.size===size)sameSize=it;
      else otherSizes.push(it);
    }
    if(sameSize)return {kind:'same',item:sameSize};
    if(otherSizes.length)return {kind:'other',items:otherSizes};
    return null;
  }
  function closeDup(confirmed){
    dupSheet.classList.remove('open');
    dupOverlay.classList.remove('open');
    var pend=dupPending;
    dupPending=null;
    if(confirmed&&pend)commitToCart(pend.brand,pend.frag,pend.size,pend.price,pend.qty,pend.pid);
  }
  function askDuplicate(pend,reason){
    dupPending=pend;
    if(reason.kind==='same'){
      var ex=reason.item;
      dupMsg.textContent='You already have '+ex.qty+'\u00D7 '+pend.size+' '+pend.frag+' in your cart ('+
        fmtRs(ex.price)+' each). Adding this will make it '+((Number(ex.qty)||1)+pend.qty)+'.';
    }else{
      var list=reason.items.map(function(it){return it.size}).join(' and ');
      dupMsg.textContent='You already have '+pend.frag+' in '+list+'. Do you want another size ('+
        pend.size+' \u00B7 '+fmtRs(pend.price)+') as well?';
    }
    dupSheet.classList.add('open');
    dupOverlay.classList.add('open');
    var btn=document.getElementById('pcDupConfirm');
    if(btn)setTimeout(function(){try{btn.focus()}catch(e){}},60);
  }
  (function wireDup(){
    if(!dupSheet||!dupOverlay)return;
    var confirmBtn=document.getElementById('pcDupConfirm');
    var cancelBtn=document.getElementById('pcDupCancel');
    var closeBtn=document.getElementById('pcDupClose');
    if(confirmBtn)confirmBtn.addEventListener('click',function(){closeDup(true)});
    if(cancelBtn)cancelBtn.addEventListener('click',function(){closeDup(false)});
    if(closeBtn)closeBtn.addEventListener('click',function(){closeDup(false)});
    dupOverlay.addEventListener('click',function(){closeDup(false)});
    document.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&dupSheet.classList.contains('open')){e.preventDefault();closeDup(false)}
    });
  })();

  // The registry is keyed by the stable product id (p.key), while `frag` is the
  // display name and can change without the id changing (name renames, accent
  // fixes). The cart item therefore carries a `pid` so lookup never depends on
  // the display name.
  function productLookup(brand,frag,pid){
    var data=window._products||{};
    if(pid&&data[pid])return data[pid];
    return data[brand+'|'+frag]||null;
  }
  function addToCart(brand,frag,size,price,qty,pid){
    var n=Math.max(1,Math.min(99,parseInt(qty,10)||1));
    var reason=duplicateReason(brand,frag,size,pid);
    if(reason){askDuplicate({brand:brand,frag:frag,size:size,price:price,qty:n,pid:pid},reason);return}
    commitToCart(brand,frag,size,price,qty,pid);
  }
  function commitToCart(brand,frag,size,price,qty,pid){
    var n=Math.max(1,Math.min(99,parseInt(qty,10)||1));
    var key=(pid||(brand+'|'+frag))+'|'+size;
    var found=false;
    for(var i=0;i<cart.length;i++){if(cart[i].key===key){cart[i].qty+=n;found=true;break}}
    if(!found)cart.push({key:key,brand:brand,frag:frag,size:size,price:price,qty:n,pid:pid||(brand+'|'+frag)});
    save();renderCart();bounceFloat();
    if(window.__toast)window.__toast((n>1?n+'\u00D7 ':'')+size+' '+frag+' added to cart');
  }
  // exposed for tests: does the current cart already hold this perfume in another size?
  window.__iramDupReason=duplicateReason;
  window.__iramAddToCart=addToCart;
  function changeQty(key,d){
    for(var i=0;i<cart.length;i++){
      if(cart[i].key===key){cart[i].qty+=d;if(cart[i].qty<=0)cart.splice(i,1);break}
    }
    save();renderCart();
  }
  function removeItem(key){cart=cart.filter(function(x){return x.key!==key});save();renderCart()}

  // ---- vial promo: free vial at >=3000, any vial for Rs100 at >=2500 ----
var VIAL_FREE_MIN=3000, VIAL_DISCOUNT_MIN=2500, VIAL_DISCOUNT_PRICE=100;
function vialPromoList(){return (window.__VIALS||[]).filter(function(v){return v.status!=='soldout'})}
function vialPromoVial(){var sel=document.getElementById('vialPromoSelect');if(!sel)return null;var id=sel.value;return vialPromoList().find(function(v){return v.id===id})||null}
var vialPromoSel='';
function vialPromoRender(){
  var el=document.getElementById('vialPromo');if(!el)return;
  var s=subtotal();
  if(s<VIAL_DISCOUNT_MIN){el.style.display='none';if(el.innerHTML)el.innerHTML='';return}
  var free=s>=VIAL_FREE_MIN;
  var hasVial=cart.some(function(x){return x.brand==='Vials'});
  var state=hasVial?'done':(free?'free':'disc');
  if(el.getAttribute('data-state')===state&&el.innerHTML)return;
  el.setAttribute('data-state',state);
  var oldSel=document.getElementById('vialPromoSelect');
  if(oldSel&&oldSel.value)vialPromoSel=oldSel.value;
  el.style.display='';
  var h='<div class="vial-promo-title">'+(free?'Free vial \u2014 your choice':'Pick any vial for \u20b9100')+'</div>';
  h+='<div class="vial-promo-sub">'+(free?'You have spent \u20b93,000+ \u2014 choose a vial free.':'Spend \u20b92,500+ and add a vial for just \u20b9100.')+'</div>';
  if(hasVial){h+='<div class="vial-promo-done">\u2713 Vial already in your cart</div>'}
  else{
    var list=vialPromoList();
    if(!vialPromoSel||!list.some(function(v){return v.id===vialPromoSel}))vialPromoSel=list.length?list[0].id:'';
    h+='<select class="vial-promo-select" id="vialPromoSelect" aria-label="Choose your vial">';
    list.forEach(function(v){h+='<option value="'+esc(v.id)+'"'+(v.id===vialPromoSel?' selected':'')+'>'+esc(v.brand+' '+v.name+' \u00b7 '+v.size)+' \u2014 '+(free?'FREE':'\u20b9100')+'</option>'});
    h+='</select><button type="button" class="vial-promo-add" id="vialPromoAdd">'+(free?'Add free vial':'Add vial for \u20b9100')+'</button>';
  }
  el.innerHTML=h;
  var sel=document.getElementById('vialPromoSelect');
  if(sel)sel.addEventListener('change',function(){vialPromoSel=sel.value});
  var btn=document.getElementById('vialPromoAdd');
  if(btn)btn.addEventListener('click',function(){
    var v=vialPromoVial();if(!v)return;
    var vf=subtotal()>=VIAL_FREE_MIN;
    commitToCart('Vials',v.brand+' '+v.name,v.size,vf?0:VIAL_DISCOUNT_PRICE,1,'Vials|'+v.id);
  });
}
(function(){var totals=document.querySelector('.cart-drawer-footer .cart-totals');if(!totals)return;if(document.getElementById('vialPromo'))return;var el=document.createElement('div');el.id='vialPromo';el.className='vial-promo';el.style.display='none';totals.parentNode.insertBefore(el,totals)})();

function renderCart(){
    var n=totalItems();
    var sub=subtotal();
    var ship=shipping(sub);
    var tot=sub+ship;
    var uniqueFrags=0;
    var fragSet={};
    var decantEst=0;
    for(var i=0;i<cart.length;i++){
      var it=cart[i];
      if(it.brand==='Bottles'||it.brand==='Vials')continue;
      var fk=it.pid||(it.brand+'|'+it.frag);
      if(!fragSet[fk]){fragSet[fk]=1;uniqueFrags++}
      decantEst+=it.qty;
    }
    floatCount.textContent=n;
    floatCount.classList.remove('pulse');
    void floatCount.offsetWidth;
    if(n>0)floatCount.classList.add('pulse');
    floatBtn.classList.toggle('visible',cart.length>0);
    if(mobileCartBar)mobileCartBar.classList.toggle('visible',cart.length>0);
    if(mobileCartSummary){
      var unavailableCount=cart.length-n;
      var txt=n+' item'+(n===1?'':'s')+(unavailableCount?' · '+unavailableCount+' unavailable':'')+'\u00B7'+fmt(tot);
      if(mobileCartSummary.textContent!==txt){
        mobileCartSummary.textContent=txt;
        mobileCartSummary.classList.remove('bump');
        void mobileCartSummary.offsetWidth;
        mobileCartSummary.classList.add('bump');
      }
    }
    if(mobileCartThumbs){
      var seen={},thumbs='',shown=0;
      for(var ti=0;ti<cart.length&&shown<3;ti++){
        var k=cart[ti].pid||(cart[ti].brand+'|'+cart[ti].frag);
        if(seen[k])continue;seen[k]=1;
        var pc=document.querySelector('.frag-card[data-pid="'+k.replace(/"/g,'')+'"] .pc-img[data-img-base]');
        if(pc){thumbs+='<img src="'+pc.getAttribute('data-img-base')+'.png" alt="">';shown++}
      }
      var extra=n-shown;
      if(extra>0)thumbs+='<span class="mcb-more">+'+extra+'</span>';
      if(mobileCartThumbs.innerHTML!==thumbs)mobileCartThumbs.innerHTML=thumbs;
    }
    if(mobileCartHeadCount){mobileCartHeadCount.textContent=n;mobileCartHeadCount.classList.toggle('visible',n>0)}
    headerCount.textContent=n>0?'('+n+')':'';
    if(!cart.length){
      drawerBody.innerHTML='<div class="cart-empty">Your cart is empty</div>';
      shipProgress.style.display='none';
      shipPartners.style.display='none';
      cartStats.style.display='none';
    }
    else{
      var h='';
      for(var i=0;i<cart.length;i++){
        var it=cart[i],unavailable=!itemAvailable(it);
        h+='<div class="cart-item'+(unavailable?' cart-item-unavailable':'')+'"><div class="cart-item-info"><div class="cart-item-brand">'+esc(it.brand)+'</div><div class="cart-item-name">'+esc(it.frag)+'</div><div class="cart-item-size">'+it.size+' \u2014 '+fmt(it.price)+'</div>'+(unavailable?'<div class="cart-item-status">'+unavailableLabel(it)+'</div>':'')+'</div><div class="cart-item-actions">'+(unavailable?'<button class="cart-remove-btn cart-remove-unavailable" data-action="remove" data-key="'+esc(it.key)+'">Remove</button>':'<button class="cart-qty-btn" data-action="minus" data-key="'+esc(it.key)+'">\u2212</button><span class="cart-qty-val">'+it.qty+'</span><button class="cart-qty-btn" data-action="plus" data-key="'+esc(it.key)+'">+</button><button class="cart-remove-btn" data-action="remove" data-key="'+esc(it.key)+'">\u2715</button>')+'</div></div>';
      }
      drawerBody.innerHTML=h;
      shipProgress.style.display='';
      shipPartners.style.display='';
      cartStats.style.display='';
      var radios=shipPartners.querySelectorAll('input[name="shipPartner"]');
      for(var ri=0;ri<radios.length;ri++)radios[ri].checked=radios[ri].value===partnerId;
      var qtyOk=n>=FREE_SHIP_MIN_QTY;
      var moneyOk=sub>=FREE_SHIP_MIN;
      var unlocked=moneyOk&&qtyOk;
      var pct=Math.min(Math.round(sub/FREE_SHIP_MIN*100),100);
      shipProgressFill.style.width=pct+'%';
      shipProgressFill.classList.toggle('done',unlocked);
      if(unlocked){
        shipProgressTitle.innerHTML='&#10003; Free Shipping Progress';
        shipProgressText.innerHTML='<span style="color:#2e7d32;font-weight:600">&#10003; Congratulations! You unlocked FREE SHIPPING!</span>';
      }
      else{
        shipProgressTitle.innerHTML='&#128666; Free Shipping Progress';
        if(moneyOk&&!qtyOk){
          var missing=FREE_SHIP_MIN_QTY-n;
          shipProgressText.innerHTML='Add <strong>'+missing+' more item'+(missing===1?'':'s')+'</strong> to unlock <strong>FREE SHIPPING!</strong>';
        }
        else{
          shipProgressText.innerHTML='<strong>'+pct+'%</strong> \u2014 '+fmt(sub)+' / '+fmt(FREE_SHIP_MIN)+'<br>Only '+fmt(FREE_SHIP_MIN-sub)+' more for <strong>FREE SHIPPING!</strong>';
        }
      }
      cartStatItems.textContent=n;
      cartStatFrags.textContent=uniqueFrags;
      cartStatDecants.textContent=decantEst;
      if(!n){shipProgress.style.display='none';shipPartners.style.display='none';cartStats.style.display='none'}
    }
    subtotalEl.textContent=fmt(sub);
    var extraFee=surcharge();
    cartShipLabel.textContent=extraFee?'Shipping \u00B7 '+partner().name+' (+'+fmt(extraFee)+')':'Shipping \u00B7 '+partner().name;
    shippingEl.textContent=ship===0?'FREE':fmt(ship);
    totalEl.textContent=fmt(tot);
    var minimumOrderMet=sub>=MIN_CART_VALUE;
    copyBtn.disabled=!minimumOrderMet;
    whatsappBtn.disabled=!minimumOrderMet;
    if(cartMinimumNotice){
      cartMinimumNotice.hidden=!cart.length||minimumOrderMet;
      cartMinimumNotice.textContent='Minimum order value is '+fmt(MIN_CART_VALUE)+'. Add '+fmt(Math.max(0,MIN_CART_VALUE-sub))+' more to place your order.';
    }
    clearBtn.style.display=cart.length?'':'none'; vialPromoRender();
  }

  function bounceFloat(){floatBtn.classList.add('cart-bounce');setTimeout(function(){floatBtn.classList.remove('cart-bounce')},400)}

  function showSizeSelector(cartData){
    var avail=[];
    for(var i=0;i<cartData.prices.length;i++){
      if(cartData.available[i])avail.push({size:sizes[i],price:cartData.prices[i]});
    }
    if(cartData.retailPrice){      var rlbl=(cartData.retailLabel||'Retail bottle').replace(/\s*(price|bottle)\s*$/i,'').trim()||'Retail';      avail.push({size:'Retail'+(cartData.retailSize?(' '+cartData.retailSize):' bottle'),label:rlbl+(cartData.retailSize?(' '+cartData.retailSize):''),price:cartData.retailPrice,retail:true});    }
    if(!avail.length)return;
    var h='<div class="ss-title">Select Size</div><div class="ss-subtitle">'+esc(cartData.brand)+' \u2014 '+esc(cartData.frag)+'</div>';
    for(var i=0;i<avail.length;i++){
      h+='<label class="ss-option'+(avail[i].retail?' ss-option-retail':'')+'"><input type="radio" name="ssSize" value="'+avail[i].size+'" data-price="'+avail[i].price+'"><span>'+(avail[i].label||avail[i].size)+'</span><span class="ss-price">'+fmt(avail[i].price)+'</span></label>';
    }
    ssPopup.innerHTML=h;
    ssPopup.setAttribute('data-brand',cartData.brand);
    ssPopup.setAttribute('data-frag',cartData.frag);
    ssPopup.classList.add('open');
    ssOverlay.classList.add('open');
  }

  function closeSS(){ssPopup.classList.remove('open');ssOverlay.classList.remove('open')}
  ssOverlay.addEventListener('click',closeSS);
  ssPopup.addEventListener('change',function(e){
    if(e.target.matches('input[name="ssSize"]')){
      addToCart(ssPopup.getAttribute('data-brand'),ssPopup.getAttribute('data-frag'),e.target.value,parseInt(e.target.getAttribute('data-price'),10));
      closeSS();
    }
  });

  function openDrawer(){document.querySelectorAll('.pc-sheet.open').forEach(function(s){s.classList.remove('open')});document.querySelectorAll('.pc-overlay.open').forEach(function(o){o.classList.remove('open')});document.body.classList.remove('pc-lock');drawer.classList.add('open');drawerOverlay.classList.add('open')}
  floatBtn.addEventListener('click',openDrawer);
  document.querySelectorAll('[data-open-cart]').forEach(function(btn){btn.addEventListener('click',openDrawer)});
  if(new URLSearchParams(window.location.search).get('cart')==='open'){
    openDrawer();
    var cleanUrl=new URL(window.location.href);cleanUrl.searchParams.delete('cart');
    window.history.replaceState(null,'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
  }
  closeDrawerBtn.addEventListener('click',function(){drawer.classList.remove('open');drawerOverlay.classList.remove('open')});
  var cartBrowseBtn=document.getElementById('cartBrowseBtn');if(cartBrowseBtn)cartBrowseBtn.addEventListener('click',function(){drawer.classList.remove('open');drawerOverlay.classList.remove('open')});
  drawerOverlay.addEventListener('click',function(){drawer.classList.remove('open');drawerOverlay.classList.remove('open')});

  drawerBody.addEventListener('click',function(e){
    var btn=e.target.closest('[data-action]');
    if(!btn)return;
    var key=btn.getAttribute('data-key');
    var action=btn.getAttribute('data-action');
    if(action==='plus')changeQty(key,1);
    else if(action==='minus')changeQty(key,-1);
    else if(action==='remove')removeItem(key);
  });

  shipPartners.addEventListener('change',function(e){
    if(!e.target.matches('input[name="shipPartner"]'))return;
    if(!PARTNERS[e.target.value])return;
    partnerId=e.target.value;
    try{localStorage.setItem('iram_delivery',partnerId)}catch(err){}
    renderCart();
    if(window.__toast)window.__toast('Delivery partner set to '+partner().name+(surcharge()?' (+'+fmt(surcharge())+')':' \u2014 free shipping'));
  });

  document.addEventListener('click',function(e){
    var cartBtn=e.target.closest('.cart-btn');
    if(!cartBtn||cartBtn.disabled)return;
    var cd=null;
    var fc=cartBtn.closest('.frag-cell');
    if(fc&&fc._cartData){cd=fc._cartData}
    else{var card=cartBtn.closest('.frag-card');if(card&&card._cartData)cd=card._cartData}
    if(cd)showSizeSelector(cd);
  });

  /* Retail-bottle Add button (homepage cards): same addToCart() as decants. */
  document.addEventListener('click',function(e){
    var rb=e.target.closest('[data-retail-add]');
    if(!rb||rb.disabled)return;
    e.preventDefault();e.stopPropagation();
    var pid=rb.getAttribute('data-pid'),brand=rb.getAttribute('data-brand'),frag=rb.getAttribute('data-name');
    var size=rb.getAttribute('data-size')||'Retail bottle',price=Number(rb.getAttribute('data-price'));
    if(!pid||!price)return;
    if(window.__iramAddToCart)window.__iramAddToCart(brand,frag,size,price,1,pid);
  });

  function genOrderText(){
    var lines=['\u{1F31F} IRAM Perfume Order',''];
    var totalQty=0;
    for(var i=0;i<cart.length;i++){
      var it=cart[i];
      totalQty+=it.qty;
      lines.push(it.qty+' \u00D7 '+it.brand+' \u2014 '+it.frag+' ('+it.size+') \u2014 '+fmt(it.price*it.qty));
    }
    lines.push('');
    lines.push('\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500');
    lines.push('Items: '+totalQty);
    var sub=subtotal(),ship=shipping(sub),tot=sub+ship;
    lines.push('Subtotal: '+fmt(sub));
    lines.push('Delivery partner: '+partner().name+(surcharge()?' (+'+fmt(surcharge())+')':' (free)'));
    lines.push('Shipping: '+(ship===0?'FREE':fmt(ship)));
    lines.push('Grand Total: '+fmt(tot));
    lines.push('');
    lines.push('Name: ');
    lines.push('Address: ');
    lines.push('Phone: ');
    return lines.join('\n');
  }

  copyBtn.addEventListener('click',function(){
    if(subtotal()<MIN_CART_VALUE){renderCart();return}
    var text=genOrderText();
    if(navigator.clipboard){navigator.clipboard.writeText(text).then(function(){copyBtn.textContent='\u2713 Copied!';setTimeout(function(){copyBtn.textContent='Copy Order'},2000)})}
    else{var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);copyBtn.textContent='\u2713 Copied!';setTimeout(function(){copyBtn.textContent='Copy Order'},2000)}
  });

  whatsappBtn.addEventListener('click',function(){if(subtotal()<MIN_CART_VALUE){renderCart();return}window.open('https://wa.me/919355533509?text='+encodeURIComponent(genOrderText()),'_blank')});

  clearBtn.addEventListener('click',function(){
    if(!cart.length)return;
    cart=[];save();renderCart();
    if(window.__toast)window.__toast('Cart cleared');
  });

  renderCart();
})();}catch(e){console.warn('Cart init failed:',e)}

try{(function(){
  var overlay=document.getElementById('pcOverlay');
  var sheet=document.getElementById('pcProductSheet');
  var body=document.getElementById('pcBody');
  var closeBtn=document.getElementById('pcClose');
  var sizes=['4ml','7.5ml','10ml','20ml','30ml'];
  var _card=null,selSize=0,selQty=1;
  function setQty(n){
    selQty=Math.max(1,Math.min(99,n||1));
    var el=document.getElementById('pcQtyVal');
    if(el)el.textContent=selQty;
    var m=document.getElementById('pcQtyMinus');
    if(m)m.disabled=selQty<=1;
    var pl=document.getElementById('pcQtyPlus');
    if(pl)pl.disabled=selQty>=99;
  }
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function fmt(n){return n?('\u20B9'+Number(n).toLocaleString('en-IN')):''}
  var chipDefs=[['scent','Scent'],['season','Season'],['occasion','Occasion'],['time','Time'],['weather','Weather'],['mood','Mood'],['family','Family']];
  function current(){var ok=false,pr=0,ret=false;if(_card&&_card._cartData){if(selSize==='r'){if(_card._cartData.retailPrice){ok=true;pr=_card._cartData.retailPrice||0;ret=true}}else{for(var i=0;i<sizes.length;i++){if(i===selSize&&_card._cartData.available[i]){ok=true;pr=_card._cartData.prices[i]||0}}}}return{ok:ok,price:pr,retail:ret}}
  function sync(){
    var c=current();var addBtn=document.getElementById('pcAddBtn');
    if(addBtn){addBtn.disabled=!c.ok;addBtn.classList.toggle('disabled',!c.ok);addBtn.innerHTML=c.ok?('<span class="pc-buy-price">'+fmt(c.price)+'</span> Add &#8594;'):'Unavailable'}
    // Task 6: sticky bar price + label follow the selected size
    var bar=document.getElementById('pcBuyBar');
    if(bar){
      var bp=bar.querySelector('.pc-buy-price');
      if(bp)bp.textContent=c.ok?fmt(c.price):'Unavailable';
      bar.classList.toggle('pc-buy-off',!c.ok);
    }
  }
  function open(card){
    _card=card;
    var d=card._cartData;
    if(!d)return;
    var brand=d.brand,frag=d.frag;
    sheet.classList.toggle('pc-sold',!!d.isSoldOut);
    var attrHtml='';
    for(var i=0;i<chipDefs.length;i++){
      var k=chipDefs[i][0],lbl=chipDefs[i][1];
      var v=card.getAttribute('data-'+k);
      if(v){
        var parts=v.split(','),joined=[];
        for(var j=0;j<parts.length;j++)joined.push(esc(parts[j]));
        attrHtml+='<div class="pc-attr-chip"><small>'+lbl+'</small><span>'+joined.join(' / ')+'</span></div>';
      }
    }
    if(!attrHtml&&d.attrs){for(var i=0;i<chipDefs.length;i++){var k=chipDefs[i][0],lbl=chipDefs[i][1];if(d.attrs[k]&&d.attrs[k].length){attrHtml+='<div class="pc-attr-chip"><small>'+lbl+'</small><span>'+d.attrs[k].map(esc).join(' / ')+'</span></div>'}}}
    var img=card.querySelector('.pc-img');
    var hasSrc=img&&img.getAttribute('src');
    var baseSrc=img&&img.getAttribute('data-img-base');
    if(!hasSrc&&baseSrc)hasSrc=baseSrc+'.webp';
    var imgHtml='<div class="pc-hero-ph" aria-hidden="true"></div>';
    if(hasSrc)imgHtml='<img src="'+esc(hasSrc)+'" alt="'+esc(frag)+'" class="pc-hero-img" loading="lazy">';
    // Task 6: big centred bottle on black, rounded bottom, 4 square tiles
    var fam=(String(d.attrs&&d.attrs.family?d.attrs.family.join(','):(card.getAttribute('data-family')||'')).split(',')[0]||'').trim();
    var tiles='';
    var selName=(selSize==='r')?('Retail '+(d.retailSize||'')):sizes[selSize]||'';
    if(selName)tiles+='<div class="pc-tile"><small>Size</small><b>'+esc(selName)+'</b></div>';
    if(d.gender)tiles+='<div class="pc-tile"><small>Gender</small><b>'+esc(d.gender)+'</b></div>';
    if(fam)tiles+='<div class="pc-tile"><small>Family</small><b>'+esc(fam)+'</b></div>';
    if(brand)tiles+='<div class="pc-tile"><small>Brand</small><b>'+esc(brand)+'</b></div>';
    var hero='<div class="pc-hero">'+'<div class="pc-hero-bottle">'+imgHtml+'</div>'
      +'<div class="pc-hero-title"><span class="pc-hero-brand">'+esc(brand)+'</span><h3 class="pc-hero-name">'+esc(frag)+'</h3>'
      +'</div>'
      +'</div>'
      +(tiles?'<div class="pc-tiles">'+tiles+'</div>':'');
    var firstAvail=null;
    for(var i=0;i<sizes.length;i++)if(d.available[i]){firstAvail=i;break}
    selSize=firstAvail===null?0:firstAvail;
    selQty=1;
    var sizeWrap='<div class="pc-size" role="radiogroup" aria-label="Choose size" id="pcSizeList">';
    for(var i=0;i<sizes.length;i++){
      var ok=!!d.available[i];
      sizeWrap+='<button type="button" role="radio" aria-checked="'+(i===selSize)+'" class="pc-size-opt'+(ok?'':' pc-unavail')+(i===selSize?' sel':'')+'" data-i="'+i+'"'+(ok?'':' disabled')+'>'
        +'<b>'+sizes[i]+'</b><span>'+(d.prices[i]?fmt(d.prices[i]):'')+'</span>'+(ok?'':'<small class="pc-unavail-t">unavailable</small>')
        +'</button>';
    }
    if(d.retailPrice){      var rlbl=(d.retailLabel||'Retail bottle').replace(/\s*(price|bottle)\s*$/i,'').trim()||'Retail';      var mrpHtml='';      if(d.mrp&&d.mrp>d.retailPrice){var pct=Math.round((1-d.retailPrice/d.mrp)*100);mrpHtml='<s class="pc-mrp">'+fmt(d.mrp)+'</s><em class="pc-off">'+pct+'% off</em>';}      sizeWrap+='<button type="button" role="radio" aria-checked="false" class="pc-size-opt pc-size-opt-retail'+(selSize==='r'?' sel':'')+'" data-i="r">'+'<b>'+esc(rlbl)+(d.retailSize?' '+esc(d.retailSize):'')+'</b><span>'+(d.retailPrice?fmt(d.retailPrice):'')+mrpHtml+'</span></button>';    }
    sizeWrap+='</div>';
    var inspTxt=(d.inspired||'').replace(/\s+/g,' ').trim();
    if(inspTxt==='-')inspTxt='';
    var inspHtml=inspTxt?'<p class="pc-inspired-lg"><strong>Reminds me of:</strong> '+esc(inspTxt)+'</p>':'';
    var refsHtml=d.links?'<p class="pc-refs"><strong>References:</strong> '+d.links+'</p>':'';
    var dis=(card.getAttribute('data-division'))?'<div class="pc-attr-chip pc-dis"><small>Division</small><span>'+esc(card.getAttribute('data-division'))+'</span></div>':'';
    body.innerHTML=hero+'<div class="pc-info">'+(dis+attrHtml?'<div class="pc-attr-grid">'+dis+attrHtml+'</div>':'')+inspHtml+refsHtml
      +'<div class="pc-size-label">Choose size</div>'+sizeWrap
      +'<div class="pc-buybar" id="pcBuyBar">'
      +'<button type="button" class="pc-buy-wish" aria-label="Save '+esc(frag)+'" data-wish-sheet>&#9825;</button>'
      +'<div class="pc-qty" role="group" aria-label="Quantity">'
      +'<button type="button" class="pc-qty-btn" id="pcQtyMinus" aria-label="Decrease quantity">&#8722;</button>'
      +'<span class="pc-qty-val" id="pcQtyVal" aria-live="polite">1</span>'
      +'<button type="button" class="pc-qty-btn" id="pcQtyPlus" aria-label="Increase quantity">+</button>'
      +'</div>'
      +'<button type="button" class="pc-btn-add" id="pcAddBtn"><span class="pc-buy-price"></span> Add &#8594;</button>'
      +'</div>'
      +'<ul class="pc-trust">'
      +'<li>&#10003; 100% authentic, poured from sealed bottles</li>'
      +'<li>&#10003; Free shipping over &#8377;999 across India</li>'
      +'<li>&#10003; Ships in 24&#8211;48 hrs, 3&#8211;7 day delivery</li>'
      +'</ul></div>';
    sync();
    setQty(selQty);
    sheet.classList.add('open');
    overlay.classList.add('open');
    document.body.classList.add('pc-lock');
    if(closeBtn)closeBtn.focus();
  }
  function close(){
    sheet.classList.remove('open');
    sheet.classList.remove('pc-sold');
    overlay.classList.remove('open');
    document.body.classList.remove('pc-lock');
    _card=null;
  }
  document.addEventListener('click',function(e){
    var jump=e.target.closest('[data-close-sheet]');
    if(jump){close();return}
    var card=e.target.closest('.frag-card');
    if(!card)return;
    /* Controls keep their own actions; every other part of a card opens quick view. */
    var control=e.target.closest('a,button,input,select,textarea,.pc-size-pills');
    if(control&&!control.classList.contains('pc-name'))return;
    e.preventDefault();e.stopPropagation();open(card);
  });
  document.addEventListener('keydown',function(e){
    if(e.key!=='Enter'&&e.key!==' '&&e.key!=='Spacebar')return;
    var t=e.target;
    if(t&&t.getAttribute&&t.getAttribute('role')==='button'&&t.classList.contains('pc-media')){
      e.preventDefault();
      var card=t.closest('.frag-card');
      if(card)open(card);
    }
  });
  body.addEventListener('click',function(e){
    var sizeEl=e.target.closest('.pc-size-opt');
    if(sizeEl&&!sizeEl.disabled){
      var _si=sizeEl.getAttribute('data-i');selSize=_si==='r'?'r':(Number(_si)||0);
      body.querySelectorAll('.pc-size-opt').forEach(function(b){b.classList.toggle('sel',b===sizeEl);b.setAttribute('aria-checked',b===sizeEl?'true':'false')});
      sync();
      return;
    }
    var addBtn=e.target.closest('#pcAddBtn');
    if(addBtn&&!addBtn.disabled){
      var c=current();
      if(c.ok&&window.__iramAddToCart){var _sz=c.retail?(_card._cartData.retailSize?('Retail '+_card._cartData.retailSize):'Retail bottle'):sizes[selSize];window.__iramAddToCart(_card._cartData.brand,_card._cartData.frag,_sz,c.price,selQty,_card._cartData.id)}
      close();
      return;
    }
    var qm=e.target.closest('#pcQtyMinus');
    if(qm){setQty(selQty-1);return}
    var qp=e.target.closest('#pcQtyPlus');
    if(qp){setQty(selQty+1);return}
  });
  if(closeBtn)closeBtn.addEventListener('click',close);
  // Task 6: sheet wishlist button mirrors the card's save state
  document.addEventListener('click',function(e){
    var w=e.target.closest('[data-wish-sheet]');
    if(!w||!_card)return;
    e.preventDefault();e.stopPropagation();
    var cid=_card.getAttribute('data-product');if(!cid)return;
    var ids=[];try{ids=JSON.parse(localStorage.getItem('iram_wishlist')||'[]')}catch(err){}
    var at=ids.indexOf(cid);if(at>-1)ids.splice(at,1);else ids.push(cid);
    try{localStorage.setItem('iram_wishlist',JSON.stringify(ids))}catch(err){}
    var cardWish=_card.querySelector('[data-wish]');if(cardWish)cardWish.classList.toggle('active',at<0);
    w.classList.toggle('active',at<0);
    if(window.__syncWishlist)window.__syncWishlist();
    if(window.__toast){var nm=esc(_card._cartData?_card._cartData.frag:'');window.__toast(nm+(at>-1?' removed from':' saved to')+' wishlist')}
  });
  if(overlay)overlay.addEventListener('click',close);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sheet.classList.contains('open'))close()});
})();}catch(e){console.warn('Product sheet init failed:',e)}

try{(function(){
  var sizes=['4ml','7.5ml','10ml','20ml','30ml'];
  var prods=window._products||{};
  var keys=Object.keys(prods);
  var fcCount=0,cardCount=0,issues=0;
  document.querySelectorAll('.frag-cell[data-pid]').forEach(function(fc){
    fcCount++;
    var d=fc._cartData;
    if(!d){issues++;console.warn('[Cart] frag-cell has data-pid but no _cartData:',fc.getAttribute('data-pid'));return}
    if(!d.prices||!d.prices.length){issues++;console.warn('[Cart] no prices for',d.brand,d.frag);return}
    if(d.prices.length!==sizes.length){issues++;console.warn('[Cart] expected '+sizes.length+' prices, got',d.prices.length,'for',d.brand,d.frag)}
    var hasAvail=d.available.some(function(a){return a});
    if(!hasAvail&&!d.isSoldOut&&!d.isComingSoon){issues++;console.warn('[Cart] all sizes unavailable but not marked for',d.brand,d.frag)}
  });
  document.querySelectorAll('.frag-card[data-pid]').forEach(function(card){
    cardCount++;
    if(!card._cartData){issues++;console.warn('[Cart] frag-card has data-pid but no _cartData:',card.getAttribute('data-pid'))}
  });
  if(issues===0){console.log('[Cart] All',keys.length,'products validated. Desktop:',fcCount,'Mobile:',cardCount)}
  else{console.warn('[Cart]',issues,'issues found across',keys.length,'products')}
})();}catch(e){}

try{(function(){
  var root=document.documentElement;
  var btn=document.getElementById('themeToggle');
  var toggles=document.querySelectorAll('#themeToggle,[data-theme-toggle]');
  var stored=null;try{stored=localStorage.getItem('theme')}catch(e){}
  var prefersDark=window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches;
  function setIcon(dark){if(btn)btn.innerHTML=dark?'&#9788;':'&#9789;'}
  if(stored==='dark'||(!stored&&prefersDark)){root.setAttribute('data-theme','dark');setIcon(true)}
  toggles.forEach(function(toggle){toggle.addEventListener('click',function(){
    var isDark=root.getAttribute('data-theme')==='dark';
    if(isDark){root.removeAttribute('data-theme');try{localStorage.setItem('theme','light')}catch(e){}setIcon(false)}
    else{root.setAttribute('data-theme','dark');try{localStorage.setItem('theme','dark')}catch(e){}setIcon(true)}
  })})
})();}catch(e){console.warn('Theme toggle init failed:',e)}

try{(function(){
  var index=[];
  function productSlug(brand,name){return(brand+'-'+name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
  var cardsMap={};
  document.querySelectorAll('.frag-card').forEach(function(card){
    var id=card.getAttribute('data-pid');
    if(id)cardsMap[id]=card;
  });
  document.querySelectorAll('.frag-table').forEach(function(table){
    var curBrand='';
    table.querySelectorAll('tbody tr').forEach(function(row){
      var bc=row.querySelector('.brand-cell');
      if(bc)curBrand=bc.textContent.trim();
      var fc=row.querySelector('.frag-cell');
      if(!fc)return;
      var nameA=fc.querySelector('a');
      var fragName=nameA?nameA.textContent.replace(/\s+/g,' ').trim():'';
      var slug=nameA?nameA.getAttribute('href').replace(/^fragrance\//,'').replace(/\.html$/,''):productSlug(curBrand,fragName);
      var productId=fc.getAttribute('data-pid')||'';
      var inspired=fc.parentElement?fc.parentElement.querySelector('.inspired-cell'):null;
      var inspiredText=inspired?inspired.textContent.trim():'';
      var tags=[];
      fc.querySelectorAll('.tag').forEach(function(t){tags.push(t.textContent.trim())});
      var attrs={};
      ['scent','season','occasion','time','weather','mood','family'].forEach(function(a){
        var v=fc.getAttribute('data-'+a);
        if(v)attrs[a]=v;
      });
      row.setAttribute('data-product',slug);
      var card=cardsMap[productId];
      if(card){card.setAttribute('data-product',slug);card.setAttribute('data-product-id',productId)}
      index.push({
        brand:curBrand,
        frag:fragName,
        inspired:inspiredText,
        tags:tags.join(' '),
        attrs:attrs,
        productId:productId,
        el:row,
        fragEl:fc,
        product:slug
      });
    });
  });

  function buildText(item){
    var parts=[item.brand,item.frag,item.inspired,item.tags];
    ['scent','season','occasion','time','weather','mood','family'].forEach(function(k){
      if(item.attrs[k])parts.push(item.attrs[k].replace(/,/g,' '));
    });
    return parts.join(' ').toLowerCase();
  }

  function highlight(text,query){
    if(!query)return escHtml(text);
    var re=new RegExp('('+escRegex(query)+')','gi');
    return escHtml(text).replace(re,'<mark class="highlight">$1</mark>');
  }

  function escHtml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function escRegex(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}

  function lev(a,b){
    if(a===b)return 0;
    var m=a.length,n=b.length;
    if(!m)return n;
    if(!n)return m;
    var prev=new Array(n+1),cur=new Array(n+1),i,j;
    for(j=0;j<=n;j++)prev[j]=j;
    for(i=1;i<=m;i++){
      cur[0]=i;
      for(j=1;j<=n;j++){
        cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a.charCodeAt(i-1)===b.charCodeAt(j-1)?0:1));
      }
      for(j=0;j<=n;j++)prev[j]=cur[j];
    }
    return prev[n];
  }
  function subseq(needle,hay){
    var i=0;
    for(var j=0;j<hay.length&&i<needle.length;j++){if(hay[j]===needle[i])i++}
    return i===needle.length;
  }
  function fuzzy(term,hay){
    if(!term)return true;
    if(hay.indexOf(term)>-1)return true;
    if(term.length<3)return false;
    if(subseq(term,hay))return true;
    var words=hay.split(/[^a-z0-9]+/);
    var tol=term.length<=4?1:term.length<=7?2:3;
    for(var i=0;i<words.length;i++){
      var w=words[i];
      if(!w)continue;
      if(Math.abs(w.length-term.length)>tol)continue;
      if(lev(term,w)<=tol)return true;
    }
    return false;
  }

  function search(query,q){
    if(!q)return[];
    var exact=[],fuzzyHits=[];
    var terms=q.split(/\s+/).filter(Boolean);
    for(var i=0;i<index.length;i++){
      var item=index[i];
      var haystack=buildText(item);
      var allExact=true,allFuzzy=true;
      for(var t=0;t<terms.length;t++){
        var term=terms[t];
        if(!term)continue;
        if(haystack.indexOf(term)===-1)allExact=false;
        if(!fuzzy(term,haystack))allFuzzy=false;
        if(!allExact&&!allFuzzy)break;
      }
      if(allExact)exact.push(item);
      else if(allFuzzy)fuzzyHits.push(item);
    }
    return exact.concat(fuzzyHits);
  }

  var RECENT_KEY='iram_recent_searches';
  function recent(){try{return JSON.parse(localStorage.getItem(RECENT_KEY)||'[]').filter(Boolean).slice(0,6)}catch(e){return[]}}
  function pushRecent(q){
    q=(q||'').trim();
    if(q.length<2)return;
    var list=recent().filter(function(x){return x.toLowerCase()!==q.toLowerCase()});
    list.unshift(q);
    try{localStorage.setItem(RECENT_KEY,JSON.stringify(list.slice(0,6)))}catch(e){}
  }
  function clearRecent(){try{localStorage.removeItem(RECENT_KEY)}catch(e){}}
  function renderRecent(container){
    var list=recent();
    container.innerHTML='';
    if(!list.length){container.classList.remove('open');return}
    var wrap=document.createElement('div');
    wrap.className='srch-recent';
    var head=document.createElement('div');
    head.className='srch-recent-head';
    head.innerHTML='<span>Recent searches</span>';
    var clr=document.createElement('button');
    clr.type='button';
    clr.textContent='Clear';
    clr.addEventListener('click',function(){clearRecent();container.innerHTML='';container.classList.remove('open')});
    head.appendChild(clr);
    wrap.appendChild(head);
    list.forEach(function(q){
      var chip=document.createElement('button');
      chip.type='button';
      chip.className='srch-chip';
      chip.textContent=q;
      wrap.appendChild(chip);
    });
    container.appendChild(wrap);
    container.classList.add('open');
  }
  function wireRecent(container,inputEl,clearEl){
    container.addEventListener('click',function(e){
      var chip=e.target.closest('.srch-chip');
      if(!chip)return;
      inputEl.value=chip.textContent;
      if(clearEl)clearEl.classList.add('visible');
      doSearch(inputEl,container);
    });
    return function(){
      if(inputEl.value.trim()){container.innerHTML='';container.classList.remove('open')}
      else renderRecent(container);
    };
  }

  function renderResults(container,results,query,inputEl){
    container.innerHTML='';
    if(!results.length){
      container.innerHTML='<div class="search-no-results">No results for “'+escHtml(query)+'” — try a brand or note.</div>';
      container.classList.add('open');
      return;
    }
    var shown=Math.min(results.length,40);
    for(var i=0;i<shown;i++){
      var item=results[i];
      var div=document.createElement('div');
      div.className='search-result-item';
      div.setAttribute('data-product-id',item.productId);
      var genderTag='';
      item.fragEl.querySelectorAll('.tag').forEach(function(t){
        if(t.classList.contains('tag-men')||t.classList.contains('tag-unisex')||t.classList.contains('tag-women')){
          genderTag='<span class="'+t.className+'">'+t.textContent+'</span>';
        }
      });
      div.innerHTML='<span class="search-result-brand">'+highlight(item.brand,query)+'</span>'
        +'<span class="search-result-name">'+highlight(item.frag,query)+(genderTag?' '+genderTag:'')+'</span>'
        +'<span class="search-result-meta">'+highlight(item.inspired,query)+'</span>';
      container.appendChild(div);
    }
    if(results.length>40){
      var more=document.createElement('div');
      more.className='search-no-results';
      more.textContent='+'+(results.length-40)+' more results';
      container.appendChild(more);
    }
    container.classList.add('open');
  }

  function doSearch(inputEl,resultsEl){
    var q=inputEl.value.trim().toLowerCase();
    var clearBtn=inputEl.parentElement.querySelector('.search-clear');
    if(clearBtn)clearBtn.classList.toggle('visible',inputEl.value.length>0);
    if(!q){resultsEl.classList.remove('open');resultsEl.innerHTML='';return}
    var results=search(null,q);
    renderResults(resultsEl,results,q,inputEl);
  }

  var navigationSequence=0;
  function navigateToProduct(productId){
    if(!productId)return;
    var sequence=++navigationSequence;
    var navCvPinned=null,navCvReleaseTimer=null;
    function releaseNavCv(){
      if(!navCvPinned)return;
      for(var i=0;i<navCvPinned.length;i++){
        navCvPinned[i][0].style.contentVisibility=navCvPinned[i][1];
      }
      navCvPinned=null;
    }
    if(window.__revealSearchProduct)window.__revealSearchProduct(productId);
    function findTarget(){
      var nodes=document.querySelectorAll('.frag-card[data-product-id]'),target=null;
      for(var i=0;i<nodes.length;i++){
        if(nodes[i].getAttribute('data-product-id')===productId&&nodes[i].getClientRects().length){target=nodes[i];break}
      }
      return target;
    }
    function position(attempt){
      if(sequence!==navigationSequence)return;
      var target=findTarget();
      if(!target){if(attempt<8)requestAnimationFrame(function(){position(attempt+1)});return}
      // Cards use content-visibility:auto, so anything off-screen has only an
      // ESTIMATED height and is not laid out. That makes document.scrollHeight -
      // and therefore the reachable scroll range - an underestimate, so a long
      // jump is clamped short and lands above the card. Pin every card's box for
      // the duration of the navigation so the whole list is laid out and the
      // reachable range is real, then hand the optimisation back afterwards.
      if(attempt===0&&!navCvPinned){
        navCvPinned=[];
        var all=document.querySelectorAll('.frag-card');
        for(var ci=0;ci<all.length;ci++){
          navCvPinned.push([all[ci],all[ci].style.contentVisibility]);
          all[ci].style.contentVisibility='visible';
        }
      }
      var rect=target.getBoundingClientRect();
      // Correct from the element's ABSOLUTE position rather than scrolling by
      // rect.top: with content-visibility:auto the document height is only an
      // estimate until the intervening cards lay out, so scrollHeight (and thus
      // the reachable range) grows as we travel. Clamping to it here, then
      // re-measuring in verify(), converges instead of stopping short.
      var curY=window.scrollY;
      var absoluteTop=curY+rect.top;
      var desired=Math.max(0,absoluteTop-(window.innerHeight-rect.height)/2);
      window.scrollTo({top:desired,behavior:attempt?'auto':'smooth'});
      var frames=0,lastY=-1,stable=0;
      // Handing content-visibility back the instant the card enters view would
      // collapse every card to its estimated height and re-flow the page
      // underneath the freshly-set highlight. Keep the list pinned through the
      // highlight, then release once the browser has settled.
      function releaseCvLater(){
        clearTimeout(navCvReleaseTimer);
        navCvReleaseTimer=setTimeout(releaseNavCv,2200);
      }
      function verify(){
        if(sequence!==navigationSequence){releaseNavCv();return}
        var r=target.getBoundingClientRect();
        if(r.bottom>0&&r.top<window.innerHeight){
          target.classList.remove('search-target-highlight');
          void target.offsetWidth;
          target.classList.add('search-target-highlight');
          clearTimeout(target._searchHighlightTimer);
          target._searchHighlightTimer=setTimeout(function(){target.classList.remove('search-target-highlight')},1800);
          releaseCvLater();
          return;
        }
        if(Math.abs(window.scrollY-lastY)<1)stable++;else stable=0;
        lastY=window.scrollY;
        if(frames++<120&&stable<3){requestAnimationFrame(verify);return}
        // The scroll settled but the card is still off-screen. Re-measure and
        // correct rather than giving up after a fixed retry count.
        if(attempt<8){position(attempt+1);return}
        releaseNavCv();
      }
      requestAnimationFrame(verify);
    }
    requestAnimationFrame(function(){requestAnimationFrame(function(){position(0)})});
  }

  function setupDesktop(){
    var input=document.getElementById('searchInput');
    var results=document.getElementById('searchResults');
    var clear=document.getElementById('searchClear');
    if(!input||!results||!clear)return;
    var showRecent=wireRecent(results,input,clear);
    input.addEventListener('input',function(){doSearch(input,results)});
    input.addEventListener('focus',function(){if(input.value.trim())doSearch(input,results);else showRecent()});
    clear.addEventListener('click',function(){input.value='';results.classList.remove('open');results.innerHTML='';clear.classList.remove('visible');input.focus()});
    results.addEventListener('click',function(e){
      var item=e.target.closest('.search-result-item');
      if(!item)return;
      e.preventDefault();e.stopPropagation();
      var productId=item.getAttribute('data-product-id');
      pushRecent(input.value);
      results.classList.remove('open');
      navigateToProduct(productId);
    });
    document.addEventListener('click',function(e){
      if(!e.target.closest('.search-wrap'))results.classList.remove('open');
    });
    document.addEventListener('keydown',function(e){
      if((e.ctrlKey||e.metaKey)&&e.key==='k'){
        e.preventDefault();
        input.focus();
        input.select();
      }
      if(e.key==='Escape'){
        results.classList.remove('open');
        input.blur();
      }
    });
  }

  function setupMobile(){
    var btns=document.querySelectorAll('[data-mobile-search]');
    var overlay=document.getElementById('mobileSearchOverlay');
    var input=document.getElementById('mobileSearchInput');
    var results=document.getElementById('mobileSearchResults');
    var clear=document.getElementById('mobileSearchClear');
    if(!btns.length||!overlay||!input||!results||!clear)return;
    var showRecent=wireRecent(results,input,clear);
    var lastTrigger=null;
    function closeOverlay(restoreFocus){overlay.classList.remove('open');results.classList.remove('open');document.body.style.overflow='';if(restoreFocus&&lastTrigger){try{lastTrigger.focus({preventScroll:true})}catch(e){lastTrigger.focus()}}}
    function pickResult(el,event){
      var item=el.closest?el.closest('.search-result-item'):null;
      if(!item)return;
      if(event){event.preventDefault();event.stopPropagation()}
      var productId=item.getAttribute('data-product-id');
      pushRecent(input.value);
      closeOverlay(false);
      navigateToProduct(productId);
    }
    btns.forEach(function(btn){btn.addEventListener('click',function(){
      lastTrigger=btn;
      overlay.classList.add('open');
      document.body.style.overflow='hidden';
      setTimeout(function(){input.focus();if(input.value.trim())doSearch(input,results);else showRecent()},100);
    })});
    var closeBtn=document.getElementById('mobileSearchClose');if(closeBtn)closeBtn.addEventListener('click',closeOverlay);
    overlay.addEventListener('click',function(e){
      if(e.target===overlay)closeOverlay();
    });
    input.addEventListener('input',function(){doSearch(input,results)});
    input.addEventListener('focus',function(){if(input.value.trim())doSearch(input,results);else showRecent()});
    clear.addEventListener('click',function(){input.value='';results.classList.remove('open');clear.classList.remove('visible');input.focus();showRecent()});
    results.addEventListener('click',function(e){pickResult(e.target,e)});
  }

  setupDesktop();
  setupMobile();
  if(new URLSearchParams(window.location.search).get('search')==='open'){
    var searchTrigger=document.querySelector('[data-mobile-search]');
    var searchField=document.getElementById('searchInput');
    if(searchTrigger)searchTrigger.click();
    else if(searchField){searchField.focus();searchField.dispatchEvent(new Event('input',{bubbles:true}))}
  }
})();}catch(e){console.warn('Search init failed:',e)}

try{(function(){
  var btn=document.getElementById('mobileMenuBtn'),menu=document.getElementById('mobileMenu');
  if(!btn||!menu)return;
  function close(){menu.classList.remove('open');menu.setAttribute('aria-hidden','true');btn.setAttribute('aria-expanded','false')}
  btn.addEventListener('click',function(){var opening=!menu.classList.contains('open');menu.classList.toggle('open',opening);menu.setAttribute('aria-hidden',opening?'false':'true');btn.setAttribute('aria-expanded',opening?'true':'false')});
  menu.addEventListener('click',function(e){if(e.target===menu||e.target.closest('[data-mobile-menu-link]'))close()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
})();}catch(e){console.warn('Mobile menu init failed:',e)}

/* Desktop catalogue controls and card-size chooser. This consumes the cart
   registry so size, price and availability stay tied to products.json. */
try{(function(){
  var sizes=['4ml','7.5ml','10ml','20ml','30ml'];
  function money(n){return '\u20b9'+Number(n||0).toLocaleString('en-IN')}
  function setupCard(card){
    if(card.querySelector('.pc-size-pills'))return;
    var d=card._cartData||((window._products||{})[card.getAttribute('data-pid')]);
    if(!d||!d.prices)return;
    var wrap=document.createElement('div');wrap.className='pc-size-pills';wrap.setAttribute('aria-label','Choose decant size');
    var chosen=-1,chosenRetail=false;
    d.prices.forEach(function(price,i){
      var ok=!!(d.available&&d.available[i]);if(chosen<0&&ok)chosen=i;
      var b=document.createElement('button');b.type='button';b.className='pc-size-pill';b.textContent=sizes[i];b.disabled=!ok;b.setAttribute('aria-pressed','false');b.setAttribute('data-i',i);wrap.appendChild(b);
    });
    function select(i){if(i<0||!d.available[i])return;chosen=i;wrap.querySelectorAll('.pc-size-pill').forEach(function(b){b.setAttribute('aria-pressed',Number(b.getAttribute('data-i'))===i?'true':'false')});var from=card.querySelector('.pc-from b');if(from)from.textContent=money(d.prices[i]);var fsz=card.querySelector('.pc-fsz');if(fsz)fsz.textContent=sizes[i];var m=card.querySelector('.pc-price-line .pc-mrp-lg');if(m)m.remove();}
    wrap.addEventListener('click',function(e){var b=e.target.closest('.pc-size-pill');if(!b)return;if(b.getAttribute('data-i')==='r'){chosenRetail=true;wrap.querySelectorAll('.pc-size-pill').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});var from=card.querySelector('.pc-from b');if(from)from.textContent=money(d.retailPrice);var fsz=card.querySelector('.pc-fsz');if(fsz)fsz.textContent=(d.retailLabel||'Retail');var pl=card.querySelector('.pc-price-line');if(pl){var oldMrp=pl.querySelector('.pc-mrp-lg');if(d.mrp&&d.mrp>d.retailPrice&&!oldMrp){var s=document.createElement('s');s.className='pc-mrp-lg';s.textContent='\u20B9'+Number(d.mrp).toLocaleString('en-IN');var pct=Math.round((1-d.retailPrice/d.mrp)*100);s.appendChild(document.createElement('span'));s.lastChild.className='pc-off';s.lastChild.textContent=pct+'% off';from&&from.parentNode.insertBefore(s,from.nextSibling);}}return}chosenRetail=false;select(Number(b.getAttribute('data-i')))});
    var priceLine=card.querySelector('.pc-price-line');if(priceLine)priceLine.before(wrap);
    // full bottle is a size option (not a separate button): selecting it makes
    // the single Add button buy the full bottle.
    if(d.retailPrice&&!d.isSoldOut&&!d.isComingSoon){
      var rb=document.createElement('button');rb.type='button';rb.className='pc-size-pill pc-size-pill-retail';
      var rlbl=String(d.retailLabel||'').trim();
      if(!rlbl||/^retail$/i.test(rlbl))rlbl='Full bottle';
      rb.textContent=rlbl+(d.retailSize?' \u00b7 '+d.retailSize:'');
      var ntag=document.createElement('em');ntag.className='pc-tag-new';ntag.textContent='NEW';rb.appendChild(ntag);
      rb.setAttribute('aria-pressed','false');rb.setAttribute('data-i','r');wrap.appendChild(rb);
    }
    select(chosen);
    var add=card.querySelector('.pc-add');
    if(add&&!add.disabled){
      add.removeAttribute('data-open');
      add.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();if(chosenRetail&&window.__iramAddToCart){window.__iramAddToCart(d.brand,d.frag,'Retail bottle',d.retailPrice,1,d.id)}else if(chosen>=0&&window.__iramAddToCart){window.__iramAddToCart(d.brand,d.frag,sizes[chosen],d.prices[chosen],1,d.id)}});
    }
  }
  document.querySelectorAll('.frag-card').forEach(setupCard);
  document.querySelectorAll('[data-catalogue-view]').forEach(function(btn){btn.addEventListener('click',function(){var table=btn.getAttribute('data-catalogue-view')==='table';document.body.classList.toggle('catalogue-table',table);document.querySelectorAll('[data-catalogue-view]').forEach(function(b){b.setAttribute('aria-pressed',b===btn?'true':'false')})})});
  var top=document.getElementById('backToTop');if(top){window.addEventListener('scroll',function(){top.classList.toggle('visible',window.scrollY>600)},{passive:true});top.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})})}
  function syncCount(){var n=0;try{n=(JSON.parse(localStorage.getItem('iram_cart')||'[]')||[]).reduce(function(sum,x){return sum+(Number(x.qty)||1)},0)}catch(e){};['desktopCartCount','mobileCartHeadCount','cartFloatCount'].forEach(function(id){var el=document.getElementById(id);if(el)el.textContent=n})}
  syncCount();document.addEventListener('click',function(){setTimeout(syncCount,0)});
  var brandTrack=document.getElementById('mobileBrandTrack');
  if(brandTrack&&!brandTrack.querySelector('.brand-all')){
    var all=document.createElement('button');all.type='button';all.className='mobile-brand-chip brand-all';all.textContent='All fragrances';all.setAttribute('aria-label','Browse all fragrances');
    all.addEventListener('click',function(){var catalogue=document.getElementById('catalogue');if(catalogue)catalogue.scrollIntoView({behavior:'smooth',block:'start'})});brandTrack.appendChild(all);
  }
  var catalogue=document.getElementById('catalogue');
  if(catalogue&&'IntersectionObserver' in window){var observed=false;new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting&&!observed){observed=true;catalogue.classList.add('catalogue-attention');setTimeout(function(){catalogue.classList.remove('catalogue-attention')},2500)}})},{threshold:.35}).observe(catalogue)}
})();}catch(e){console.warn('Desktop storefront init failed:',e)}

try{(function(){
  var nav=document.getElementById('mobileNav');
  if(!nav)return;
  var navItems=nav.querySelectorAll('.nav-item');
  function setActive(item){navItems.forEach(function(n){var on=n===item;n.classList.toggle('active',on);if(on)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')})}
  function openBrands(){
    var bb=document.getElementById('pcBrandBtn');
    if(bb){bb.click();return}
    scrollTo('#brandSection');
  }
  function openWishlist(){if(window.__openWishlist){window.__openWishlist();return}var first=document.querySelector('.pc-wish.active');if(first)first.closest('.frag-card').scrollIntoView({behavior:'smooth',block:'center'})}
  function openCompare(){if(window.__openCompare){window.__openCompare();return}}
  function scrollTo(sel,block){var el=document.querySelector(sel);if(el)el.scrollIntoView({behavior:'smooth',block:block||'start'})}
  navItems.forEach(function(item){item.addEventListener('click',function(e){
    var id=item.id;
    if(id==='navHome'){e.preventDefault();setActive(item);window.scrollTo({top:0,behavior:'smooth'});return}
    if(id==='navBrands'){e.preventDefault();setActive(item);openBrands();return}
    if(id==='navCompare'){e.preventDefault();setActive(item);openCompare();return}
    if(id==='navWishlist'){e.preventDefault();setActive(item);openWishlist();return}
    if(item.getAttribute('target')==='_blank')return;
    if(item.getAttribute('href')==='#'){e.preventDefault();setActive(item)}
  })});
  window.__setNavActive=function(id){var t=document.getElementById(id);if(t)setActive(t)};
  var lastY=0,ticking=false;
  window.addEventListener('scroll',function(){
    if(!ticking){
      window.requestAnimationFrame(function(){
        var y=window.pageYOffset;
        if(y>lastY&&y>60&&window.innerWidth<=768){nav.classList.add('hidden')}
        else{nav.classList.remove('hidden')}
        lastY=y;ticking=false;
      });
      ticking=true;
    }
  },{passive:true});
})();}catch(e){console.warn('Mobile nav init failed:',e)}

try{(function(){
  if(window.innerWidth>768)return;
  var brandData=[];
  var seen={};
  var designerBrands={};
  document.querySelectorAll('.table-wrap').forEach(function(tw){
    var heading=tw.previousElementSibling;
    var division=heading?heading.textContent.trim():'';
    tw.querySelectorAll('.brand-cell').forEach(function(bc){
      var name=bc.textContent.trim();
      if(name)designerBrands[name]=division;
    });
  });
  document.querySelectorAll('.brand-cell').forEach(function(bc){
    var name=bc.textContent.trim();
    if(!name||seen[name])return;
    seen[name]=true;
    var img=bc.querySelector('img');
    var logo=img?img.getAttribute('src'):'';
    var row=bc.closest('tr');
    brandData.push({name:name,logo:logo,row:row});
  });
  if(!brandData.length)return;
  var track=document.createElement('div');
  track.className='brand-capsule-track';
  document.body.appendChild(track);
  var capsule=document.createElement('div');
  capsule.className='brand-capsule';
  capsule.setAttribute('role','button');
  capsule.setAttribute('tabindex','0');
  capsule.setAttribute('aria-label','Brand navigator');
  var progressEl=document.createElement('div');
  progressEl.className='brand-capsule-progress';
  var logoEl=document.createElement('img');
  logoEl.className='brand-capsule-logo';
  logoEl.alt='';
  var fallbackEl=document.createElement('div');
  fallbackEl.className='brand-capsule-fallback';
  var nameEl=document.createElement('span');
  nameEl.className='brand-capsule-name';
  capsule.appendChild(progressEl);
  capsule.appendChild(logoEl);
  capsule.appendChild(fallbackEl);
  capsule.appendChild(nameEl);
  document.body.appendChild(capsule);
  var previewEl=document.createElement('div');
  previewEl.className='brand-capsule-preview';
  document.body.appendChild(previewEl);
  var menu=document.createElement('div');
  menu.className='brand-capsule-menu';
  menu.setAttribute('role','menu');
  brandData.forEach(function(b){
    var item=document.createElement('div');
    item.className='brand-capsule-menu-item';
    item.setAttribute('data-brand',b.name);
    item.setAttribute('role','menuitem');
    item.setAttribute('tabindex','0');
    item.setAttribute('aria-label',b.name+(designerBrands[b.name]?' - '+designerBrands[b.name]:''));
    if(b.logo){
      var img=document.createElement('img');
      img.src=b.logo;
      img.alt='';
      item.appendChild(img);
    }else{
      var fb=document.createElement('div');
      fb.className='brand-capsule-menu-fallback';
      fb.textContent=b.name.charAt(0);
      item.appendChild(fb);
    }
    var span=document.createElement('span');
    span.textContent=b.name;
    item.appendChild(span);
    menu.appendChild(item);
  });
  document.body.appendChild(menu);
  var backdrop=document.createElement('div');
  backdrop.className='brand-capsule-backdrop';
  document.body.appendChild(backdrop);
  var tooltipEl=document.createElement('div');
  tooltipEl.className='brand-capsule-tooltip';
  document.body.appendChild(tooltipEl);
  var currentBrand=null;
  var menuOpen=false;
  var peeked=false;
  var scrollDist=0;
  var morphing=false;
  function haptic(el){
    el.classList.remove('haptic');
    void el.offsetWidth;
    el.classList.add('haptic');
    setTimeout(function(){el.classList.remove('haptic')},350);
  }
  function getBrandData(brand){
    for(var i=0;i<brandData.length;i++){
      if(brandData[i].name===brand)return brandData[i];
    }
    return null;
  }
  function setLogo(brand,data){
    if(data.logo){
      logoEl.src=data.logo;
      logoEl.style.display='';
      fallbackEl.style.display='none';
    }else{
      logoEl.style.display='none';
      fallbackEl.style.display='flex';
      fallbackEl.textContent=brand.charAt(0);
    }
  }
  function updateCapsule(brand,animate){
    if(brand===currentBrand)return;
    var data=getBrandData(brand);
    if(!data)return;
    var prev=currentBrand;
    currentBrand=brand;
    if(animate&&!morphing&&prev){
      morphing=true;
      capsule.classList.add('brand-capsule-morph-out');
      setTimeout(function(){
        setLogo(brand,data);
        nameEl.textContent=brand;
        capsule.classList.remove('brand-capsule-morph-out');
        capsule.classList.add('brand-capsule-morph-in');
        void capsule.offsetWidth;
        requestAnimationFrame(function(){
          capsule.classList.remove('brand-capsule-morph-in');
          morphing=false;
        });
      },250);
    }else{
      setLogo(brand,data);
      nameEl.textContent=brand;
    }
    menu.querySelectorAll('.brand-capsule-menu-item').forEach(function(item){
      item.classList.toggle('active',item.getAttribute('data-brand')===brand);
    });
  }
  function updateProgress(){
    var idx=-1;
    for(var i=0;i<brandData.length;i++){
      if(brandData[i].name===currentBrand){idx=i;break}
    }
    if(idx<0)return;
    var pct=brandNames.length>1?(idx/(brandNames.length-1)):0;
    progressEl.style.transform='scaleY('+(pct||0.02)+')';
  }
  function updateThumbPosition(){
    var scrollTop=window.pageYOffset||document.documentElement.scrollTop;
    var docHeight=document.documentElement.scrollHeight-window.innerHeight;
    var pct=docHeight>0?scrollTop/docHeight:0;
    pct=Math.max(0,Math.min(1,pct));
    capsule.style.top='calc(50% - 70px + '+(pct*112)+'px)';
  }
  function showPreview(brand){
    var div=designerBrands[brand];
    if(!div){previewEl.classList.remove('visible');return}
    previewEl.textContent=div;
    previewEl.classList.add('visible');
  }
  function hidePreview(){previewEl.classList.remove('visible')}
  function scrollToBrand(brand,smooth){
    for(var i=0;i<brandData.length;i++){
      if(brandData[i].name===brand&&brandData[i].row&&brandData[i].row.offsetHeight>0){
        highlightEl(brandData[i].row);
        brandData[i].row.scrollIntoView({behavior:smooth!==false?'smooth':'instant',block:'start'});
        return;
      }
    }
    var cards=document.querySelectorAll('.frag-card');
    for(var i=0;i<cards.length;i++){
      var bn=cards[i].querySelector('.card-brand-name');
      if(bn&&bn.textContent.trim()===brand){
        highlightEl(cards[i]);
        cards[i].scrollIntoView({behavior:smooth!==false?'smooth':'instant',block:'start'});
        return;
      }
    }
  }
  function highlightEl(el){
    el.style.outline='2px solid var(--accent-primary)';
    el.style.outlineOffset='-2px';
    el.style.transition='outline .3s';
    setTimeout(function(){
      el.style.outline='none';
      setTimeout(function(){el.style.transition=''},300);
    },1200);
  }
  function openMenu(){
    if(menuOpen)return;
    menuOpen=true;
    menu.classList.add('open');
    backdrop.classList.add('open');
    showPreview(currentBrand);
  }
  function closeMenu(){
    if(!menuOpen)return;
    menuOpen=false;
    menu.classList.remove('open');
    backdrop.classList.remove('open');
    hidePreview();
  }
  var dragStartY=0;
  var dragMoved=false;
  var dragging=false;
  var dragRaf=null;
  function onDragMove(clientY){
    if(!dragging)return;
    if(Math.abs(clientY-dragStartY)>5)dragMoved=true;
    var trackRect=track.getBoundingClientRect();
    var trackHeight=trackRect.height;
    if(trackHeight<=0)return;
    var progress=(clientY-trackRect.top)/trackHeight;
    progress=Math.max(0,Math.min(1,progress));
    var docHeight=document.documentElement.scrollHeight-window.innerHeight;
    if(docHeight<=0)return;
    window.scrollTo({top:progress*docHeight,behavior:'instant'});
    updateThumbPosition();
    showTooltip();
  }
  function snapToNearestBrand(){
    var closest=null;
    var closestDist=Infinity;
    brandData.forEach(function(b){
      if(b.row&&b.row.offsetHeight>0){
        var rect=b.row.getBoundingClientRect();
        var dist=Math.abs(rect.top-window.innerHeight*0.3);
        if(dist<closestDist){closestDist=dist;closest=b}
      }
    });
    if(closest&&closestDist<80){
      closest.row.scrollIntoView({behavior:'smooth',block:'start'});
    }
  }
  function showTooltip(){
    if(!currentBrand)return;
    tooltipEl.textContent=currentBrand;
    var capsuleRect=capsule.getBoundingClientRect();
    tooltipEl.style.top=(capsuleRect.top+capsuleRect.height/2)+'px';
    tooltipEl.classList.add('visible');
  }
  function hideTooltip(){tooltipEl.classList.remove('visible')}
  capsule.addEventListener('touchstart',function(e){
    dragging=true;
    dragMoved=false;
    dragStartY=e.touches[0].clientY;
    haptic(capsule);
    e.preventDefault();
  },{passive:false});
  capsule.addEventListener('touchmove',function(e){
    e.preventDefault();
    if(dragRaf)cancelAnimationFrame(dragRaf);
    var touchY=e.touches[0].clientY;
    dragRaf=requestAnimationFrame(function(){
      onDragMove(touchY);
    });
  },{passive:false});
  capsule.addEventListener('touchend',function(){
    dragging=false;
    if(dragRaf){cancelAnimationFrame(dragRaf);dragRaf=null}
    hideTooltip();
    if(!dragMoved){
      openMenu();
    }
    snapToNearestBrand();
  });
  capsule.addEventListener('click',function(e){
    e.stopPropagation();
    if(menuOpen){closeMenu();return}
    openMenu();
  });
  capsule.addEventListener('keydown',function(e){
    if(e.key==='Enter'||e.key===' '){
      e.preventDefault();
      if(menuOpen){closeMenu();return}
      openMenu();
    }
    if(e.key==='Escape'&&menuOpen)closeMenu();
  });
  backdrop.addEventListener('click',closeMenu);
  menu.querySelectorAll('.brand-capsule-menu-item').forEach(function(item){
    item.addEventListener('click',function(e){
      e.stopPropagation();
      var brand=item.getAttribute('data-brand');
      closeMenu();
      updateCapsule(brand,true);
      haptic(capsule);
      scrollToBrand(brand);
    });
    item.addEventListener('keydown',function(e){
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault();
        var brand=item.getAttribute('data-brand');
        closeMenu();
        updateCapsule(brand,true);
        haptic(capsule);
        scrollToBrand(brand);
      }
    });
    item.addEventListener('mouseenter',function(){
      showPreview(item.getAttribute('data-brand'));
    });
    item.addEventListener('touchstart',function(){
      showPreview(item.getAttribute('data-brand'));
    },{passive:true});
  });
  var brandVisible={};
  var brandNames=brandData.map(function(b){return b.name});
  var observer=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      var brand=entry.target.getAttribute('data-brand');
      if(brand)brandVisible[brand]=entry.isIntersecting;
    });
    var active=null;
    for(var i=0;i<brandNames.length;i++){
      if(brandVisible[brandNames[i]]){active=brandNames[i];break}
    }
    if(active){
      var changed=active!==currentBrand;
      updateCapsule(active,changed);
      updateProgress();
      updateThumbPosition();
      if(changed)haptic(capsule);
    }
  },{rootMargin:'-15% 0px -75% 0px',threshold:0});
  brandData.forEach(function(b){
    if(b.row){
      b.row.setAttribute('data-brand',b.name);
      observer.observe(b.row);
    }
  });
  var cards=document.querySelectorAll('.frag-card');
  var seenCards={};
  cards.forEach(function(card){
    var bn=card.querySelector('.card-brand-name');
    if(!bn)return;
    var brand=bn.textContent.trim();
    if(seenCards[brand])return;
    seenCards[brand]=true;
    card.setAttribute('data-brand',brand);
    observer.observe(card);
  });
  var thumbRaf=null;
  window.addEventListener('scroll',function(){
    var y=window.pageYOffset;
    scrollDist+=Math.abs((window._lastScrollY||0)-y);
    window._lastScrollY=y;
    if(!peeked&&scrollDist>300){
      peeked=true;
      capsule.classList.add('peek');
      setTimeout(function(){capsule.classList.remove('peek')},600);
    }
    if(!thumbRaf){
      thumbRaf=requestAnimationFrame(function(){
        updateThumbPosition();
        thumbRaf=null;
      });
    }
  },{passive:true});
  window._lastScrollY=window.pageYOffset;
  updateCapsule(brandNames[0],false);
  updateProgress();
  updateThumbPosition();
})();}catch(e){console.warn('Brand capsule init failed:',e)}
(function(){
  var items=document.querySelectorAll('.review-item');
  var lightbox=document.getElementById('reviewLightbox');
  var lbImg=document.getElementById('lightboxImg');
  var lbClose=document.getElementById('lightboxClose');
  var lbPrev=document.getElementById('lightboxPrev');
  var lbNext=document.getElementById('lightboxNext');
  var idx=0;
  var imgs=[];
  var tx=0;
  var ty=0;
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){
        var img=e.target.querySelector('img');
        if(img&&img.dataset.src){img.src=img.dataset.src;img.removeAttribute('data-src')}
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  },{rootMargin:'100px'});
  items.forEach(function(item){io.observe(item);imgs.push(item.querySelector('img'))});
  function srcOf(i){var im=imgs[i];return im&&(im.src||im.dataset.src)||''}
  function open(i){idx=i;lbImg.src=srcOf(i);lightbox.classList.add('open');document.body.style.overflow='hidden'}
  function close(){lightbox.classList.remove('open');document.body.style.overflow='';lbImg.removeAttribute('src')}
  function prev(){idx=(idx-1+imgs.length)%imgs.length;lbImg.src=srcOf(idx)}
  function next(){idx=(idx+1)%imgs.length;lbImg.src=srcOf(idx)}
  items.forEach(function(item,i){item.addEventListener('click',function(){open(i)})});
  lbClose.addEventListener('click',close);
  lbPrev.addEventListener('click',prev);
  lbNext.addEventListener('click',next);
  lightbox.addEventListener('click',function(e){if(e.target===lightbox)close()});
  document.addEventListener('keydown',function(e){
    if(!lightbox.classList.contains('open'))return;
    if(e.key==='Escape')close();
    if(e.key==='ArrowLeft')prev();
    if(e.key==='ArrowRight')next();
  });
  lightbox.addEventListener('touchstart',function(e){tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
  lightbox.addEventListener('touchend',function(e){
    var dx=e.changedTouches[0].clientX-tx;
    var dy=e.changedTouches[0].clientY-ty;
    if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>50){dx<0?next():prev()}
  },{passive:true});
})();

(function(){
  var WEEK=window.IRAM_NEW_DAYS_MS||7*86400000;
  function expireNew(){
    var cutoff=Date.now()-WEEK;
    document.querySelectorAll('.frag-cell[data-added]').forEach(function(fc){
      var d=new Date(fc.getAttribute('data-added')+'T00:00:00');
      if(!isNaN(d)&&d.getTime()<cutoff){
        fc.querySelectorAll('.tag').forEach(function(t){
          if(t.textContent.trim()==='NEW')t.remove();
        });
      }
    });
  }
  expireNew();
})();

try{(function(){
  var track=document.getElementById('heroTrack');
  if(!track)return;
  var slides=Array.prototype.slice.call(track.querySelectorAll('.hero-slide'));
  if(slides.length<2)return;
  var dots=Array.prototype.slice.call(document.querySelectorAll('#heroDots .hero-dot'));
  var hero=track.parentElement;
  var idx=0,timer=null,delay=5000;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  function go(n,announce){
    idx=(n+slides.length)%slides.length;
    track.style.transform='translateX('+(-idx*100)+'%)';
    slides.forEach(function(s,i){s.setAttribute('aria-hidden',i===idx?'false':'true');s.inert=i!==idx});
    dots.forEach(function(d,i){
      d.classList.toggle('active',i===idx);
      d.setAttribute('aria-selected',i===idx?'true':'false');
      d.setAttribute('tabindex',i===idx?'0':'-1');
    });
    if(announce)stop();
  }
  function start(){
    if(reduce||document.hidden)return;
    stop();
    timer=setInterval(function(){go(idx+1,false)},delay);
  }
  function stop(){if(timer){clearInterval(timer);timer=null}}
  dots.forEach(function(d,i){d.addEventListener('click',function(){go(i,true);start()})});
  if(hero){
    hero.addEventListener('mouseenter',stop);
    hero.addEventListener('mouseleave',start);
    hero.addEventListener('focusin',stop);
    hero.addEventListener('focusout',start);
    var sx=0,sy=0,armed=false;
    hero.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY;armed=true},{passive:true});
    hero.addEventListener('touchmove',function(e){
      if(!armed)return;
      var dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;
      if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>10){stop();armed='swipe'}
      else if(Math.abs(dy)>10){armed=false}
    },{passive:true});
    hero.addEventListener('touchend',function(e){
      if(!armed)return;
      var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
      armed=false;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){go(idx+(dx<0?1:-1),true);start()}
      else start();
    },{passive:true});
    hero.addEventListener('touchcancel',function(){armed=false;start()},{passive:true});
    hero.addEventListener('keydown',function(e){
      if(e.key==='ArrowRight'){e.preventDefault();go(idx+1,true);start()}
      else if(e.key==='ArrowLeft'){e.preventDefault();go(idx-1,true);start()}
    });
  }
  document.querySelectorAll('[data-hero-jump]').forEach(function(a){
    a.addEventListener('click',function(e){
      var href=a.getAttribute('href')||'';
      if(href.charAt(0)!=='#'||href.length<2)return;
      var t=document.querySelector(href);
      if(!t)return;
      e.preventDefault();
      t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
    });
  });
  document.addEventListener('visibilitychange',function(){document.hidden?stop():start()});
  go(0,false);
  start();
})();}catch(e){console.warn('Hero carousel init failed:',e)}

try{(function(){
  var btn=document.getElementById('threeMlMore');
  var list=document.getElementById('threeMlList');
  var sec=document.getElementById('threeMl');
  if(!btn||!list||!sec)return;
  function esc3(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function num3(n){return Number(n).toLocaleString('en-IN')}
  function ensureRows(){
    var grid=document.getElementById('threeMlGrid');
    if(!grid||grid.getAttribute('data-built')==='1')return;
    var out='';
    (window.__PRODUCTS||[]).forEach(function(p){
      var price=p.prices&&p.prices['4'];
      if(!price)return;
      var st=(p.statusPerSize&&p.statusPerSize['4'])||'ok';
      var fmt='\u20B9'+num3(price);
      var html=fmt;
      if(st==='struck')html='<s>'+fmt+'</s>';
      else if(st==='coming')html='<span class="three-ml-soon">'+fmt+'</span>';
      var off=(st==='struck'||st==='coming')?' three-ml-off':'';
      out+='<div class="three-ml-row'+off+'"><span class="three-ml-name"><b>'+esc3(p.brand)+'</b> '+esc3(p.name)+'</span><span class="three-ml-price">'+html+'</span></div>';
    });
    grid.innerHTML=out;
    grid.setAttribute('data-built','1');
    btn.textContent='Show all '+grid.querySelectorAll('.three-ml-row').length+' fragrances';
  }
  function setOpen(open){
    if(open)ensureRows();
    list.classList.toggle('three-ml-open',open);
    btn.setAttribute('aria-expanded',open?'true':'false');
    if(!open)btn.textContent='Show all '+list.querySelectorAll('.three-ml-row').length+' fragrances';
  }
  btn.addEventListener('click',function(){setOpen(!list.classList.contains('three-ml-open'))});
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a[href="#threeMl"]'):null;
    if(!a||!sec.hasAttribute('hidden'))return;
    sec.removeAttribute('hidden');
    sec.style.display='';
    setOpen(true);
  },true);
})();}catch(e){console.warn('3ml list init failed:',e)}

try{(function(){
  var root=document.getElementById('toastRoot');
  if(!root)return;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  function toast(msg,kind){
    kind=kind||'ok';
    var el=document.createElement('div');
    el.className='toast toast-'+(kind==='err'?'err':'ok');
    el.innerHTML='<span class="toast-icon">'+(kind==='err'?'&#9888;':'&#10003;')+'</span><span class="toast-msg"></span>'
      +'<button type="button" class="toast-x" aria-label="Dismiss">&times;</button>';
    el.querySelector('.toast-msg').textContent=String(msg||'');
    root.appendChild(el);
    var t=null;
    function dismiss(){
      if(t){clearTimeout(t);t=null}
      el.classList.add('out');
      setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el)},reduce?0:240);
    }
    el.querySelector('.toast-x').addEventListener('click',dismiss);
    requestAnimationFrame(function(){el.classList.add('in')});
    t=setTimeout(dismiss,3200);
    while(root.children.length>4)root.removeChild(root.firstChild);
    return dismiss;
  }
  window.__toast=toast;
})();}catch(e){console.warn('Toast init failed:',e)}

try{(function(){
  var bar=document.getElementById('announceBar');
  if(!bar)return;
  var KEY='iram_announce_dismissed';
  var MSGS=['Free shipping over \u20B9999 on 2+ decants',
            'Authentic decants \u00B7 4ml to 30ml \u00B7 ships across India',
            'New arrivals every week \u2014 tap a fragrance for details'];
  function syncH(){
    if(window.innerWidth>768){document.documentElement.style.removeProperty('--announce-h');return}
    document.documentElement.style.setProperty('--announce-h',Math.round(bar.getBoundingClientRect().height)+'px');
  }
  var dismissed=false;
  try{dismissed=sessionStorage.getItem(KEY)==='1'}catch(e){}
  if(dismissed){bar.style.display='none';document.documentElement.style.setProperty('--announce-h','0px');return}
  var i=0;
  var track=document.getElementById('announceTrack');
  if(track&&!reduce()){
    setInterval(function(){
      if(document.hidden||bar.style.display==='none')return;
      i=(i+1)%MSGS.length;
      track.innerHTML='<span></span>';
      track.firstChild.textContent=MSGS[i];
    },6000);
  }
  document.getElementById('announceClose').addEventListener('click',function(){
    bar.style.display='none';
    try{sessionStorage.setItem(KEY,'1')}catch(e){}
    document.documentElement.style.setProperty('--announce-h','0px');
  });
  window.addEventListener('resize',syncH);
  syncH();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(syncH);
  function reduce(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches}
})();}catch(e){console.warn('Announcement init failed:',e)}
