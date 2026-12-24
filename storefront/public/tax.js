// For the Canadian sandbox only. Work in integer cents after discounts.
// GST/HST and BC PST are applied independently and rounded once per tax.
const hst = {ON:13,NS:14,NB:15,NL:15,PE:15};
const round = (cents,percent) => Math.floor((cents*percent+50)/100);
export const sumTax = taxes => taxes.reduce((sum,t)=>sum+t.cents,0);

export function estimateTaxes(items,shipping,state) {
  // Inputs are validated by the Worker. Only printed items use the shipping service.
  const printed = items.reduce((sum,i)=>sum+(i.digital?0:i.quantity*i.price),0);
  const subtotal = items.reduce((sum,i)=>sum+i.quantity*i.price,0);
  const rate = Object.hasOwn(hst,state) ? hst[state] : 5;
  const taxes = [{label:rate===5?'GST':'HST',rate,cents:round(subtotal+shipping,rate)}];
  // Preview assumes a PST-collecting BC seller and separately sold, non-executable
  // STL designs. Do not use these assumptions to collect or file real tax.
  if (state==='BC' && printed) taxes.push({label:'B.C. PST',rate:7,cents:round(printed+shipping,7)});
  return taxes;
}
