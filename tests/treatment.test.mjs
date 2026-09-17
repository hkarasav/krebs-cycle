import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { createServer } from 'vite';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(await readFile(new URL('../drizzle/0005_solid_risque.sql', import.meta.url), 'utf8'));
sqlite.exec('CREATE TABLE metabolite_datasets (id TEXT, owner_email TEXT, name TEXT, sample_date TEXT, lab_name TEXT, notes TEXT, measurements_json TEXT, metadata_json TEXT, updated_at TEXT)');
globalThis.__treatmentTestD1 = { prepare(sql) {
  return { bind(...values) { const stmt = sqlite.prepare(sql); return {
    async first() { return stmt.get(...values) ?? null; },
    async all() { return { results: stmt.all(...values) }; },
    async run() { const r = stmt.run(...values); return { meta: { changes: Number(r.changes) } }; },
  }; } };
}, async batch(statements) {
  sqlite.exec('BEGIN');
  try { const results=[]; for (const statement of statements) results.push(await statement.run()); sqlite.exec('COMMIT'); return results; }
  catch(error) { sqlite.exec('ROLLBACK'); throw error; }
} };
const vite = await createServer({ appType: 'custom', configFile: false, logLevel: 'silent', server: { middlewareMode: true }, plugins: [{name:'test-treatment-db', enforce:'pre', resolveId(source, importer) { if (source === '../../../db' && importer?.replaceAll('\\','/').endsWith('/api/treatment/route.ts')) return '\0treatment-test-db'; }, load(id) { if (id === '\0treatment-test-db') return 'export function getD1() { return globalThis.__treatmentTestD1; }'; }}] });
const logic = await vite.ssrLoadModule('/lib/treatment.ts');
const { examinationPlans } = await vite.ssrLoadModule('/lib/examination-plans.ts');
test('eight visits keep the new prescription separate from the previous diet and supplement response', () => {
  const dates = ['2024-01-01','2024-05-01','2024-09-01','2025-01-01','2025-05-01','2025-09-01','2026-01-01','2026-05-01'];
  const datasets = dates.map((sampleDate,i)=>({id:`exam-${i}`,name:`Visit ${i+1}`,sampleDate,measurements:{}}));
  const plans = datasets.map((d,i)=>({id:`plan-${i}`,kind:'plan',revision:1,data:{baselineId:d.id,followupId:'',diet:`Diet ${i+1}`,entries:[{productId:`supplement-${i}`}]} }));
  for (let i=0;i<8;i++) {
    const grouped = examinationPlans(plans,datasets,`exam-${i}`);
    assert.deepEqual(grouped.prescribed.map(p=>p.id),[`plan-${i}`]);
    assert.deepEqual(grouped.incoming.map(p=>p.id),i ? [`plan-${i-1}`] : []);
    if(i) { assert.equal(grouped.incoming[0].data.diet,`Diet ${i}`); assert.equal(grouped.incoming[0].data.entries[0].productId,`supplement-${i-1}`); }
  }
  const explicit = structuredClone(plans); explicit[0].data.followupId='exam-7';
  assert.ok(examinationPlans(explicit,datasets,'exam-7').incoming.some(p=>p.id==='plan-0'));
  assert.ok(!examinationPlans(explicit,datasets,'exam-1').incoming.some(p=>p.id==='plan-0'));
  assert.equal(plans[0].data.followupId,'');
});
test('product choices preserve snapshot identity after catalogue edits or deletion', () => {
  const snapshot = { name: 'Original', brand: 'Old brand', formula: 'Old formula' };
  const current = { id: 'p', kind: 'product', revision: 2, data: { name: 'Renamed', brand: 'New brand', formula: 'New formula' } };
  const entry = { productId: 'p', product: snapshot };
  assert.equal(logic.treatmentProductChoices([current], entry)[0].data, snapshot);
  assert.equal(logic.treatmentProductChoices([], entry)[0].data, snapshot);
  assert.equal(logic.treatmentProductChoices([current], { productId: 'p' })[0].data, current.data);
  assert.equal(current.data.name, 'Renamed');
});
const api = await vite.ssrLoadModule('/app/api/treatment/route.ts');
const catalogue = JSON.parse(await readFile(new URL('../data/store-supplements.json', import.meta.url), 'utf8'));
const photos = await vite.ssrLoadModule('/lib/supplement-photos.ts');
after(async () => { await vite.close(); sqlite.close(); delete globalThis.__treatmentTestD1; });
const product = () => ({ name:'Label A', brand:'Test manufacturer', formula:'2026 label', serving:'2 capsules', source:'Synthetic test label', reviewedOn:'2026-09-10', verified:true, otherIngredients:'', ingredients:[{name:'Vitamin C',form:'ascorbic acid',category:'vitamin',amount:'100',unit:'mg'}] });
const context = {specimenType:'blood',laboratoryMethod:'LC-MS',collectionKind:'fasting',collectionTime:'08:00',fastingHours:'8',exercise:'none',recentIllness:'none',medicationContext:'none'};
const exam = (id, sampleDate, value='12') => ({id,name:id,sampleDate,labName:'Test lab',notes:'',sampleContext:context,measurements:{citrate:{value,low:'1',high:'10',unit:'umol/L',detectionState:'measured'}}});
const baseline = exam('before','2026-01-01'), followup = exam('after','2026-01-12','8');
const entry = () => ({lineId:'line1',productId:'prod1',product:product(),prescribed:'1',actual:'1',daysPerWeek:'7',start:'2026-01-01',end:'',notes:''});
const plan = () => ({name:'Cycle 1',baselineId:'before',followupId:'after',baseline,followup,clinician:'',diet:'Doctor plan',dietActual:'Reported diet',events:'',entries:[entry()]});

