(() => {
  let ready;
  function loadPDF() {
    if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (!ready) ready = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/app-assets/vendor/jspdf.umd.min.js?v=4.2.1';
      script.onload = () => window.jspdf?.jsPDF ? resolve(window.jspdf.jsPDF) : reject(Error('PDF library did not load'));
      script.onerror = () => {
        script.remove();
        reject(Error('PDF library could not be loaded'));
      };
      document.head.append(script);
    }).catch(error => { ready = undefined; throw error; });
    return ready;
  }

  function graphic(imagePath, mime = 'image/jpeg') {
    const image = new Image();
    image.src = imagePath;
    return image.decode().then(() => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      return canvas.toDataURL(mime, 0.86);
    });
  }

  const ascii = value => String(value).replace(/[⅛¼⅓⅜½⅝⅔¾⅞]/g, char =>
    ' ' + ({'⅛':'1/8','¼':'1/4','⅓':'1/3','⅜':'3/8','½':'1/2','⅝':'5/8','⅔':'2/3','¾':'3/4','⅞':'7/8'})[char]).replace(/\s+/g,' ').trim();
  window.downloadPHGRecipe = async ({recipe, servings, ingredients, steps}) => {
    const assetVersion = recipe.assetRevision ? '?v=' + encodeURIComponent(recipe.assetRevision) : '';
    const [PDF, dish, prep, logo] = await Promise.all([
      loadPDF(),
      graphic('/app-assets/recipe-images/' + recipe.id + '.webp' + assetVersion),
      graphic('/app-assets/recipe-ingredients/' + recipe.id + '.webp' + assetVersion),
      graphic('/app-assets/header-logo.webp', 'image/png'),
    ]);
    const doc = new PDF({unit:'pt',format:'letter',compress:true});
    const width = 612, margin = 40, content = width - margin * 2;
    const site = 'https://perennialhomeandgardens.com/recipes/#' + recipe.id;
    let y = 50;
    doc.setProperties({title:recipe.title + ' — ' + servings + ' servings',author:'Perennial Home & Gardens'});
    function pageFooter() {
      doc.setFont('helvetica','normal').setFontSize(9).setTextColor('#244435');
      doc.textWithLink('perennialhomeandgardens.com', margin, 757, {url:site});
      doc.text(String(doc.getCurrentPageInfo().pageNumber), width-margin, 757, {align:'right'});
    }
    function ensure(height) {
      if (y + height <= 724) return;
      pageFooter();
      doc.addPage();
      y = 48;
    }
    function lines(value, size = 11, bold = false) {
      const leading = size * 1.38;
      doc.setFont('helvetica',bold?'bold':'normal').setFontSize(size).setTextColor('#244435');
      const wrapped = doc.splitTextToSize(ascii(value), content);
      for (const row of wrapped) {
        ensure(leading);
        doc.setFont('helvetica',bold?'bold':'normal').setFontSize(size).setTextColor('#244435');
        doc.text(row, margin, y);
        y += leading;
      }
    }
    doc.setFillColor('#244435');
    doc.roundedRect(margin, 28, content, 64, 9, 9, 'F');
    doc.addImage(logo,'PNG',margin+12,34,84,51);
    doc.link(margin+12,34,84,51,{url:site});
    doc.setFont('helvetica','bold').setFontSize(11).setTextColor('#ffffff');
    doc.text('GARDEN TO TABLE', width-margin-14, 65, {align:'right'});
    y=116;
    lines(recipe.title, 25, true);
    lines(servings + ' servings', 13, true);
    y+=8;
    const imageWidth = (content-12)/2, imageHeight = imageWidth*2/3;
    doc.addImage(dish,'JPEG',margin,y,imageWidth,imageHeight);
    doc.addImage(prep,'JPEG',margin+imageWidth+12,y,imageWidth,imageHeight);
    y += imageHeight + 15;
    lines('Ingredient photo shows the original 4-serving reference.',9);
    y+=10;
    const directionRows = steps.map((step,index) => (index+1) + '. ' + step);
    const ingredientRows = ingredients.map(ingredient => '• ' + ingredient);
    const leftWidth = 188, gutter = 23, rightWidth = content-leftWidth-gutter;
    function columnRows(values, columnWidth) {
      doc.setFont('helvetica','normal').setFontSize(10);
      return values.map(value=>doc.splitTextToSize(ascii(value),columnWidth));
    }
    const leftRows = columnRows(ingredientRows,leftWidth);
    const rightRows = columnRows(directionRows,rightWidth);
    const extra = recipe.variation ? columnRows([recipe.variation],rightWidth)[0] : [];
    const heightOf = (rows,gap) => rows.reduce((sum,row)=>sum+row.length*13+gap,0);
    const needed = Math.max(heightOf(leftRows,3), heightOf(rightRows,6) + (extra.length ? 19+extra.length*13 : 0));
    if (y+25+needed<=724) {
      const right = margin+leftWidth+gutter;
      doc.setFont('helvetica','bold').setFontSize(16).setTextColor('#244435');
      doc.text('Ingredients',margin,y);
      doc.text('Directions',right,y);
      function drawColumn(rows,x,start,gap) {
        doc.setFont('helvetica','normal').setFontSize(10);
        for(const group of rows) {
          for (const line of group) { doc.text(line,x,start);start+=13; }
          start+=gap;
        }
        return start;
      }
      drawColumn(leftRows,margin,y+25,3);
      const bottom=drawColumn(rightRows,right,y+25,6);
      if (extra.length) {
        doc.setFont('helvetica','bold').setFontSize(11);
        doc.text('Make it your own',right,bottom);
        drawColumn([extra],right,bottom+16,0);
      }
    } else {
      lines('Ingredients',16,true);
      for (const row of ingredientRows) lines(row);
      y+=14;
      ensure(54);
      lines('Directions',16,true);
      for (const row of directionRows) {
        lines(row);
        y+=7;
      }
      if (recipe.variation) {
        ensure(48);
        lines('Make it your own',14,true);
        lines(recipe.variation);
      }
    }
    pageFooter();
    doc.save(recipe.id + '-' + servings + '-servings.pdf');
  };
})();
