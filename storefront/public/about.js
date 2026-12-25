import {brand, icon} from './ui.js';
import {hasProducts} from './shop.js';

const principles = [
  ["microscope", "Research-driven", "Peer-reviewed studies in materials, manufacturing and life sciences guide our design decisions."],
  ["lock-open", "Designed for access", "We publish open designs and assembly guides so others can build equipment with affordable parts."],
  ["cog", "Frugal engineering", "We use standard components and local fabrication to keep costs low and make repairs easier."],
  ["handshake", "Technical partnerships", "We work alongside universities, clinicians and companies to design and test prototypes together."]
];

const partners = [
  ["graduation-cap", "Universities and labs", "We design instruments, develop firmware and document equipment so other labs can reproduce the work."],
  ["building-2", "Businesses and startups", "We help teams test a product idea and refine a working prototype before investing in production."],
  ["lightbulb", "Individuals and makers", "We work with inventors, designers and clinicians to turn an initial sketch into a part they can test."]
];

const services = [
  ["microscope", "Engineering research", "We review the literature, assess feasibility and design experiments to test an idea."],
  ["pencil-ruler", "Product design and CAD", "We create 3D models and technical drawings for printing, machining and fabrication."],
  ["blocks", "Prototyping and fabrication", "We build and test physical prototypes in-house using resin and filament 3D printers."],
  ["lightbulb", "Technical consulting", "We compare materials, manufacturing methods and costs to help teams choose a design."],
  ["cog", "Custom products and licensing", "We supply custom components and license design files for local production."],
  ["lock-open", "Open-source hardware", "We document parts, assembly and firmware, and prepare designs for OSHWA certification."]
];

// Compact display titles, with the DOI as the permanent link.
const papers = [
  ["2026", "Open-source CR2032 battery crimper", "HardwareX", "10.1016/j.ohx.2026.e00865"],
  ["2026", "3D printing battery anodes from waste plastic and solar cells", "Electrochem", "10.3390/electrochem7040040"],
  ["2026", "Making two-piece 3D-printed forearm crutches easier to reproduce", "Disability and Rehabilitation: Assistive Technology", "10.1080/17483107.2026.2702838"],
  ["2026", "How pyrolysis temperature affects 3D-printed silicon–carbon anodes", "Next Materials", "10.1016/j.nxmate.2026.102281"],
  ["2026", "Replacing peat cups in vertical farming with polypropylene containers", "Journal of Cleaner Production", "10.1016/j.jclepro.2025.147389"],
  ["2025", "Open source inert gas glove box", "HardwareX", "10.1016/j.ohx.2025.e00702"],
  ["2025", "Recycling silicon solar cells into 3D-printed battery anodes", "RSC Sustainability", "10.1039/D4SU00808A"],
  ["2025", "Open-source 3D printable forearm crutch", "PLOS ONE", "10.1371/journal.pone.0318987"],
  ["2025", "Carbon savings from replacing concrete with recycled polycarbonate and sand", "Sustainability", "10.3390/su17030839"],
  ["2024", "A review of 3D printing batteries", "Batteries", "10.3390/batteries10030110"],
  ["2023", "Open source scientific bottle roller", "HardwareX", "10.1016/j.ohx.2023.e00445"],
  ["2023", "Leaf protein from North American conifers, yield and toxin analysis", "Biomass", "10.3390/biomass3020011"],
  ["2023", "A solar-powered open-source ball mill for on-grid and off-grid use", "HardwareX", "10.1016/j.ohx.2023.e00423"],
  ["2022", "Hydrogen storage in layered magnesium–nickel composites", "International Journal of Hydrogen Energy", "10.1016/j.ijhydene.2021.10.096"]
];