test('supplement autocomplete matches an available full label, not partial free text', () => {
  const a={id:'a',data:{...product(),name:'Alpha'}}, b={id:'b',data:{...product(),name:'Beta'}};
  assert.equal(logic.supplementSearchLabel(a.data),'Alpha · Test manufacturer · 2026 label');
  assert.equal(logic.findSupplementChoice([a,b],'  alpha · test manufacturer · 2026 label  '),a);
  assert.equal(logic.findSupplementChoice([a,b],'Alpha'),undefined);
  assert.equal(logic.findSupplementChoice([a,b],''),undefined);
});

test('exposure uses label servings and clips to days strictly between samples', () => {
  const result=logic.ingredientExposure(plan()); assert.equal(result.days,10); assert.equal(result.totals[0].total,1000);
  const p=plan(); p.entries[0].start='2026-01-06';p.entries[0].end='2026-01-07';p.entries[0].actual='0,5';
  assert.equal(logic.ingredientExposure(p).totals[0].total,100);
});

test('regimen totals keep different vitamin forms adjacent and preserve review detail', () => {
  const p=plan();
  Object.assign(p.entries[0], {doseUnit:'capsule',unitsPerServing:'2',prescribed:'2',actual:'1',daysPerWeek:'7'});
  const second=structuredClone(p.entries[0]);second.lineId='line2';second.productId='prod2';second.product.name='Label B';
  second.product.ingredients[0]={...second.product.ingredients[0],form:'calcium ascorbate',amount:'0.1',unit:'g'};
  second.actual='2';second.daysPerWeek='3.5';
  const iu=structuredClone(second);iu.lineId='line3';iu.productId='prod3';iu.product.name='Label C';iu.product.ingredients[0].unit='IU';iu.product.ingredients[0].amount='25';
  p.entries.push(second,iu);
  let totals=logic.planIngredientTotals(p,'2026-01-05');
  assert.equal(totals.activeEntries,3);assert.equal(totals.totals.length,3);
  const mass=totals.totals.filter(row=>row.unit==='mg');
  assert.deepEqual(mass.map(row=>row.name),['Vitamin C','Vitamin C']);
  assert.deepEqual(mass.map(row=>row.forms),[['ascorbic acid'],['calcium ascorbate']]);
  assert.deepEqual(mass.map(row=>row.prescribedTotal),[100,100]);
  assert.deepEqual(mass.map(row=>row.products),[['Label A'],['Label B']]);
  const mineral=structuredClone(second);mineral.lineId='line4';mineral.productId='prod4';mineral.product.name='Mineral';mineral.product.ingredients[0]={...mineral.product.ingredients[0],name:'Magnesium',category:'mineral'};
  const amino=structuredClone(second);amino.lineId='line5';amino.productId='prod5';amino.product.name='Amino';amino.product.ingredients[0]={...amino.product.ingredients[0],name:'L-Glutamine',category:'amino-acid'};
  p.entries.push(amino,mineral);totals=logic.planIngredientTotals(p,'2026-01-05');
  assert.deepEqual(totals.totals.map(row=>row.category),['vitamin','vitamin','vitamin','mineral','amino-acid']);
  p.entries[1].actual='2.';totals=logic.planIngredientTotals(p,'2026-01-05');
  assert.equal(totals.totals.find(row=>row.forms.includes('calcium ascorbate')).actualUnknown,true);
  assert.equal(logic.planIngredientTotals(p,'2025-12-31').totals.length,0);
});

