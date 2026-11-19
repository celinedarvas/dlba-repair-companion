const schema=`CREATE TABLE IF NOT EXISTS quote_reviews (owner_id TEXT NOT NULL, fingerprint TEXT NOT NULL, review TEXT NOT NULL, created TEXT NOT NULL, PRIMARY KEY(owner_id,fingerprint))`;
export async function reviewFingerprint(sources){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(sources.map(text=>text.trim()))));
 return [...new Uint8Array(digest)].map(value=>value.toString(16).padStart(2,'0')).join('');
}
export async function storedReview(db,owner,fingerprint){
 await db.prepare(schema).run();
 const row=await db.prepare('SELECT review FROM quote_reviews WHERE owner_id = ? AND fingerprint = ?').bind(owner,fingerprint).first();
 return row?JSON.parse(row.review):null;
}
export async function storeReview(db,owner,fingerprint,review){
 await db.prepare(schema).run();
 await db.prepare('INSERT INTO quote_reviews (owner_id,fingerprint,review,created) VALUES (?,?,?,?) ON CONFLICT(owner_id,fingerprint) DO UPDATE SET review=excluded.review, created=excluded.created').bind(owner,fingerprint,JSON.stringify(review),new Date().toISOString()).run();
}

export function reverseReview(review){
 const flip=item=>({...item,quote:3-item.quote});
 return {...review,quotes:[...review.quotes].reverse().map(flip),comparison:review.comparison.map(row=>({...row,cells:[...row.cells].reverse().map(flip)})),beforeSigning:review.beforeSigning.map(flip),glossary:review.glossary.map(flip)};
}
