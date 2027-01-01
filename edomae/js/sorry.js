// 江戸前 Edomae — sorry: what to tell the reader when a view cannot be opened. Pure: no DOM, no imports.

/** an error → the reason, in words that point to the right cause */
export function whyNot(e) {
    const m = String((e && e.message) || e || '').trim();
    if (/module/i.test(m)) return '描画の部品（three.js など）を読みこめませんでした。cdn.jsdelivr.net につながるか、通信を確かめて、開き直してください。';
    if (/^loadWorld|^(TypeError: )?(Failed to fetch|Load failed|NetworkError)/i.test(m)) return '世界のデータを読みこめませんでした。通信を確かめて、開き直してください。';
    return m || '理由の分からない失敗です。開き直してください。';
}