test('vitamin D mass converts to IU, combines across products and exposes the EU adult NRV', () => {
  const p=plan();
  p.entries[0].product.ingredients[0]={name:'Vitamin D3',form:'Cholecalciferol',category:'vitamin',amount:'0.0125',unit:'mg'};
  const second=structuredClone(p.entries[0]);second.lineId='line2';second.productId='prod2';second.product.name='Vitamin D label B';
  second.product.ingredients[0]={name:'Vitamin D3',form:'as cholecalciferol',category:'vitamin',amount:'20000',unit:'IU'};
  p.entries.push(second);
  const result=logic.planIngredientTotals(p,'2026-01-05');
  assert.equal(result.totals.length,1);
  assert.equal(result.totals[0].unit,'IU');
  assert.equal(result.totals[0].prescribedTotal,20500);
  assert.equal(result.totals[0].actualDailyAverage,20500);
  assert.equal(result.totals[0].dailyReference,'5 mcg (200 IU)');
  assert.deepEqual(result.totals[0].forms,['Cholecalciferol']);
  assert.deepEqual(logic.normalizedIngredientQuantity({name:'Vitamin D3',amount:'12.5',unit:'mcg'}),{amount:500,unit:'IU'});
});

test('catalogue totals show common vitamin names, avoid parent-component double counting and preserve product attribution', () => {
  const named = name => catalogue.products.find(record => record.data.name === name)?.data;
  const makeEntry = (name, prescribed, doseUnit, unitsPerServing, lineId) => {
    const supplement = named(name); assert.ok(supplement, name);
    return { lineId, productId:lineId, product:supplement, prescribed, actual:prescribed, doseUnit, unitsPerServing, daysPerWeek:'7', start:'2026-01-01', end:'', notes:'' };
  };
  const p=plan();
  p.entries=[
    makeEntry('My Total Health','2','capsule','2','mth'),
    makeEntry('Anoson','2','capsule','2','anoson'),
    makeEntry('Pure D3','8','drop','1','pure-d3'),
    makeEntry('Complete D3, K2 & Magnesium','1','capsule','1','complete-d3'),
  ];
  const result=logic.planIngredientTotals(p,'2026-01-05');
  const b3=result.totals.filter(row=>row.name==='Vitamin B3');
  assert.equal(b3.length,2);
  const b3Blend=b3.find(row=>row.forms.includes('Nicotinamide + nicotinic acid'));
  const b3Nicotinamide=b3.find(row=>row.forms.includes('Nicotinamide (niacinamide)'));
  assert.equal(b3Blend?.prescribedTotal,17.5);assert.deepEqual(b3Blend?.products,['My Total Health']);
  assert.equal(b3Nicotinamide?.prescribedTotal,200);assert.deepEqual(b3Nicotinamide?.products,['Anoson']);
  assert.equal(result.totals.some(row=>row.name==='Nicotinamide' || row.name==='Nicotinic Acid'),false);
  const d3=result.totals.find(row=>row.name==='Vitamin D3');
  assert.ok(d3);
  assert.equal(d3.prescribedTotal,20500);
  assert.deepEqual(d3.products,['My Total Health','Pure D3','Complete D3, K2 & Magnesium']);
  const b2=result.totals.find(row=>row.name==='Vitamin B2');
  assert.equal(b2?.prescribedTotal,4.8);
  assert.equal(Number(logic.euAdultNrvCoverage(b2.name,b2.prescribedTotal,b2.unit).toFixed(1)),342.9);
});