const projects = [
  {
    id: 'brain', title: 'Brain slicer and cuber', category: 'Research hardware',
    summary: 'A custom device to help brain banks prepare consistent tissue slices and blocks.',
    overview: 'A 3D-printed tool designed to help research teams prepare uniform slices and cubes.',
    approach: 'The frame guides a set of parallel cutters. A shaped base supports the sample and helps keep it in position.',
    caption: 'Design features',
    details: [['layers', 'Slices'], ['pencil-ruler', 'CAD design'], ['box', 'Cubes']]
  },
  {
    id: 'saliva', title: 'Saliva collection kit', category: 'Sample collection',
    summary: 'A tube, cap and collapsible funnel for collecting spit. Each part is 5 mm thick or less for mailing in an envelope.',
    overview: 'This kit collects spit for research. To fit in an envelope, each part had to be 5 mm thick or less.',
    approach: 'We printed all parts in resin, using flexible resin for the funnel and caps. The funnel lies flat for mailing and opens when you squeeze its sides.',
    caption: 'Individual parts',
    details: [['tube', 'Tube'], ['cap', 'Cap'], ['funnel', 'Funnel']]
  },
  {
    id: 'footing', title: '3D-printed footing blocks', category: 'Materials testing',
    summary: 'We tested footing blocks made from virgin and recycled PETG for small timber structures.',
    overview: 'Could recycled plastic support a timber frame? We tested 3D-printed footing blocks for small timber structures.',
    approach: 'A wide base spreads the load and raised ribs hold the timber in place. We measured how virgin and recycled PETG blocks deformed under compression.',
    caption: 'Test conditions',
    details: [['PETG', 'Virgin and recycled'], ['2 × 4 and 4 × 4', 'Timber sizes'], ['Compression', 'Load testing']]
  },
  {
    id: 'gardening', title: 'Distributed Manufacturing for Gardening with 3D Printing', category: 'Open-source tools',
    summary: 'We compared the cost of printing 25 garden tools and accessories at home with Canadian retail prices.',
    overview: 'We studied how much gardeners could save by printing 25 open-source tools and accessories at home.',
    approach: 'We compared filament and electricity costs with Canadian retail prices. Across the 25 designs, estimated savings averaged 78.2 per cent.',
    caption: 'Study details',
    details: [['25', 'Open designs'], ['5', 'Categories'], ['Canada', 'Retail prices']],
    link: 'https://www.preprints.org/manuscript/202607.0627'
  }
];

const studies = [
  {
    id: 'crutch', art: 'work1', glyph: 'person-standing', title: '3D-printable forearm crutch',
    doi: '10.1371/journal.pone.0318987', certs: ['CA000058', 'CA000072'],
    summary: 'An open-source crutch that can be printed locally and fitted to the person using it, making mobility aids more accessible.',
    approach: 'The design adapts to the user and supports local production. Open hardware records describe one-piece and two-piece versions.'
  },
  {
    id: 'solar', art: 'work2', glyph: 'battery-charging', title: 'From solar cells to battery anodes',
    doi: '10.1039/D4SU00808A', topic: 'Energy storage',
    summary: 'Silicon recovered from retired solar panels becomes the raw material for 3D-printed lithium-ion battery anodes.',
    approach: 'The project combines recovered silicon with stereolithography (SLA) to produce battery anodes and explores a second life for photovoltaic waste.'
  },
  {
    id: 'glove-box', art: 'work3', glyph: 'box', title: 'Inert gas glove box',
    doi: '10.1016/j.ohx.2025.e00702', certs: ['CA000056'],
    summary: 'A sealed workspace for experiments in an inert atmosphere, assembled from standard components and 3D-printed parts.',
    approach: 'The team built and validated the open design using standard components and 3D-printed parts. This helps labs source parts and reproduce the enclosure.'
  },
  {
    id: 'ball-mill', art: 'work4', glyph: 'sun', title: 'Solar-powered ball mill',
    doi: '10.1016/j.ohx.2023.e00423', topic: 'Open hardware',
    summary: 'A mill that grinds silicon from discarded solar panels into fine powder using either grid electricity or solar power.',
    approach: 'The open design runs on mains electricity or solar power. The study reports costs below US$130 for the AC model and US$315 for the solar version.'
  },
  {
    id: 'roller', art: 'work5', glyph: 'cylinder', title: 'Scientific bottle roller',
    doi: '10.1016/j.ohx.2023.e00445', certs: ['CA000026'],
    summary: 'A lab roller built from 3D-printed parts and standard hardware mixes samples at speeds from 1 to 200 rpm.',
    approach: 'Printed parts and common components make it easy to customize. The study found an 86% saving against the least expensive commercial model it compared.'
  }
];

