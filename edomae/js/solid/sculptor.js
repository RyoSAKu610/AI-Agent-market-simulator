// 江戸前 Edomae 立体 — sculptor: the workshop thread. It carves forms and weaves textures so the page
// never stops moving while the next person or place is being made.
import { FORMS } from './forms.js';
import { weave } from './weave.js';

self.onmessage = ({ data: { job, kind, o } }) => {
    try {
        if (kind === 'weave') { const d = weave(o.name, o.size); self.postMessage({ job, out: d }, { transfer: [d.buffer] }); return; }
        const g = FORMS[kind](o), bufs = Object.values(g).map(a => a.buffer);
        self.postMessage({ job, out: g }, { transfer: bufs });
    } catch (e) { self.postMessage({ job, err: String(e && e.stack || e) }); }
};