test('EU adult NRVs cover standardized micronutrients without inventing values', () => {
  assert.equal(logic.euAdultNutrientReference('Vitamin C'),'80 mg');
  assert.equal(logic.euAdultNutrientReference('Magnesium'),'375 mg');
  assert.equal(logic.euAdultNutrientReference('L-Glutamine'),null);
  assert.equal(logic.euAdultNrvCoverage('Vitamin B2',4.8,'mg'),4.8/1.4*100);
  assert.equal(Number(logic.euAdultNrvCoverage('Vitamin B2',4.8,'mg').toFixed(1)),342.9);
  assert.equal(logic.euAdultNrvCoverage('Vitamin B12',0.06,'mg'),2400);
  assert.equal(logic.euAdultNrvCoverage('Vitamin D3',20500,'IU'),10250);
  assert.equal(logic.euAdultNrvCoverage('L-Glutamine',5,'mg'),null);
  assert.equal(logic.euAdultNrvCoverage('Vitamin B2',4.8,'IU'),null);
});

test('familiar package units are detected and converted to label servings', () => {
  const cases = [
    ['2 capsules', 'capsule', '2'], ['3 softgel capsules', 'capsule', '3'], ['1 tablet', 'tablet', '1'],
    ['Powder: 1/2 scoop (1.5 g)', 'scoop', '0.5'], ['Powder: 2 scoops', 'scoop', '2'],
    ['1 sachet (5 g powder)', 'sachet', '1'], ['Liquid: 1 drop', 'drop', '1'], ['Liquid oil: 15 mL', 'mL', '15'],
    ['Use as directed', 'serving', '1'],
  ];
  for (const [serving, unit, unitsPerServing] of cases) assert.deepEqual(logic.supplementDoseBasis({serving}), {unit, unitsPerServing});
  const p=plan(); Object.assign(p.entries[0], {doseUnit:'capsule', unitsPerServing:'2', prescribed:'2', actual:'2'});
  assert.equal(logic.doseAsLabelServings('2',p.entries[0]),1);
  assert.equal(logic.ingredientExposure(p).totals[0].total,1000);
  p.entries[0].actual='1'; assert.equal(logic.ingredientExposure(p).totals[0].total,500);
  const saved=logic.validatePlan(p);assert.equal(saved.entries[0].doseUnit,'capsule');assert.equal(saved.entries[0].unitsPerServing,'2');
  const legacy=logic.validatePlan(plan());assert.equal(legacy.entries[0].doseUnit,'serving');assert.equal(legacy.entries[0].unitsPerServing,'1');
  p.entries[0].unitsPerServing='0';assert.throws(()=>logic.validatePlan(p),/number/);
});

test('new supplement periods default to the first period dates', () => {
  assert.equal(logic.defaultSupplementStart([]),'');
  assert.equal(logic.defaultSupplementStart([],'2026-01-10'),'2026-01-10');
  assert.equal(logic.defaultSupplementEnd([]),'');
  const entries=[{start:'2026-01-15',end:'2026-05-15'},{start:'2026-02-01',end:'2026-06-01'}];
  assert.equal(logic.defaultSupplementStart(entries),'2026-01-15');
  assert.equal(logic.defaultSupplementEnd(entries),'2026-05-15');
});

test('the first supplement period is checked before its dates are reused', () => {
  const baseline='2026-01-15', followup='2026-05-15';
  assert.equal(logic.supplementPeriodDateIssue({start:'',end:''},baseline,followup),'start-required');
  assert.equal(logic.supplementPeriodDateIssue({start:'2026-02-30',end:''},baseline,followup),'start-required');
  assert.equal(logic.supplementPeriodDateIssue({start:'2026-01-14',end:''},baseline,followup),'start-before-baseline');
  assert.equal(logic.supplementPeriodDateIssue({start:'2026-05-15',end:''},baseline,followup),'start-on-or-after-followup');
  assert.equal(logic.supplementPeriodDateIssue({start:'2026-01-15',end:'2026-02-30'},baseline,followup),'end-invalid');
  assert.equal(logic.supplementPeriodDateIssue({start:'2026-01-15',end:'2026-01-14'},baseline,followup),'end-before-start');
  assert.equal(logic.supplementPeriodDateIssue({start:'2026-01-15',end:''},baseline,followup),null);
  assert.equal(logic.supplementPeriodDateIssue({start:'2026-01-15',end:'2026-05-15'},baseline,followup),null);
});

