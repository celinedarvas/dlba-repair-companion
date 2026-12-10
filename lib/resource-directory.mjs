const categoryAliases={
 'diy resources':'DIY guides & workshops',
 'financial help':'Financial help & discounts',
 'financial resources':'Financial help & discounts',
 'discounts':'Financial help & discounts',
 'partnerships':'Financial help & discounts',
 'appliances':'Appliances & materials',
 'materials':'Appliances & materials',
 'training':'Training & career support',
 'workforce':'Training & career support',
 'trade partners':'Training & career support'
};
export function normalizeResourceCategory(category){return categoryAliases[category.trim().toLowerCase()]||category.trim();}

// Validate optional directory data before replacing the usable local resource list.
export function mergeResources(initial, response) {
  if (!response || !Array.isArray(response.resources)) throw new Error('Invalid resource list');
  const merged = new Map();
  for (const item of [...initial, ...response.resources]) {
    if (!item || typeof item.name !== 'string' || !item.name.trim() ||
      typeof item.category !== 'string' || !item.category.trim() ||
      typeof item.description !== 'string') throw new Error('Invalid resource');
    let url;
    try { url = new URL(item.url); } catch { throw new Error('Invalid resource link'); }
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Invalid resource link');
    const name = item.name.trim();
    if (!merged.has(name.toLowerCase())) merged.set(name.toLowerCase(), {...item, name, category: normalizeResourceCategory(item.category), url: url.href});
  }
  return [...merged.values()];
}
