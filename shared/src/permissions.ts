// Who may do what. The Worker enforces these rules; the app uses them to hide buttons.
import type { Role } from './types';

/** Admin and librarians may record sales. */
export const canSell = (role: Role): boolean => role === 'admin' || role === 'staff';

/** Only the admin may add, edit, restock or correct books and see reports. */
export const canManage = (role: Role): boolean => role === 'admin';
