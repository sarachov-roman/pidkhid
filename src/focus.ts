// Куди прокрутити «Прогрес» при наступному відкритті (наприклад, з Качка на головному)
let target: string | null = null;
export const setProgressFocus = (t: string | null) => { target = t; };
export const takeProgressFocus = () => { const t = target; target = null; return t; };
