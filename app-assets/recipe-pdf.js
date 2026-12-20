(() => {
  let ready;
  function loadPDF() {
    if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (!ready) ready = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/app-assets/vendor/jspdf.umd.min.js?v=4.2.1';
      script.onload = () => window.jspdf?.jsPDF ? resolve(window.jspdf.jsPDF) : reject(Error('PDF library did not load'));
      script.onerror = () => { script.remove(); reject(Error('PDF library could not be loaded')); };
      document.head.append(script);
    }).catch(error => { ready = undefined; throw error; });
    return ready;
  }
  async function graphic(path, mime = 'image/jpeg') {
    const image = new Image(); image.src = path; await image.decode();
    const canvas = document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    canvas.getContext('2d').drawImage(image,0,0);return canvas.toDataURL(mime,0.86);
  }
  const ascii = value => String(value).replace(/[⅛¼⅓⅜½⅝⅔¾⅞]/g,c=>' '+({'⅛':'1/8','¼':'1/4','⅓':'1/3','⅜':'3/8','½':'1/2','⅝':'5/8','⅔':'2/3','¾':'3/4','⅞':'7/8'})[c]).replace(/[–—‑]/g,'-').replace(/\s+/g,' ').trim();
  const home='https://perennialhomeandgardens.com/', recipes=home+'recipes/';
  window.downloadPHGRecipe = async ({recipe,servings,ingredients,steps}) => {
    const version=recipe.assetRevision?'?v='+encodeURIComponent(recipe.assetRevision):'';
    const [PDF,hero,prep,logo,...photos]=await Promise.all([
      loadPDF(),graphic('/app-assets/recipe-images/'+recipe.id+'.webp'+version),
      graphic('/app-assets/recipe-ingredients/'+recipe.id+'.webp'+version),
      graphic('/app-assets/recipe-pdf-logo.png','image/png'),
      ...steps.map((_,i)=>graphic('/app-assets/recipe-steps/'+recipe.id+'-'+(i+1)+'.webp'+version))
    ]);
    const doc=new PDF({unit:'pt',format:'letter',compress:true});
    doc.setProperties({title:recipe.title+' - '+servings+' servings',author:'Perennial Home & Gardens'});
    const green='#29432b',ink='#292b27',gold='#a48e56';
    function wrap(value,width,size=9.5,bold=false) {
      doc.setFont('helvetica',bold?'bold':'normal').setFontSize(size);
      return doc.splitTextToSize(ascii(value),width);
    }
    function text(value,x,y,width,size=9.5,bold=false) {
      const lines=wrap(value,width,size,bold);doc.setTextColor(ink);doc.text(lines,x,y+size,{lineHeightFactor:1.25});return lines.length*size*1.25;
    }
    function header() {
      doc.addImage(logo,'PNG',34,20,107,60.2);doc.link(34,20,107,60.2,{url:home});
      doc.setFont('helvetica','bold').setFontSize(11).setTextColor(green).text('GARDEN TO TABLE',578,43,{align:'right'});
      doc.setFont('helvetica','normal').setFontSize(8).text('PERENNIAL HOME & GARDENS',578,58,{align:'right'});
      doc.setDrawColor(gold).setLineWidth(.65).line(34,93,578,93);
    }
    function footer() {
      doc.setDrawColor(gold).setLineWidth(.5).line(34,762,578,762);
      doc.setFont('helvetica','normal').setFontSize(8).setTextColor(green);
      doc.textWithLink('PerennialHomeAndGardens.com/recipes',34,775,{url:recipes});
      doc.text('FOREVER RECIPE COLLECTION',578,775,{align:'right'});
    }
    header();
    let y=108;doc.setFont('times','bold').setFontSize(21).setTextColor(green);
    const titles=doc.splitTextToSize(ascii(recipe.title),544);doc.text(titles,34,y+21,{lineHeightFactor:1.17});y+=titles.length*24.57+10;
    y+=text(servings+' SERVINGS | '+(recipe.timeLabel || recipe.time+' MINUTES')+(recipe.category==='Drinks' ? (recipe.alcoholic?' | Alcoholic with non-alcoholic option':' | Non-alcoholic'):''),34,y,544,9);y+=12;
    const rows=steps.map((s,i)=>{const lines=wrap((i+1)+'. '+s,240);return {lines,height:Math.max(48,lines.length*11.875)};});
    const need=rows.reduce((sum,r)=>sum+r.height+8,0)+30;
    const heroWidth=Math.max(225,Math.min(322,(740-y-need)*1.5));
    doc.addImage(hero,'JPEG',34,y,heroWidth,heroWidth*2/3);doc.addImage(prep,'JPEG',374,y,204,136);
    let right=y+148;right+=text('Ingredients',374,right,204,13,true)+9;
    for(const row of ingredients) right+=text('• '+row,374,right,204,9.5)+3.3;
    if(servings!==4) right+=text('Photos show the original 4-serving reference.',374,right+6,204,8)+12;
    if(recipe.variation) {right+=8;right+=text('Make it your own',374,right,204,10.5,true)+5;right+=text(recipe.variation,374,right,204,8.5);}
    if(recipe.credit) right+=text(recipe.credit,374,right+12,204,8)+12;
    let start=y+heroWidth*2/3+15;
    if(right>746) throw Error('This serving size needs more ingredient space. Try the 4-serving printable PDF.');
    if(start+need>746) {
      text('Start Cooking continues on the next page.',34,start+5,322,10,true);footer();doc.addPage();header();
      start=111;start+=text(recipe.title,34,start,544,15,true)+10;
    }
    text('Start Cooking',34,start,322,13,true);let stepY=start+27;
    for(let i=0;i<rows.length;i++) {
      if(stepY+rows[i].height>747) {footer();doc.addPage();header();stepY=114;text('Start Cooking - continued',34,stepY,544,13,true);stepY+=28;}
      doc.addImage(photos[i],'JPEG',34,stepY,72,48);
      doc.setFont('helvetica','normal').setFontSize(9.5).setTextColor(ink).text(rows[i].lines,116,stepY+9.5,{lineHeightFactor:1.25});stepY+=rows[i].height+8;
    }
    footer();doc.save(recipe.id+'-'+servings+'-servings.pdf');
  };
})();
