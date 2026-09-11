// Reviewed label clarifications. Values refer to nutrients, not the mass of their source salts.
// No forms are inferred from a nutrient's usual commercial formulation.
export const clarificationVersion = 'forms-servings-2026-09-10';
export function clarifyCatalogue(products) {
  const forms = {
    'mt-12': {'Vitamin C':'L-ascorbic acid','Bioflavonoids from Orange':'Sweet orange fruit dry extract, 60% bioflavonoids'},
    'mt-36': {'Vitamin C':'L-ascorbic acid, calcium ascorbate, ascorbyl palmitate, magnesium ascorbate; proportions not disclosed','Lysine':'L-lysine','Proline':'L-proline','Citrus sinensis':'Fruit extract, 60% bioflavonoids'},
    'mt-25': {'Potassium':'Tripotassium citrate; trace-salt contribution not separated','Sodium':'Sodium chloride, sodium ascorbate, trisodium citrate; trace salts, proportions not disclosed','Chlorine':'Sodium chloride; trace-salt contribution not separated','Magnesium':'Magnesium carbonate; trace-salt contribution not separated','Vitamin C':'Sodium ascorbate, calcium ascorbate; proportions not disclosed','Vitamin B6':'Pyridoxine hydrochloride','Vitamin B12':'Methylcobalamin'},
    'mt-34': {'Vitamin C':'Ascorbic acid, calcium ascorbate, magnesium ascorbate; proportions not disclosed','Vitamin E':'Vitamin E acetate (source says natural vitamin E 50% acetate)','Vitamin B12':'Methylcobalamin'},
    'mt-23': {'Karkadè flowers dry extract':'Hibiscus sabdariffa flowers; source extract ratio E:D=1:4','Blackcurrant leaves dry extract':'Ribes nigrum leaves; source extract ratio E:D=1:4','Water plantain rhizome dry extract':'Alisma rhizome; source extract ratio E:D=1:10'},
    'mt-24': {'Krill oil':'Antarctic krill lipid extract (Euphausia superba)'},
    'mt-17': {'Magnesium':'Magnesium citrate','Calcium':'Calcium citrate'},
    'mt-30': {'Magnesium':'Magnesium citrate','Calcium':'Calcium citrate','Vitamin D3':'Cholecalciferol'},
    'mt-26': {'Rhodiola rosea d.e. 3%':'Root dry extract; 3% rosavin','Ashwagandha d.e. 2.5%':'Root dry extract; 2.5% withanolides','Vitamin E':'D-alpha-tocopherol and natural mixed tocopherols'},
    'mt-27': {'Scutellaria root d.e.':'Scutellaria baicalensis root dry extract; 30% baicalin','Passion flower herb d.e. 3.5%':'Passiflora incarnata herb dry extract; 3.5% vitexin','Vitamin E':'D-alpha-tocopherol and natural mixed tocopherols','Vitamin B3':'Nicotinamide and nicotinic acid'},
    'mt-21': {'Vitamin B1':'Thiamine hydrochloride'},
    'mt-29': {'Black garlic':'Allium sativum bulb dry extract; 0.1% S-allylcysteine; D:E=3:1','Cinnamon bark':'Cinnamomum zeylanicum bark dry extract; D:E=4:1','Olive leaves':'Olea europaea leaves dry extract; 6% oleuropein; D:E=4:1','Origanum leaves':'Origanum vulgare leaves dry extract; D:E=4:1','Fennel fruits':'Foeniculum vulgare fruit dry extract; D:E=4:1'},
    'mt-37': {'Pomegranate d.e':'Punica granatum pericarp dry extract; 40% ellagic acid','Postbiotic ferment mix':'Lyophilised postbiotic concentrate; variable proportions, not live-organism CFU'},
    'mt-14': {'Turmeric rhizome d.e.':'Curcuma longa rhizome dry extract; 95% curcuminoids','Black pepper fruit d.e.':'Piper nigrum fruit extract; 98% piperine'},
    'nd-34': {'Magnesium':'Magnesium bisglycinate and magnesium citrate; nutrient contributions shown separately','Vitamin E':'D-alpha-tocopherol and natural mixed tocopherols','Vitamin B3':'Nicotinamide and nicotinic acid'},
    'nd-72': {'Zinc':'Zinc picolinate (identity stated in product name)'},
    'nd-88': {'Creatine':'Creatine monohydrate (identity stated in product name)'},
  };
  const multi = {'Vitamin B1':'Thiamine hydrochloride','Vitamin B2':'Riboflavin','Vitamin B6':"Pyridoxal-5'-phosphate",'Vitamin B5':'Calcium D-pantothenate','Choline':'Choline bitartrate','Chromium':'Chromium picolinate','Selenium':'L-selenomethionine','Vitamin D3':'Cholecalciferol'};
  for (const key of ['mt-6','mt-35','mt-1','mt-10']) forms[key]={...multi,...forms[key]};
  for (const key of ['mt-6','mt-35']) Object.assign(forms[key],{'Vitamin E':'D-alpha-tocopherol acetate and natural mixed tocopherols','Vitamin B3':'Nicotinamide and nicotinic acid','Vitamin K2':'Menaquinone-7','Zinc':'Zinc citrate','Manganese':'Manganese gluconate','Boron':'Sodium borate','Copper':'Copper gluconate'});
  Object.assign(forms['mt-6'],{'Vitamin C':'L-ascorbic acid','Potassium':'Potassium citrate; trace-mineral contribution not separated','Vitamin B12':'Methylcobalamin'});
  Object.assign(forms['mt-35'],{'Vitamin C':'L-magnesium ascorbate and L-calcium ascorbate'});
  for (const key of ['mt-1','mt-10']) Object.assign(forms[key],{'Cinnamon dry extract':'Cinnamomum zeylanicum bark dry extract; D:E=4:1','Green tea dry extract':'Camellia sinensis leaves dry extract; 65% catechins, 40% EGCG','Vitamin C':'L-ascorbate and L-ascorbic acid; ascorbate cation not specified','Magnesium':'Magnesium citrate','Vitamin E':'D-alpha-tocopheryl and D-alpha-tocopheryl acetate (as printed)','Vitamin B3':'Nicotinic acid and nicotinamide','Vitamin K':'Menaquinone; subtype not disclosed','Vitamin B12':'Methylcobalamin','Biotin':'D-biotin','Folic Acid':'L-calcium methylfolate'});
  const servings={
    'mt-17':['Powder: 1/2 scoop (1.2 g); full scoop = 2.4 g','Swiss MY11 facts are per half scoop. Matching MY11 Italian manufacturer page states half scoop = 1,200 mg; full scoop 2.4 g is calculated by doubling. Confirm the market formulation and supplied scoop on your package.','https://meetab.it/it/per-lo-stress/11-integratore-magnesio-my-calmag.html'],
    'mt-12':['Powder: 1/2 scoop (1.5 g); full scoop = 3 g','Source states 1 scoop = 3 g; the facts table is per half scoop. Half-scoop weight 1.5 g is calculated from that labelled full-scoop weight.'],
    'mt-11':['Powder: 1 scoop (3 g)','Source explicitly states 1 scoop contains 3 g.'],
    'mt-25':['1 sachet (5 g powder)','Source states 20 sachets of 5 g; nutrition values are per 5 g (one sachet).'],
    'nd-80':['Powder: 2 scoops (10 g); 1 scoop = 5 g','Source specifies 2 scoops = 10 g powder. Single-scoop weight 5 g is calculated by dividing that label weight by two.'],
    'nd-105':['Powder: 1 scoop (5 g)','Source specifies 1 scoop = 5 g powder. This is serving weight, not a separately verified active-creatine quantity.'],
    'nd-25':['Liquid: 1 drop (mL per drop not disclosed)','Facts are per one drop. The source does not specify mL per drop; bottle volume is not a drop-size measurement. Use the supplied dropper; do not infer drops per mL.'],
    'nd-66':['Liquid oil: 15 mL (3 × 5 mL)','Facts specify 15 mL oil. The 14 g ingredient mass is not 14 mL, and the separate per-100-g panel is not the serving basis.'],
    'nd-14':['3 softgel capsules','The English facts panel specifies three softgel capsules per label serving.'],
    'mt-30':['1 tablet','Facts are per one tablet, not per scoop. Tablet and powder are separate product entries.'],
  };
  let enriched=0;
  for(const product of products){
    const {key,data:p}=product;
    for(const i of p.ingredients){
      const form=forms[key]?.[i.name];
      if(form){i.form=form;i.sourceText+='\nForm clarification from the linked product ingredient list'+(key==='nd-72'||key==='nd-88'?' / product name':'')+': '+form+'. Nutrient amount unchanged.';enriched++;}
      // Some ingredient names already state the chemical form; repeat it explicitly for readability.
      else if(!i.form && /^(?:L-carnitine[- ](?:L-)?tartrate|Choline bitartrate|Nicotinamide riboside chloride|Nicotinamide mononucleotide|Creatine monohydrate|Sodium butyrate|Sodium Molybdate)$/i.test(i.name)) {i.form=i.name;i.sourceText+='\nChemical identity is stated in the ingredient name.';enriched++;}
    }
    const s=servings[key];
    p.servingNotes=s?.[1] || `Nutrition values apply to ${p.serving}, not automatically to one capsule/tablet or the prescribed daily dose. Unit weight is not required for counting intact capsules/tablets; no powder-weight conversion is inferred.`;
    if(s)p.serving=s[0];
    if(s?.[2])p.source+='\n'+s[2];
    if(key==='mt-27')p.servingNotes+=' The source spells the magnesium ingredient "bislicinate"; the chemical form remains unspecified pending package confirmation.';
  }
  return enriched;
}