const library = '#/about?view=library';
const jump = key => `#/about?section=${key}`;
const art = (name, alt = '') => `<img src="assets/art/${name}.svg" alt="${alt}">`;
const out = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ${icon('arrow-up-right', 17)}</a>`;
const link = (url, text, cls = 'ab-link') => `<a class="${cls}" href="${url}">${text} ${icon('arrow-right', 18)}</a>`;
const back = (key, text = 'Back to About') => `<a class="ab-link" href="${jump(key)}">${icon('arrow-left', 17)} ${text}</a>`;
const glyph = name => `<span class="ab-glyph">${icon(name, 22)}</span>`;
const label = (name, text) => `<div class="ab-label">${glyph(name)}<span>${text}</span></div>`;
const wordmark = () => `<span class="ab-brand">${brand()}</span>`;
const pubInfo = study => papers.find(p => p[3] === study.doi);

function projectCard(p) {
  return `<a class="ab-card ab-case" href="#/project?id=${p.id}">
    <div class="ab-cover ab-cover-${p.id}">${p.id === 'saliva' ? art('assembled') + art('capped') : art(p.id)}</div>
    <div class="ab-case-text"><small>${p.category}</small><h3>${p.title}</h3>
      <p>${p.summary}</p><span class="ab-link">View project ${icon('arrow-right', 17)}</span></div>
  </a>`;
}

function studyCard(s) {
  const [year, , journal] = pubInfo(s);
  return `<a class="ab-card ab-study" href="#/project?id=${s.id}">
    <div class="ab-top">${glyph(s.glyph)}<small>Published ${year}</small>${icon('arrow-up-right', 21)}</div>
    <h3>${s.title}</h3><p>${s.summary}</p>
    <div class="ab-meta"><b>${journal}</b><span>${s.certs ? 'OSHWA '+s.certs.join(', ') : s.topic}</span></div>
  </a>`;
}

function gallery(p) {
  const detail = ([key, text]) => {
    const content = p.id === 'brain' ? icon(key, 39) : p.id === 'saliva' ? art(key) : key;
    return `<li><strong>${content}</strong>${text}</li>`;
  };
  const isKit = p.id === 'saliva';
  return `<div class="ab-gallery">
    <div class="ab-illustration">
      ${isKit ? '<h2>Assembled views</h2>' : ''}
      ${art(p.art || p.id, isKit ? 'A sample tube with its cap and a second tube with a flexible funnel' : p.title)}
      ${isKit ? '<div class="ab-assembly"><span>Tube with cap</span><span>Tube with funnel</span></div>' : ''}
    </div>
    ${p.details ? `<h2>${p.caption}</h2><ul>${p.details.map(detail).join('')}</ul>` : ''}
  </div>`;
}

function showProject(p) {
  const research = Boolean(p.doi);
  const section = research ? 'research' : 'projects';
  const [year, , journal] = research ? pubInfo(p) : [];
  const certs = (p.certs || []).map(id => out(`https://certification.oshwa.org/${id.toLowerCase()}.html`, `OSHWA ${id}`));
  const paper = research ? out('https://doi.org/'+p.doi, 'Read the paper') : p.link ? out(p.link, 'Read the preprint') : '';
  const tone = (research ? studies : projects).indexOf(p) % 4;
  return `<article class="ab-detail wrap ab-tone-${tone}">
    <nav class="ab-crumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right', 14)}
      <a href="#/about">About</a>${icon('chevron-right', 14)}
      <a href="${jump(section)}">${research ? 'Selected projects' : 'Our projects'}</a></nav>
    <h1>${p.title}</h1>
    <div class="ab-spread">${gallery(p)}
      <div class="ab-description">
        <small>${research ? `${journal} · ${year}` : `${wordmark()} projects`}</small>
        <h2>Project overview</h2><p>${p.overview || p.summary}</p>
        <h2>Design approach</h2><p>${p.approach}</p>
        ${research ? `<p class="ab-note">Doctoral research at Western University, London, Canada.</p>` : ''}
        ${certs.length ? `<div class="ab-certs">${certs.join('')}</div>` : ''}
        <div class="ab-end">${back(section)}${paper}</div>
      </div>
    </div>
  </article>`;
}

