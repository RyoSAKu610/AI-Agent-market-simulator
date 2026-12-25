// 江戸前 Edomae 立体 — journey: from one place to the next behind the clouds. It decides what is raised, what is kept
// ready and when the clouds open; what a place is, and how it is shown, is app.js. Pure: no DOM, no imports.

/**
 * veil: { close(), open() } · keep: how many places may stand at once · stamp(entry) → { key, entry, … }: the place as it is just now
 * raise(o) → its body, with drop() · name(entry): what the clouds say · show(o, before, s): leave one, step into the other at s
 * settle(changed): wait for the people, no longer than need be; changed() is true once another place is wanted
 * trouble(e, entry): it could not be reached, and you are back where you were
 */
export function createJourney({ veil, keep, stamp, raise, name, show, settle, trouble }) {
    const ready = new Map(); let line = Promise.resolve(), going = null, here = null, reading = false;
    function bring(entry) { // one is raised at a time, whatever has been asked for
        const o = { ...stamp(entry), pl: null, job: null }, had = ready.get(o.key); if (had) { ready.delete(o.key); ready.set(o.key, had); return had.job; }
        ready.set(o.key, o); o.job = line.then(() => raise(o)).then(pl => { o.pl = pl; return o; }); line = o.job.then(() => {}, () => { if (ready.get(o.key) === o) ready.delete(o.key); }); return o.job;
    }
    function tidy() { for (const [k, o] of [...ready]) { if (ready.size <= keep) break; if (!o.pl || o === here || going && o.entry === going.entry) continue; ready.delete(k); o.pl.drop(); } }
    /** to another place, or the same one in its new season → true, or false when it could not be reached */
    function to(entry, s) {
        if (going) { going.entry = entry; going.s = s; return going.job; }
        const g = going = { entry, s, job: null }; let at = null, o = null;
        g.job = (async () => {
            try {
                name(g.entry); await veil.close();
                do {
                    do { at = g.entry; name(at); try { o = await bring(at); } catch (e) { if (at !== g.entry) continue; if (!here) throw e; name(here.entry); going = null; await veil.open(); trouble(e, at); return false; } } while (at !== g.entry);
                    const before = here; here = o; show(o, before, g.s); tidy(); await settle(() => at !== g.entry);
                } while (at !== g.entry);
            } catch (e) { going = null; throw e; }
            going = null; await veil.open(); return true;
        })(); return g.job;
    }
    /** what will probably be wanted next, while there is time → false when it could not be had (nothing else happens) */
    async function ahead(entries) { if (going || !here || reading) return true; reading = true; try { for (const e of entries) { if (going) break; await bring(e); } tidy(); return true; } catch (e) { console.warn('江戸前: 次の町を先に用意できませんでした。あとでもう一度ためします', e); return false; } finally { reading = false; } }
    return { to, ahead, get here() { return here; }, get going() { return going; } };
}