test('examination selectors label retained snapshots rather than changed live records', () => {
  const snapshot=exam('a','2026-01-01');snapshot.name='Original';
  const live=exam('a','2026-02-01');live.name='Corrected';
  const other=exam('b','2026-03-01');const datasets=[live,other];
  const choices=logic.treatmentExaminationChoices(datasets,'a',snapshot);
  assert.equal(choices[0].name,'Original');assert.equal(choices[0].sampleDate,'2026-01-01');
  assert.equal(datasets[0].name,'Corrected');
  assert.deepEqual(logic.treatmentExaminationChoices([other],'a',snapshot),[other,snapshot]);
  assert.deepEqual(logic.treatmentExaminationChoices(datasets,'b',snapshot),datasets);
  assert.deepEqual(logic.treatmentExaminationChoices(datasets,'a'),datasets);
});
test('mass conversion and repeated ingredients preserve unknown amounts and separate IU/forms', () => {
  const p=plan(); const second={...entry(),lineId:'line2',productId:'prod2',product:product()};second.product.ingredients[0].amount='0.1';second.product.ingredients[0].unit='g';second.product.name='Label B';p.entries.push(second);
  let r=logic.ingredientExposure(p);assert.equal(r.totals.length,1);assert.equal(r.totals[0].total,2000);assert.equal(r.totals[0].products.length,2);
  p.entries[1].actual='';r=logic.ingredientExposure(p);assert.equal(r.totals[0].unknown,true);assert.equal(r.unknownEntries,1);
  p.entries[1].product.ingredients[0].unit='IU';assert.equal(logic.ingredientExposure(p).totals.length,2);
  p.entries[1].product.ingredients[0].unit='mg';p.entries[1].product.ingredients[0].form='different form';assert.equal(logic.ingredientExposure(p).totals.length,2);
});

