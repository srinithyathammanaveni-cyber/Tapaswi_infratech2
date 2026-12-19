// Remote photo first, local copy in /public/images as offline fallback.
const R = {
  hero: 'https://images.unsplash.com/photo-1706808849780-7a04fbac83ef?auto=format&fit=crop&w=2200&q=85',
  blueprint: 'https://images.unsplash.com/photo-1762146828422-50a8bd416d3c?auto=format&fit=crop&w=1800&q=85',
  villa: 'https://images.pexels.com/photos/1115804/pexels-photo-1115804.jpeg?auto=compress&cs=tinysrgb&w=1400',
  living: 'https://images.unsplash.com/photo-1724582586458-a51791349977?auto=format&fit=crop&w=1400&q=85',
  dark: 'https://images.pexels.com/photos/13722886/pexels-photo-13722886.jpeg?auto=compress&cs=tinysrgb&w=1400',
  family: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=2200&q=85',
  kitchen: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
};
export const bg = (key, local) => `url(${R[key]}) center/cover,url(/images/${local}) center/cover`;