function publicationList() {
  return `<article class="ab-library wrap">
    ${back('research')}
    <h1>Publications</h1>
    <p>Selected papers by Maryam Mottaghi and collaborators, including research at Western University.</p>
    <ol>${papers.map(([year, title, journal, doi]) => `<li>
      <a href="https://doi.org/${doi}" target="_blank" rel="noopener noreferrer">
        <small>${year}</small><span><strong>${title}</strong>${journal}</span>${icon('arrow-up-right', 20)}
      </a></li>`).join('')}</ol>
    ${back('research')}
  </article>`;
}

function approachPage() {
  const points = [
    ['Research-led design', 'Published research guides how we select materials and evaluate designs.'],
    ['Access and affordability', 'We use common parts and open licences where they make designs easier to reproduce.'],
    ['Practical engineering', 'Local manufacturing helps us design around cost and supply constraints.'],
    ['Working together', 'We collaborate directly with research teams and the people who use their products.'],
    ['Our partners', 'Universities, labs, businesses and startups work with us on prototypes and technical development.'],
    ['Individuals and makers', 'Inventors, clinicians and designers can bring us an idea or a problem to solve.']
  ];
  return `<article class="ab-process wrap">${back('who')}
    <h1>How we work</h1><p>We work with research groups, companies and individuals across the design process.</p>
    <div class="ab-grid ab-offer">${points.map(([title, body], i) => `<div>
      <small>0${i+1}</small><h3>${title}</h3><p>${body}</p></div>`).join('')}</div>
    <div class="ab-actions">${link(jump('contact'), 'Contact our team', 'btn')}${link(jump('services'), 'Our services')}</div>
  </article>`;
}

const sections = [
  ['who', 'Who we are'],
  ['services', 'Our services', 'Services'],
  ['projects', 'Past &amp; ongoing projects', 'Our projects'],
  ['research', 'Research library'],
  ['partners', 'Clients and partners', 'Partners'],
  ['contact', 'Contact']
];

function sectionTitle([, title, short]) {
  if (!short) return title;
  return `<span class="ab-long">${title}</span><span class="ab-short">${short}</span>`;
}

function sectionNav(index) {
  const next = sections[index+1];
  return `<nav class="ab-section-nav" aria-label="${sections[index][1]} navigation">
    <a href="#/about">${icon('arrow-up', 17)} On this page</a>
    <span>0${index+1} / 0${sections.length}</span>
    ${next ? `<a href="${jump(next[0])}">${sectionTitle(next)} ${icon('arrow-down', 17)}</a>` : ''}
  </nav>`;
}

function introduction() {
  return `<div class="ab-index" id="about">
    <nav class="wrap" aria-label="On this page">
      <strong>On this page</strong>
      ${sections.map(s => `<a href="${jump(s[0])}">${sectionTitle(s)} ${icon('arrow-down', 15)}</a>`).join('')}
    </nav>
  </div>
  <section class="ab-hero">
    <div class="wrap">
      <div class="ab-lead">
        ${label('layers', `About ${wordmark()}`)}
        <h1>Engineering <em>ideas</em><br>into reality.</h1>
        <p>${wordmark()} Technologies is a Canadian R&amp;D company specializing in product design, engineering research, and advanced technical solutions, including open-source hardware, from early concept to working prototype.</p>
      </div>
      <div class="ab-art">${art('idea')}</div>
      <div class="ab-primary">
        <div class="ab-actions">
          ${link(jump('services'), 'Our services', 'btn')}
          ${link(jump('projects'), 'View projects', 'btn secondary')}
        </div>
        <div class="ab-numbers">
          <a href="${library}"><strong>${papers.length}</strong>Research<br>publications</a>
          <a href="${jump('research')}"><strong>4</strong>OSHWA<br>certifications</a>
        </div>
      </div>
    </div>
  </section>`;
}