test('known zero intake remains zero despite unknown label amounts or frequency', () => {
  for (const unit of ['mg','IU','other']) {
    const p=plan();p.entries[0].actual='0';p.entries[0].product.ingredients[0].amount='';p.entries[0].product.ingredients[0].unit=unit;
    const r=logic.ingredientExposure(p);
    assert.equal(r.totals[0].total,0);assert.equal(r.totals[0].unknown,false);assert.equal(r.unknownEntries,0);
    p.entries[0].actual='';p.entries[0].daysPerWeek='0';
    assert.equal(logic.ingredientExposure(p).totals[0].unknown,false);
    assert.equal(logic.ingredientExposure(p).unknownEntries,0);
    p.entries[0].daysPerWeek='7';
    assert.equal(logic.ingredientExposure(p).totals[0].unknown,true);
  }
  const p=plan();const stopped={...entry(),lineId:'stopped',productId:'stopped',actual:'0',product:product()};
  stopped.product.ingredients[0].amount='';p.entries.push(stopped);
  let r=logic.ingredientExposure(p);assert.equal(r.totals[0].total,1000);assert.equal(r.totals[0].unknown,false);
  p.entries[0].actual='';r=logic.ingredientExposure(p);assert.equal(r.totals[0].unknown,true);
});
test('validation rejects negative doses, overlapping periods, impossible dates and reversed examinations', () => {
  const p=plan();p.entries[0].actual='-1';assert.throws(()=>logic.validatePlan(p),/number/);
  p.entries[0].actual='0';assert.equal(logic.validatePlan(p).entries[0].actual,'0');
  p.entries.push({...entry(),lineId:'line2'});assert.throws(()=>logic.validatePlan(p),/overlap/);
  p.entries=[entry()];p.entries[0].start='2026-02-30';assert.throws(()=>logic.validatePlan(p),/date/);
  p.entries=[entry()];p.followup=baseline;assert.throws(()=>logic.validatePlanDates(p),/exams/);
  assert.throws(()=>logic.validateSupplement({...product(),ingredients:[{...product().ingredients[0],amount:'Infinity'}]}),/number/);
});
test('response does not infer benefit, calculate mismatched measurements, or misread changed ranges', () => {
  const p=structuredClone(plan()); let r=logic.treatmentResponse(p);assert.equal(r.rows[0].transition,'in-range');assert.equal(r.rows[0].delta,-4);
  p.followup.measurements.citrate.high='20';assert.equal(logic.treatmentResponse(p).rows[0].transition,'range-review');
  p.followup.measurements.citrate.unit='mg/L';assert.equal(logic.treatmentResponse(p).rows[0].delta,null);
  p.followup=structuredClone(followup);p.followup.sampleContext.specimenType='urine';assert.equal(logic.treatmentResponse(p).rows[0].delta,null);
  p.followup=structuredClone(followup);p.followup.measurements.citrate.detectionState='below-quantification-limit';assert.equal(logic.treatmentResponse(p).rows[0].delta,null);
});
function request(method,body, user='owner', query='') { return new Request('https://example.test/api/treatment'+query,{method,headers:{'Content-Type':'application/json','oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test'},...(body?{body:JSON.stringify(body)}:{})}); }
for(const d of [baseline,followup]) sqlite.prepare('INSERT INTO metabolite_datasets VALUES (?,?,?,?,?,?,?,?,?)').run(d.id,'owner@example.test',d.name,d.sampleDate,d.labName,d.notes,JSON.stringify(d.measurements),JSON.stringify({sampleContext:d.sampleContext}),'2026-09-10');
test('private API stores formulas and examination snapshots, rejects conflicts and isolates accounts',async()=>{
  let response=await api.POST(request('POST',{id:'prod1',kind:'product',revision:0,data:product()}));assert.equal(response.status,200);
  response=await api.POST(request('POST',{id:'cycle1',kind:'plan',revision:0,data:plan()}));assert.equal(response.status,200);let saved=await response.json();assert.equal(saved.record.data.entries[0].product.ingredients[0].amount,'100');
  const changed=product();changed.ingredients[0].amount='999';await api.POST(request('POST',{id:'prod1',kind:'product',revision:1,data:changed}));
  sqlite.prepare("UPDATE metabolite_datasets SET measurements_json = ? WHERE id = 'after'").run(JSON.stringify({citrate:{value:'99',low:'1',high:'10',unit:'umol/L'}}));
  response=await api.POST(request('POST',{...saved.record,data:{...saved.record.data,events:'new note'}}));assert.equal(response.status,200);saved=await response.json();assert.equal(saved.record.data.entries[0].product.ingredients[0].amount,'100');assert.equal(saved.record.data.followup.measurements.citrate.value,'8');
  response=await api.POST(request('POST',{id:'cycle1',kind:'plan',revision:1,data:plan()}));assert.equal(response.status,409);
  response=await api.GET(request('GET',null,'stranger'));assert.deepEqual((await response.json()).records,[]);
  response=await api.POST(request('POST',{id:'foreign',kind:'plan',revision:0,data:plan()},'stranger'));assert.equal(response.status,400);
  response=await api.DELETE(request('DELETE',null,'stranger','?id=cycle1&revision=2'));assert.equal(response.status,409);
  response=await api.DELETE(request('DELETE',null,'owner','?id=prod1&revision=2'));assert.equal(response.status,200);
  response=await api.GET(request('GET'));assert.equal((await response.json()).records[0].data.entries[0].product.name,'Label A');
  response=await api.GET(new Request('https://example.test/api/treatment'));assert.equal(response.status,401);
});

