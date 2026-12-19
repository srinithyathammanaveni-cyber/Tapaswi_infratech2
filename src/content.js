const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`;
export const BRAND = { name: 'Tapaswi Infra Projects', since: 2010, tagline: 'Building construction and civil engineering in Hyderabad' };
export const COMPANY = { name: 'TAPASWI INFRA PROJECTS INDIA PRIVATE LIMITED', shortName: 'Tapaswi Infra Projects', cin: 'U45200TG2010PTC071077', incorporated: '3 November 2010', location: 'Kamalapuri Colony, Hyderabad, Telangana', category: 'Building Construction and Civil Engineering' };
export const NAV = [['About', '#about'], ['Services', '#services'], ['Build', '#build'], ['Interior', '#interior'], ['Projects', '#projects'], ['Track', '#tracking'], ['Book', '#booking'], ['Location', '#location'], ['Contact', '#contact']];
export const HERO = { title: 'We build spaces that last', text: 'Tapaswi Infra Projects India Private Limited delivers quality building construction and civil works across Hyderabad, Telangana.', image: IMG('photo-1503387762-592deb58ef4e'), images: [IMG('photo-1486406146926-c627a92ad1ab'), IMG('photo-1545324418-cc1a3fa10c00'), IMG('photo-1486325212027-8081e485255e'), IMG('photo-1503387762-592deb58ef4e')] };
export const ABOUT = { title: 'Built on trust since 2010', text: 'From residential apartments to commercial buildings and civil works, we combine sound engineering, honest pricing and on-time delivery.', points: ['Residential and commercial construction', 'Civil and infrastructure works', 'Transparent timelines and costs'], image: IMG('photo-1504307651254-35680f356dfd'), images: [IMG('photo-1486325212027-8081e485255e'), IMG('photo-1545324418-cc1a3fa10c00'), IMG('photo-1486406146926-c627a92ad1ab'), IMG('photo-1504307651254-35680f356dfd')] };
export const SERVICES = [['Residential buildings', 'Apartments, villas and gated communities built to spec.'], ['Commercial buildings', 'Offices, retail and institutional construction.'], ['Civil works', 'Foundations, roads, drainage and site development.'], ['Interiors and finishing', 'Complete turnkey interiors and finishing.']];
export const PROJECTS = [['Residential apartments', IMG('photo-1486406146926-c627a92ad1ab')], ['Commercial complex', IMG('photo-1541888946425-d81bb19240f5')], ['Site works', IMG('photo-1503387762-592deb58ef4e')]];
export const STATS = { projects: null, clients: null }; // set real numbers to show them
export const TESTIMONIALS = []; // add { name, text } to show the slider
export const CONTACT = {
  company: COMPANY.name,
  person: '',            // e.g. 'Mr. Name, Managing Director'
  phone: '',             // e.g. '+91 98765 43210'
  whatsapp: '',          // digits only with country code, e.g. '919876543210'
  email: '',             // e.g. 'info@yourdomain.com'
  address: COMPANY.location, // add door number and street if you want an exact pin
  hours: '',             // e.g. 'Mon to Sat, 9:30 AM to 6:00 PM'
}; // empty values are hidden
export const SOCIAL = []; // e.g. [['Instagram', 'https://...']]
export const LOCATION = { title: 'Visit our office', address: COMPANY.location, mapQuery: COMPANY.location }; // put your full office address in mapQuery for an exact pin
export const BOOKING = { types: ['Site visit', 'Office consultation', 'Request a quote'], slots: ['10:00 AM', '11:00 AM', '12:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'], closedDays: [] }; // closedDays: 0=Sunday ... 6=Saturday
