// Deterministic transcription of the public labels collected into ignored work/.
// Never use this output without reviewing parsing failures and label disagreements.
import { readFile, writeFile } from 'node:fs/promises';
import { clarifyCatalogue, clarificationVersion } from './supplement-label-clarifications.mjs';
const source = JSON.parse(await readFile('work/supplement-labels/sources.json', 'utf8'));
const version = '2026-09-10';
const latin = s => s.replace(/[ΑΒΕΚΝΙ]/g, c => ({Α:'A',Β:'B',Ε:'E',Κ:'K',Ν:'N',Ι:'I'}[c]));
const clean = s => latin(s).replace(/^\s*[•-]?\s*(?:of which|from)\s*/i, '').replace(/^•\s*/, '').trim();
function category(name) {
  if (/vitamin|biotin|folic|folate|niacin|nicotinamide$|nicotinic acid|thiamin|riboflavin|pantothenic|carotene|tocopherol/i.test(name)) return 'vitamin';
  if (/^(?:magnesium|calcium|potassium|sodium|chlorine|chloride|copper|iron|zinc|manganese|molybdenum|selenium|silicon|chromium|boron|iodine|phosphorus)|trace (?:salts|mineral)|ionic mineral|mixture of minerals/i.test(name)) return 'mineral';
  if (/oil|fatty acid|linole|linolen|oleic acid|caprylic|triglyceride|lecithin|^EPA|^DHA|eicosapent|docosahex/i.test(name)) return 'lipid';
  if (/glycine|alanine|arginine|aspartic|cystein|glutam|histidine|isoleucine|leucine|lysine|methionine|phenylalanine|serine|threonine|tyrosine|valine|taurine|proline|tryptophan|citrulline|carnitine|theanine|amino acid/i.test(name)) return 'amino-acid';
  if (/extract|d\.e\.|d\.e$|ashwagandha|ginseng|cinnamon|mastiha|mastic|turmeric|ginger|karkad|blackcurrant|water plantain|chasteberry|centella|rhodiola|scutellaria|passion flower|black garlic|olive|origanum|fennel|alfalfa|citrus|bioflavonoid/i.test(name)) return 'botanical';
  return 'other';
}
function ingredient(rawName, amount='', unit='mg', sourceText=rawName, extraForm='') {
  let name = clean(rawName), form = '';
  const groups = [...name.matchAll(/\([^)]*\)|\[[^\]]*\]/g)];
  form = groups.map(m => m[0].slice(1,-1)).join('; ');
  name = name.replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/\s+/g,' ').replace(/[;\s-]+$/, '').trim();
  const aliases = {'niacin':'Vitamin B3','niacin/vitamin b3':'Vitamin B3','thiamin':'Vitamin B1','thiamine':'Vitamin B1','riboflavin':'Vitamin B2','pantothenic acid':'Vitamin B5','β-carotene':'Beta-carotene','beta carotene':'Beta-carotene','betacarotene':'Beta-carotene','a-lipoic acid':'Alpha-lipoic acid','ionic mineras':'Ionic minerals','nicotinic aci d':'Nicotinic acid','bitartrate choline':'Choline bitartrate'};
  name = aliases[name.toLowerCase()] || name;
  if (/^Vitamin D$/i.test(name) && /cholecalciferol/i.test(form)) name = 'Vitamin D3';
  if (extraForm) form = [form,extraForm].filter(Boolean).join('; ');
  if (name.length>160 || form.length>160) throw new Error('Long field: '+rawName);
  return {name,form,category:category(name),amount,unit,sourceText};
}
const quantity = (value, thousand=false) => String(Number(thousand ? value.replaceAll('.','').replace(',','.') : value.replace(',','.')));
const unitName = s => /[μµ]|mcg/i.test(s) ? 'mcg' : /iu/i.test(s) ? 'IU' : s.toLowerCase();
const warnings = [];
function natural(p, id) {
  const header=p.label.split('\n')[0];
  const caps=header.match(/(\d+)\s*κ[άα]ψ/i);
  let serving=caps ? `${caps[1]} capsule${caps[1]==='1'?'':'s'}` : ({25:'1 drop',66:'15 mL',80:'2 scoops (10 g powder)',105:'1 scoop (5 g powder)',73:'1 capsule'}[id]);
  if (!serving) throw new Error('Unresolved serving '+p.name);
  const lines = p.englishLabel.split('\n').slice(1);
  const ingredients = [], notes = [];
  if (id===36) {
    ingredients.push(ingredient('Blend of live bacterial strains','','other','Blend of live friendly bacterial strains (4 x 10 10 live bacteria). 140 mg is placed beside different strains on the Greek and English pages; no mass assigned.','40 billion live organisms; CFU basis not specified'));
    for(const line of lines.filter(x=>/^(Lactobacillus|Lactococcus|Bifidobacterium|Streptococcus)/.test(x))) ingredients.push(ingredient(line.replace(/\s*140\s*mg/,''),'','other',line,'Blend component; individual quantity not disclosed'));
    notes.push('REVIEW: The two language pages place 140 mg beside different bacterial strains. No strain mass is inferred; the blend reports 40 billion live organisms, not a separately specified CFU basis.');
  } else if(id===105) {
    ingredients.push(ingredient('Creatine monohydrate','','mg',p.englishLabel.split('\n')[0]+'; ingredient identity from product name.'));
    notes.push('REVIEW: 5 g is the powder serving weight; no separate active-ingredient quantity is published in the facts section. Check the package.');
  } else for(let line of lines) {
    if (/^Nutrition Declaration/.test(line)) break; // Never mix the per-100g nutrition panel with the serving panel.
    if (/^Free from/.test(line)) continue;
    if (/^(Ingredients:|Contains |\*Ferrochel)/.test(line)) { notes.push(line); continue; }
    if (/^(of which:|Amino Acid mixture)$/.test(line)) continue;
    if (line==='bark extract 20:1') { ingredients.at(-1).form += '; bark extract 20:1'; ingredients.at(-1).sourceText += '\n'+line; continue; }
    const original=line;
    line=latin(line).replace('Vitamin B1 (as thiamine HCl 1,25 mg','Vitamin B1 (as thiamine HCl) 1,25 mg');
    // Only match dose tokens outside parentheses/brackets; enzyme activity is not a mass dose.
    let depth=0, masked=''; for(const c of line){if('(['.includes(c))depth++;masked+=depth?' ':c;if(')]'.includes(c))depth=Math.max(0,depth-1);}
    const match=masked.match(/(\d+(?:[.,]\d+)?)\s*(mg|[μµ]g|mcg|g|IU)\b/i);
    if (!match) { warnings.push(p.name+': '+original); continue; }
    const rawName=line.slice(0,match.index), thousand=(id===80 && match[1]==='10.000') || (id===26 && match[1]==='4.000');
    let item=ingredient(rawName,quantity(match[1],thousand),unitName(match[2]),original);
    if (/^\s*-?\s*(from|of which)/i.test(original)) item.form=[item.form,'Component amount, not additional to parent total'].filter(Boolean).join('; ');
    if (id===61 && item.name==='Vitamin A') item.form+='; amount expressed as RAE, not beta-carotene mass';
    if (id===34 && item.name==='Beta-carotene') {item.amount='';notes.push('REVIEW: Beta-carotene is labelled 1.4 mg with an RE qualifier; mass versus retinol-equivalent basis is unclear. Quantity withheld.');}
    if ((id===92 || id===94) && item.name==='Vitamin D3') { item.amount='';item.sourceText+='\nREVIEW: Greek page says 25 mcg (=1000 IU); English says 25 mg (=1000 IU). Quantity withheld.';notes.push('REVIEW: Vitamin D3 units disagree between Greek and English pages. Check the package.'); }
    if (id===92 && /Ginseng Panax/.test(item.name)) {if(ingredients.some(i=>i.name===item.name))continue;item.amount='';item.sourceText+='\nREVIEW: English also lists 40 mg for this ingredient; Greek lists 80 mg. Quantity withheld.';notes.push('REVIEW: Duplicate, conflicting Panax ginseng quantities in English (80 mg and 40 mg).');}
    if (id===29 && ['Biotin','Chromium','Beta-carotene'].includes(item.name)) {item.amount='';item.sourceText+='\nREVIEW: Greek/English units disagree or are malformed. Quantity withheld.';notes.push('REVIEW: '+item.name+' has conflicting or malformed units between language pages.');}
    if (id===29 && ['Zinc','Iodine'].includes(item.name)) {item.form='';item.sourceText+='\nREVIEW: Chemical forms disagree between Greek and English pages; form left unspecified.';notes.push('REVIEW: '+item.name+' chemical form differs between language pages.');}
    if (id===73) {item.amount='';item.sourceText+='\nREVIEW: Greek Vitamin E total 280 mg, English 270 mg alpha-TE plus 270 mg mixed tocopherols. Package verification required.';}
    ingredients.push(item);
  }
  if(id===73)notes.unshift('REVIEW: Greek/English Vitamin E amounts and tocopherol breakdown conflict; both mass amounts withheld.');
  if(id===84) ingredients[0].sourceText+='\nActivity is 20,000 FU/g of extract, not 20,000 FU per serving.';
  return {serving, ingredients,notes,header};
}
function meetab(p,id) {
  const table=p.tables.find(t=>/analysis|a nalysis|component quantity/i.test(t[0]?.[0]||''));
  if(!table)throw new Error('Missing facts '+p.name);
  const header=table[0].join(' | ');
  const serving=({12:'1/2 scoop',36:'1 tablet',25:'5 g (1 sachet)',34:'2 capsules',23:'1 capsule',24:'2 capsules',17:'1/2 medium scoop',26:'1 tablet',27:'1 tablet',30:'1 tablet',11:'1 scoop',18:'1 capsule',21:'1 capsule',29:'2 tablets',37:'2 capsules',10:'3 capsules',35:'2 capsules',1:'3 capsules',14:'2 capsules',19:'1 capsule',6:'1 tablet'})[id];
  const ingredients=[],notes=[];
  for(const [raw, dose] of table.slice(1)) {
    if(!raw || !dose)continue;
    if(/^\(expressed as RE/.test(raw)) {ingredients.at(-1).sourceText+='\n'+raw+' '+dose+' (not an additional mass ingredient)';continue;}
    const multi=raw.split('\n');
    let name=multi[0].replace(/\*+/g,''),unit=/CFU/.test(dose)?'CFU':/mcg/.test(dose)?'mcg':'mg';
    const token=dose.match(/[\d]+(?:[.,]\d+)?/)?.[0]; if(!token)throw new Error('Unknown dose '+p.name+raw);
    let amount=quantity(token,id===11 && token==='2.880');
    // Store the unambiguous billion-CFU label expression only as source text until unit abbreviation is verified.
    if(/mld/.test(dose)) {amount='';notes.push('REVIEW: '+name+' is printed as "'+dose+'". The abbreviation is retained; numeric CFU is left unknown pending package verification.');}
    if(id===25 && name==='Vitamin B12'){amount='';notes.push('REVIEW: Vitamin B12 is printed as 0.00 mg with 800% NRV; quantity withheld, not treated as zero and not derived from NRV.');}
    if(name==='L-Magnesium Absorbate' || name==='L-Calcium Absorbate')name=name.replace('Absorbate','Ascorbate');
    const item=ingredient(name,amount,unit,raw+' | '+dose, /^-?\s*of which/i.test(raw)?'Component amount, not additional to parent total':'');
    ingredients.push(item);
    for(const strain of multi.slice(1))ingredients.push(ingredient(strain.replace(/'$/,''),'','mg',raw+' | '+dose,'Postbiotic blend component; individual quantity not disclosed'));
  }
  if(id===1 || id===10)notes.push('REVIEW: My AntiOxidant and My Shape currently publish the same facts table and ingredient list. These remain separate, unverified products. Confirm the actual package before recording intake.');
  // Named blend components are recorded as unknown, never assigned a fraction of the blend total.
  const extra=[];
  if(/mixture of digestive enzymes/i.test(p.ingredientsText)) extra.push(...['Amylase','Protease','Glucosamylase','Lipase','Cellulase','Lactase','Pectinase']);
  if(id===35)extra.push(...['L-Glutamine','L-Lysine','L-Proline','L-Glycine','N-Acetyl-L-Cysteine','L-Arginine','L-Leucine','L-Histidine','L-Isoleucine','L-Valine','L-Methionine','L-Tyrosine','L-Glutamic Acid','L-Phenylalanine','L-Serine','L-Threonine','L-Alanine','L-Aspartic Acid','L-Citrulline','L-Taurine','L-Tryptophan']);
  if(id===18) { extra.push('Lyophilised kefir granules'); notes.push('REVIEW: Marketing prose mentions 60 billion CFU and 35 strains, but the facts table names four strains with 1 mld CFU each. Do not infer additional strains or assign the claimed total to these rows.'); }
  if(id===25)extra.push('Acacia fibre','Trace salts');
  for(const name of extra)ingredients.push(ingredient(name,'','mg','Listed in the store ingredient paragraph; no individual quantity disclosed.','Unquantified component; do not add to blend total'));
  return {serving,ingredients,notes,header};
}
const products=source.products.map(p=>{
  const nd=p.brand==='Natural Doctor',id=Number(nd?p.url.match(/-(\d+)\/$/)[1]:p.url.match(/\/(\d+)-/)[1]);
  const {serving,ingredients,notes,header}=nd?natural(p,id):meetab(p,id);
  return {key:(nd?'nd-':'mt-')+id,data:{name:p.name,brand:p.brand,formula:'Web label '+version+' · '+(nd?'Greece':'Swiss store / English'),serving,source:[p.url,p.englishUrl].filter(Boolean).join('\n'),reviewedOn:version,verified:false,ingredients,otherIngredients:[...new Set(notes),'Label serving source: '+header,nd?'Only ingredients published in the facts section are transcribed. Check the physical label for complete excipients/allergens.':'Store ingredient list (includes unquantified ingredients/excipients): '+p.ingredientsText,'Web transcription only; not package-verified. Parent/blend totals and named components overlap: do not add them together. No dosage, interaction or allergy-safety recommendation.'].join('\n\n')}};
});
if(warnings.length)throw new Error('Unparsed label lines:\n'+warnings.join('\n'));
const formsClarified = clarifyCatalogue(products);
await writeFile('work/supplement-labels/catalogue.json',JSON.stringify({version,clarificationVersion,listingSources:source.listings,products},null,2)+'\n');
console.log({formsClarified});
console.log(JSON.stringify({products:products.length,ingredients:products.reduce((n,p)=>n+p.data.ingredients.length,0),unknown:products.flatMap(p=>p.data.ingredients).filter(i=>!i.amount).length,reviewProducts:products.filter(p=>p.data.otherIngredients.includes('REVIEW:')).map(p=>p.data.name)},null,2));
