// Shared by the form and the Worker. Accept only fields used to deliver this cart.
export const provinces = {
  AB:'Alberta', BC:'British Columbia', MB:'Manitoba', NB:'New Brunswick',
  NL:'Newfoundland and Labrador', NT:'Northwest Territories', NS:'Nova Scotia',
  NU:'Nunavut', ON:'Ontario', PE:'Prince Edward Island', QC:'Quebec',
  SK:'Saskatchewan', YT:'Yukon'
};
const regions = {AB:'T', BC:'V', MB:'R', NB:'E', NL:'A', NT:'X', NS:'B', NU:'X',
  ON:'KLMNP', PE:'C', QC:'GHJ', SK:'S', YT:'Y'};
export const limits = {email:254,name:100,phone:25,line1:150,line2:100,city:80,state:2,postal_code:7,country:2};

export function deliveryDetails(input, physical) {
  const errors = {}, value = {};
  function field(key, message, optional=false) {
    const raw = input?.[key] ?? '';
    const text = typeof raw === 'string' ? raw.trim().replace(/ +/g,' ') : '';
    if ((!optional && !text) || typeof raw !== 'string' || raw.length > limits[key] ||
        /[\u0000-\u001f\u007f]/.test(raw)) errors[key] = message;
    value[key] = text;
    return text;
  }
  const email = field('email','Enter your email address.');
  if (email && (!/^[^@\s<>]+@[^@\s<>.]+(?:\.[^@\s<>.]+)+$/.test(email) || email.includes('..'))) {
    errors.email = 'Use an email address like name@example.com.';
  }
  const state = field('state','Choose a province or territory.');
  if (!Object.hasOwn(provinces,state)) errors.state = 'Choose a province or territory.';
  if (!physical) return {value,errors};
  field('name','Enter the recipient’s full name.');
  const phone = field('phone','Check the phone number.',true);
  if (phone && (!/^\+?[\d ().-]+$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g,'')))) {
    errors.phone = 'Use 10 to 15 digits, including the area code, or leave this blank.';
  }
  field('line1','Enter the street address or PO box.');
  field('line2','Check the apartment or unit.',true);
  field('city','Enter the city or town.');
  const code = field('postal_code','Enter your postal code.').toUpperCase().replace(/ /g,'');
  if (!/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ]\d[ABCEGHJ-NPRSTVWXYZ]\d$/.test(code)) {
    errors.postal_code = 'Use a Canadian postal code like V6B 1A1.';
  } else if (!errors.state && !regions[state].includes(code[0])) {
    errors.postal_code = 'Check that the postal code matches the province or territory.';
  } else value.postal_code = code.slice(0,3) + ' ' + code.slice(3);
  if (field('country','Shipping is available within Canada.') !== 'CA') {
    errors.country = 'Shipping is available within Canada.';
  }
  return {value,errors};
}
