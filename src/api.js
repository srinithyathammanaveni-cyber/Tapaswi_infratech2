const API = import.meta.env.VITE_API_URL;
const PATH = import.meta.env.VITE_ENQUIRY_PATH || '/api/enquiry';
export async function submitEnquiry(d, contact) {
  if (API) {
    const r = await fetch(API + PATH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
    if (!r.ok) throw new Error('Request failed');
    return 'sent';
  }
  const text = `Name: ${d.name}\nPhone: ${d.phone}\nEmail: ${d.email}\nProject: ${d.projectType}\n${d.message}`;
  if (contact.whatsapp) { window.open(`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`, '_blank'); return 'whatsapp'; }
  if (contact.email) { location.href = `mailto:${contact.email}?subject=Enquiry&body=${encodeURIComponent(text)}`; return 'email'; }
  throw new Error('No contact channel configured');
}
