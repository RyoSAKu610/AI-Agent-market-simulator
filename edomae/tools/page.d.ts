// 江戸前 Edomae: what the page keeps on window for tests and screenshots (types only; see tools/lint.sh).
interface Window { __edomae?: any; __step?: (seconds?: number, look?: boolean) => any }
