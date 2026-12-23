/* Téléchargement au choix : image PNG ou Word avec graphique natif (valeurs au survol) */
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const x=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fill=i=>`<c:spPr><a:solidFill><a:srgbClr val="${COLORS[i%COLORS.length].slice(1)}"/></a:solidFill></c:spPr>`;
const flags=v=>`<c:showLegendKey val="0"/><c:showVal val="${v}"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/>`;
function chartData(card){
 const trs=$$('tr',card).slice(1).filter(t=>t.className!=='sum').map(t=>[...t.cells].map(c=>c.textContent));
 return{type:$('select',card).value,labels:trs.map(r=>r[0]),values:trs.map(r=>+r[1]),texts:trs.map(r=>`${r[1]} (${r[2]})`)}}

function chartXml({type,labels,values,texts}){
 const round=type==='pie'||type==='doughnut',line=type==='line',bar=type==='bar';
 const pts=labels.map((l,i)=>line?'':`<c:dPt><c:idx val="${i}"/>${bar?'<c:invertIfNegative val="0"/>':''}<c:bubble3D val="0"/>${fill(i)}</c:dPt>`).join('');
 const dl=cfg.settings.chartValues?`<c:dLbls>${texts.map((t,i)=>values[i]?`<c:dLbl><c:idx val="${i}"/><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr b="1"/></a:pPr><a:r><a:t>${x(t)}</a:t></a:r></a:p></c:rich></c:tx>${flags(1)}</c:dLbl>`:'').join('')}${flags(0)}</c:dLbls>`:'';
 const ser=`<c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:v>Effectif</c:v></c:tx>${line?'':fill(0)}${bar?'<c:invertIfNegative val="0"/>':''}${pts}${dl}
 <c:cat><c:strLit><c:ptCount val="${labels.length}"/>${labels.map((l,i)=>`<c:pt idx="${i}"><c:v>${x(l)}</c:v></c:pt>`).join('')}</c:strLit></c:cat>
 <c:val><c:numLit><c:formatCode>General</c:formatCode><c:ptCount val="${values.length}"/>${values.map((v,i)=>`<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`).join('')}</c:numLit></c:val></c:ser>`;
 const ids='<c:axId val="1"/><c:axId val="2"/>';
 const plot=round?`<c:${type}Chart><c:varyColors val="1"/>${ser}<c:firstSliceAng val="0"/>${type==='doughnut'?'<c:holeSize val="50"/>':''}</c:${type}Chart>`
  :line?`<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${ser}<c:marker val="1"/>${ids}</c:lineChart>`
  :`<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ser}<c:gapWidth val="60"/>${ids}</c:barChart>`;
 const ax=(tag,id,pos,cross,grid)=>`<c:${tag}><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${pos}"/>${grid?'<c:majorGridlines/>':''}<c:crossAx val="${cross}"/></c:${tag}>`;
 return `${XML}<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout/>${plot}${round?'':ax('catAx',1,'b',2)+ax('valAx',2,'l',1,true)}</c:plotArea>${round?'<c:legend><c:legendPos val="t"/><c:overlay val="0"/></c:legend>':''}<c:plotVisOnly val="1"/></c:chart></c:chartSpace>`}

const para=(t,b,extra='')=>`<w:p><w:pPr>${extra}</w:pPr><w:r><w:rPr>${b?'<w:b/>':''}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r></w:p>`;
function tableXml(card){
 const W=[5426,1600,2000],edge=n=>`<w:${n} w:val="single" w:sz="4" w:color="9FB0A9"/>`;
 return `<w:tbl><w:tblPr><w:tblW w:w="9026" w:type="dxa"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(edge).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${W.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${$$('tr',card).map((tr,i)=>{const bold=!i||tr.className==='sum';
  return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${[...tr.cells].map((c,k)=>`<w:tc><w:tcPr><w:tcW w:w="${W[k]}" w:type="dxa"/>${i?'':'<w:shd w:val="clear" w:fill="DCE8E3"/>'}</w:tcPr>${para(c.textContent,bold,`<w:spacing w:before="40" w:after="40"/><w:jc w:val="${k?'center':'left'}"/>`)}</w:tc>`).join('')}</w:tr>`}).join('')}</w:tbl>`}

async function saveDocx(cards,name){
 const zip=new JSZip();let body='',rels='',types='';
 cards.forEach((card,i)=>{const n=i+1;
  if(cfg.settings.pngTitle!==false)body+=para($('h3',card).textContent,true,'<w:keepNext/><w:spacing w:before="240" w:after="120"/>');
  body+=`<w:p><w:pPr><w:keepNext/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline><wp:extent cx="5731510" cy="2880000"/><wp:docPr id="${n}" name="Graphique ${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart r:id="rId${n}"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>${tableXml(card)}<w:p/>`;
  rels+=`<Relationship Id="rId${n}" Type="${R}/chart" Target="charts/chart${n}.xml"/>`;
  types+=`<Override PartName="/word/charts/chart${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`;
  zip.file(`word/charts/chart${n}.xml`,chartXml(chartData(card)))});
 const pkg=r=>`${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${r}</Relationships>`;
 zip.file('[Content_Types].xml',`${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>${types}</Types>`);
 zip.file('_rels/.rels',pkg(`<Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/>`));
 zip.file('word/_rels/document.xml.rels',pkg(rels));
 zip.file('word/document.xml',`${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>`);
 const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name.replace(/[\\/:*?"<>|]/g,'').slice(0,60)+'.docx';a.click()}

function chooseFormat(cards,name,button){
 const d=document.createElement('dialog');d.className='format';
 d.innerHTML=`<h3>Choisir le format</h3><div class="row"><button value="docx">Format Word</button><button value="png" class="alt">Image (PNG)</button><button value="" class="alt">Annuler</button></div>`;
 document.body.append(d);d.showModal();d.onclose=()=>d.remove();
 const b=button.getBoundingClientRect(),width=document.documentElement.clientWidth;
 d.style.top=b.bottom+scrollY+6+'px';
 d.style.left=Math.max(8,Math.min(b.right-d.offsetWidth,width-d.offsetWidth-8))+scrollX+'px';
 d.scrollIntoView({block:'nearest'});
 d.onclick=e=>{const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()};
 $$('button',d).forEach(b=>b.onclick=async()=>{d.close();try{if(b.value==='png')savePng(cards,name);else if(b.value)await saveDocx(cards,name)}catch(e){alert('Échec du téléchargement : '+e.message)}})}

/* Valeurs affichées sur les graphiques à l’écran et dans les images */
const valuesPlugin={id:'values',afterDatasetsDraw(chart){
 if(!cfg.settings.chartValues)return;
 const c=chart.ctx,data=chart.data.datasets[0].data;c.save();c.font='bold 13px sans-serif';c.textAlign='center';c.textBaseline='middle';
 chart.getDatasetMeta(0).data.forEach((el,i)=>{if(!data[i])return;
  const p=el.tooltipPosition(),t=`${data[i]} (${pct(data[i],rows.length)})`,round=['pie','doughnut'].includes(chart.config.type),y=round?p.y:Math.max(p.y+(chart.config.type==='bar'?12:-14),12),w=c.measureText(t).width+8;
  c.fillStyle='#fff';c.fillRect(p.x-w/2,y-9,w,18);c.fillStyle='#14251f';c.fillText(t,p.x,y)});c.restore()}};