function who() {
  return `<div class="ab-split">
    <div>${label('users','Who we are')}
      <h2 id="ab-who">Practical engineering.<br><em>Driven by impact.</em></h2>
      <p>We design custom equipment for research labs, businesses and individuals. ${hasProducts ? 'Our shop also offers ready-made products for everyday use.' : 'We work with you from the first sketch to a working prototype.'}</p>
      ${hasProducts ? link('#/shop','Shop ready-made products') : link('#/custom','Request a quote')}
      ${link('#/about?view=approach','How we work','btn secondary')}
    </div>
    <div class="ab-values">
      ${principles.map(([name, t, p]) => `<article class="ab-card">${glyph(name)}
        <div><h3>${t}</h3><p>${p}</p></div></article>`).join('')}
    </div>
  </div>`;
}

function offer() {
  return `${label('settings','What we offer')}<h2 id="ab-services">Our services</h2>
    <div class="ab-grid ab-offer">
      ${services.map(([name, t, p], i) => `<article>
        <div class="ab-top"><strong>0${i+1}</strong>${icon(name, 27)}</div>
        <h3>${t}</h3><p>${p}</p></article>`).join('')}
    </div>`;
}

function portfolio() {
  return `${label('hammer', `${wordmark()} projects`)}
    <h2 id="ab-projects">Past and ongoing projects</h2>
    <div class="ab-grid ab-cases">${projects.map(projectCard).join('')}</div>`;
}

function research() {
  return `${label('graduation-cap', 'Doctoral research')}
    <h2 id="ab-research">Selected Projects &amp; <span>Research Library</span></h2>
    <p>Explore peer-reviewed projects and open-source designs by Maryam Mottaghi and collaborators.</p>
    <p class="ab-note">The five selected projects were conducted during doctoral research at Western University, London, Canada.</p>
    <div class="ab-grid ab-studies">
      ${studies.map(studyCard).join('')}
      <a class="ab-card ab-study ab-all" href="${library}">
        ${label('library','Research library')}<h3>All ${papers.length} publications</h3>
        <p>Browse the full list of papers on materials, manufacturing and open-source hardware.</p>
        <span class="ab-link">Open the research library ${icon('arrow-right', 17)}</span>
      </a>
    </div>`;
}

function clients() {
  return `${label('handshake', 'Who we work with')}<h2 id="ab-partners">Clients and partners</h2>
    <div class="ab-grid ab-clients">
      ${partners.map(([name,t,p]) => `<a class="ab-card" href="mailto:corporate@addinova.ca?subject=${encodeURIComponent('Project enquiry · '+t)}">
        <div class="ab-top">${glyph(name)}${icon('arrow-up-right', 21)}</div>
        <h3>${t}</h3><p>${p}</p>
      </a>`).join('')}
    </div>
    ${link(jump('contact'),'Contact our team','btn secondary')}`;
}

function contact() {
  return `<div class="ab-split">
    <div>
      ${label('mail','Get in touch')}
      <h2 id="ab-contact">Let’s work together.</h2>
      <p>Ask about a custom part, ${hasProducts ? 'a shop product' : 'a research project'} or an existing order.</p>
      ${link('mailto:corporate@addinova.ca','corporate@addinova.ca','btn')}
      <div class="ab-actions">${link(jump('services'),'View our services')}${hasProducts ? link('#/shop','Shop products') : link('#/custom','Request a quote')}</div>
    </div>
    ${art('contact')}
  </div>`;
}

function overview() {
  const content = [who, offer, portfolio, research, clients, contact];
  return introduction() + sections.map(([id], i) => `<section class="ab-section ab-${id}" id="${id}" tabindex="-1" aria-labelledby="ab-${id}">
    <div class="wrap">${sectionNav(i)}<div class="ab-content">${content[i]()}</div></div>
  </section>`).join('');
}

export function about(route, params = new URLSearchParams()) {
  let body;
  if (route === 'project') {
    const project = [...projects, ...studies].find(p => p.id === params.get('id'));
    body = project ? showProject(project) : `<div class="wrap ab-detail"><h1>Project not found</h1>${back('projects')}</div>`;
  } else if (params.get('view') === 'library') body = publicationList();
  else if (params.get('view') === 'approach') body = approachPage();
  else body = overview();
  return `<div class="ab">${body}</div>`;
}
