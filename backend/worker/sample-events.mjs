// Keep the numeric keys stable across edits so reruns preserve existing events.
// Key, category, title, venue, price in rupees, available tickets.
const events = [
  [1, 'CONCERT', 'Midnight Radio Live', 'Lakefront Arena, Hyderabad', 750, 140],
  [2, 'SPORTS', 'City Derby Cup', 'North Oval, Pune', 350, 2],
  [3, 'THEATRE', 'The Last Local', 'Studio Nine, Mumbai', 450, 45],
  [4, 'CONFERENCE', 'Open Source Summit', 'Garden Hall, Bengaluru', 1200, 90],
  [5, 'CONCERT', 'Midnight Radio Acoustic', 'Blue Room, Chennai', 500, 1],
  [6, 'THEATRE', 'A Letter from Kochi', 'Harbour Stage, Kochi', 300, 0],
  [7, 'SPORTS', 'River Run 10K', 'Riverside Park, Ahmedabad', 600, 250],
  [8, 'CONFERENCE', 'Design for Everyone', 'Lotus Centre, Delhi', 900, 65],
  [9, 'CONCERT', 'Strings at Sunset', 'Rose Gardens, Jaipur', 1500, 72],
  [10, 'SPORTS', 'Badminton Doubles Final', 'Sky Courts, Hyderabad', 250, 32],
  [11, 'THEATRE', 'The Missing Umbrella', 'Studio Nine, Mumbai', 100, 55],
  [12, 'CONFERENCE', 'Data Engineering Forum', 'Garden Hall, Bengaluru', 2500, 130],
  [13, 'CONCERT', 'Coastal Jazz Weekend', 'Harbour Stage, Kochi', 5000, 100],
  [14, 'SPORTS', 'City Derby Junior League', 'North Oval, Pune', 150, 180],
  [15, 'THEATRE', 'Shadows of the Fort', 'Amber Playhouse, Jaipur', 650, 22],
  [16, 'CONFERENCE', 'Climate Tech Exchange', 'Lotus Centre, Delhi', 800, 0],
  [17, 'CONCERT', 'Indie Skylines', 'Lakefront Arena, Hyderabad', 999, 210],
  [18, 'SPORTS', 'Beach Volleyball Open', 'Shore Courts, Chennai', 200, 64],
  [19, 'THEATRE', 'Two Cups of Chai', 'River Theatre, Kolkata', 400, 18],
  [20, 'CONFERENCE', 'Product Makers Day', 'River Theatre, Kolkata', 1800, 85],
];

const target = process.argv[2];
if (!['d1', 'sqlite'].includes(target)) throw new Error('Choose d1 or sqlite');
const local = target === 'sqlite';
const now = new Date();
function literal(value) {
  return typeof value === 'number' ? value : "'" + value.replaceAll("'", "''") + "'";
}
const rows = events.map(([key, category, name, venue, rupees, seats]) => {
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() + key * 3);
  start.setUTCHours(category === 'CONFERENCE' ? 4 : 13, 30, 0, 0);
  const id = 'b14722ec-60c7-41cb-850e-' + String(key).padStart(12, '0');
  const values = [id, 'DEMO-' + String(key).padStart(2, '0'), name, venue, category,
    local ? start.getTime() : start.toISOString(), rupees * 100, seats];
  if (local) values.push(now.getTime());
  return '(' + values.map(literal).join(', ') + ')';
});
const columns = 'id, code, name, venue, category, startsAt, priceCents, seatsAvailable';
console.log(`INSERT INTO ${local ? 'Event' : 'events'} (${columns}${local ? ', updatedAt' : ''})
VALUES ${rows.join(',\n')}
ON CONFLICT DO NOTHING;`);