test('store catalogue validates all 73 products and preserves source uncertainty and serving bases', () => {
  assert.equal(catalogue.products.length,73);
  assert.equal(new Set(catalogue.products.map(p=>p.key)).size,73);
  assert.equal(catalogue.products.filter(p=>p.key.startsWith('nd-')).length,52);
  for(const p of catalogue.products) { assert.doesNotThrow(()=>logic.validateSupplement(p.data),p.data.name); assert.equal(p.data.verified,false); assert.ok(p.data.ingredients.every(i=>i.sourceText)); assert.notEqual(logic.supplementDoseBasis(p.data).unit,'serving',p.data.serving); }
  const get=key=>catalogue.products.find(p=>p.key===key).data;
  assert.equal(get('nd-80').ingredients[0].amount,'10000');
  assert.equal(get('nd-26').ingredients[0].amount,'4000');
  assert.equal(get('mt-11').ingredients[0].amount,'2880');
  assert.equal(get('nd-66').ingredients.length,1); assert.equal(get('nd-66').ingredients[0].amount,'14');
  assert.equal(get('nd-25').serving,'Liquid: 1 drop (mL per drop not disclosed)'); assert.equal(get('mt-12').serving,'Powder: 1/2 scoop (1.5 g); full scoop = 3 g');
  assert.equal(get('mt-17').ingredients.find(i=>i.name==='Magnesium').form,'Magnesium citrate');
  assert.equal(get('mt-30').ingredients.find(i=>i.name==='Magnesium').form,'Magnesium citrate');
  assert.equal(get('mt-17').ingredients.find(i=>i.name==='Magnesium').amount,'91.8');
  assert.equal(get('mt-17').serving,'Powder: 1/2 scoop (1.2 g); full scoop = 2.4 g');
  assert.equal(get('mt-30').serving,'1 tablet');
  assert.match(get('mt-17').source,/meetab\.it/);
  assert.ok(catalogue.products.every(p=>p.data.servingNotes));
  assert.equal(get('mt-27').ingredients.find(i=>i.name==='Magnesium').form,'');
  assert.equal(get('mt-25').ingredients.find(i=>i.name==='Vitamin B12').amount,'');
  for(const key of ['nd-92','nd-94']) assert.equal(get(key).ingredients.find(i=>i.name==='Vitamin D3').amount,'');
  assert.equal(get('nd-92').ingredients.filter(i=>i.name==='Ginseng Panax root extract').length,1);
  for(const name of ['Biotin','Chromium','Beta-carotene']) assert.equal(get('nd-29').ingredients.find(i=>i.name===name).amount,'');
  assert.ok(get('nd-73').ingredients.every(i=>i.amount===''));
  assert.ok(get('nd-36').ingredients.every(i=>i.amount===''));
  assert.ok(get('mt-35').ingredients.some(i=>i.name==='L-Glutamine'&&i.amount===''));
});

test('label clarification updates old untouched imports but preserves edits, deletions and cycle snapshots',async()=>{
  const owner='old-catalogue-owner', digest=createHash('sha256').update(owner).digest('hex');
  const old=structuredClone(catalogue.products.find(p=>p.key==='mt-17').data);
  old.serving='1/2 medium scoop'; delete old.servingNotes;old.ingredients.find(i=>i.name==='Magnesium').form='';
  const id='store:mt-17:'+digest, editedId='store:mt-30:'+digest;
  const insert=sqlite.prepare('INSERT INTO treatment_records (id,owner_key,kind,payload_json,revision) VALUES (?,?,?,?,?)');
  insert.run('catalogue:'+catalogue.version+':'+digest,owner,'catalogue-import','{}',1);
  insert.run(id,owner,'product',JSON.stringify(old),1);
  insert.run(editedId,owner,'product',JSON.stringify({...old,name:'My manually corrected label'}),2);
  const snapshot=JSON.stringify({...plan(),entries:[{...entry(),product:old}]});
  insert.run('historical-cycle',owner,'plan',snapshot,1);
  let response=await api.POST(request('POST',{action:'import-catalogue'},owner));assert.equal(response.status,200);assert.equal((await response.json()).clarified,1);
  let records=(await (await api.GET(request('GET',null,owner))).json()).records;
  assert.equal(records.length,3);assert.equal(records.find(r=>r.id===id).revision,3);
  assert.equal(records.find(r=>r.id===id).data.ingredients.find(i=>i.name==='Magnesium').form,'Magnesium citrate');
  assert.equal(records.find(r=>r.id===editedId).data.name,'My manually corrected label');
  assert.equal(records.find(r=>r.id==='historical-cycle').data.entries[0].product.serving,'1/2 medium scoop');
  response=await api.POST(request('POST',{action:'import-catalogue'},owner));assert.equal((await response.json()).clarified,0);
});

