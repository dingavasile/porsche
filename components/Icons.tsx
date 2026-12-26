const I = ({ d }: { d: string }) => <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
export const Heart = () => <I d="M12 20.5C5 15.6 3 12.2 3 8.9A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 9 2.9c0 3.3-2 6.7-9 11.6z" />;
export const Menu = () => <I d="M3 7h18M3 12h18M3 17h18" />;
export const Close = () => <I d="M5 5l14 14M19 5L5 19" />;
export const User = () => <I d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6" />;
export const Chevron = () => <I d="M7 10l5 5 5-5" />;
export const Check = () => <I d="M5 12.5l4.5 4.5L19 7.5" />;
