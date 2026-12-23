// 江戸前 Edomae — opens the view asked for: the places in the round, or (?view=line) the globe in line art.
// When the picture in the round cannot be shown, it says so and why, and leaves the choice to the reader.
const card = document.getElementById('card'), line = new URLSearchParams(location.search).get('view') === 'line';
document.documentElement.dataset.view = line ? 'line' : 'solid';
for (const a of document.querySelectorAll('[data-to]')) a.hidden = (a.dataset.to === 'line') === line;

function tell(e) {
    console.error(e); const why = /Failed to fetch|import|load/i.test(String(e && e.message)) ? '描画の部品（three.js）を cdn.jsdelivr.net から読みこめませんでした。通信を確かめて、開き直してください。' : String(e && e.message || e), box = document.createElement('div'), a = document.createElement('a');
    box.className = 'sorry'; box.setAttribute('role', 'alert'); const b = document.createElement('b'), p = document.createElement('p'); b.textContent = '立体の町並みを開けませんでした'; p.textContent = why; a.href = '?view=line'; a.textContent = '線画の江戸前を見る →'; box.append(b, p, a); card.append(box); document.documentElement.classList.add('ready');
}
if (line) import('./main.js').catch(tell);
else import('./solid/app.js').then(m => m.open()).then(() => document.documentElement.classList.add('ready')).catch(tell);