test('one-time catalogue import is private, hides bookkeeping, and never overwrites or resurrects records',async()=>{
  const owner='catalogue-owner';
  let response=await api.POST(request('POST',{action:'import-catalogue'},owner));assert.equal(response.status,200);assert.equal((await response.json()).imported,73);
  let records=(await (await api.GET(request('GET',null,owner))).json()).records;assert.equal(records.length,73);assert.ok(records.every(r=>r.kind==='product'));
  const changed=records[0],removed=records[1]; changed.data.name='My package correction';
  assert.equal((await api.POST(request('POST',changed,owner))).status,200);
  assert.equal((await api.DELETE(request('DELETE',null,owner,'?id='+removed.id+'&revision='+removed.revision))).status,200);
  response=await api.POST(request('POST',{action:'import-catalogue'},owner));assert.equal((await response.json()).imported,0);
  records=(await (await api.GET(request('GET',null,owner))).json()).records;assert.equal(records.length,72);assert.equal(records.find(r=>r.id===changed.id).data.name,'My package correction');assert.ok(!records.some(r=>r.id===removed.id));
  assert.deepEqual((await (await api.GET(request('GET',null,'catalogue-other'))).json()).records,[]);
  response=await api.POST(request('POST',{action:'import-catalogue'},'catalogue-other'));assert.equal((await response.json()).imported,73);
  const other=(await (await api.GET(request('GET',null,'catalogue-other'))).json()).records;assert.ok(!other.some(r=>r.id===changed.id));
  response=await api.POST(new Request('https://example.test/api/treatment',{method:'POST',body:JSON.stringify({action:'import-catalogue'})}));assert.equal(response.status,401);
});

test('photo backfill adds only metadata, preserves edits and snapshots, and does not resurrect deletions', async () => {
  const owner = 'photo-owner', digest = createHash('sha256').update(owner).digest('hex');
  const original = structuredClone(catalogue.products.find(p => p.key === 'mt-17').data);
  const id = 'store:mt-17:' + digest;
  const changed = { ...original, ingredients: original.ingredients.map(i => ({ ...i, amount: '123' })) };
  const insert = sqlite.prepare('INSERT INTO treatment_records (id,owner_key,kind,payload_json,revision) VALUES (?,?,?,?,?)');
  insert.run('catalogue:' + catalogue.version + ':' + digest, owner, 'catalogue-import', '{}', 1);
  insert.run('catalogue:' + catalogue.clarificationVersion + ':' + digest, owner, 'catalogue-import', '{}', 1);
  insert.run(id, owner, 'product', JSON.stringify(changed), 8);
  insert.run('store:mt-30:' + digest, owner, 'product', JSON.stringify({ ...original, name: 'Different package' }), 4);
  const historical = JSON.stringify({ ...plan(), entries: [{ ...entry(), product: original }] });
  insert.run('photo-historical', owner, 'plan', historical, 1);
  const result = await (await api.POST(request('POST', { action: 'import-catalogue' }, owner))).json();
  assert.equal(result.photosAdded, 1);
  const row = sqlite.prepare('SELECT payload_json,revision FROM treatment_records WHERE id = ?').get(id);
  assert.equal(row.revision, 9);
  assert.deepEqual(JSON.parse(row.payload_json), { ...changed, photoKey: 'mt-17' });
  assert.equal(sqlite.prepare('SELECT payload_json FROM treatment_records WHERE id = ?').get('photo-historical').payload_json, historical);
  assert.equal(JSON.parse(sqlite.prepare('SELECT payload_json FROM treatment_records WHERE id = ?').get('store:mt-30:' + digest).payload_json).photoKey, undefined);
  assert.equal((await (await api.POST(request('POST', { action: 'import-catalogue' }, owner))).json()).photosAdded, 0);
  assert.equal((await (await api.GET(request('GET', null, owner))).json()).records.length, 3);
});

test('photo validation only retains exact product matches and never changes clinical content', () => {
  const p = { ...catalogue.products.find(p => p.key === 'mt-17').data, photoKey: 'mt-17' };
  assert.equal(logic.validateSupplement(p).photoKey, 'mt-17');
  assert.equal(photos.getSupplementPhoto(p).key, 'mt-17');
  for (const field of ['name', 'brand', 'formula', 'source']) {
    assert.equal(logic.validateSupplement({ ...p, [field]: 'Changed identity' }).photoKey, undefined);
    assert.equal(photos.getSupplementPhoto({ ...p, [field]: 'Changed identity' }), undefined);
  }
  assert.equal(logic.validateSupplement({ ...p, photoKey: 'https://tracker.test/image' }).photoKey, undefined);
  assert.equal(logic.validateSupplement({ ...p, photoKey: 'nd-25' }).photoKey, undefined);
});
