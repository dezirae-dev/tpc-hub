import { cookies } from 'next/headers';
export const USERS = ['Dezirae', 'Jordana'];
export async function who() { const v = (await cookies()).get('tpc_user')?.value; return USERS.includes(v) ? v : null; }
// Home Base and Follow Up Boss use short names for owners.
export const boardName = u => (u === 'Dezirae' ? 'Dez' : u || '');
export const isMine = (assigned, u) => !!u && !!assigned && String(assigned).toLowerCase().split(' ')[0] === (u === 'Dezirae' ? 'dezirae' : u.toLowerCase());
