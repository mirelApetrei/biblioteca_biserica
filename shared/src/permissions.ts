// Who may do what. The Worker enforces these rules; the app uses them to hide buttons.
import type { Role } from './types';

/** Admin and librarians may record sales. */
export const canSell = (role: Role): boolean => role === 'admin' || role === 'staff';

/** Admin and librarians may add new books and more copies. */
export const canAdd = (role: Role): boolean => role === 'admin' || role === 'staff';

/** Only the admin may edit, correct, hide or delete books, confirm sales and see reports. */
export const canManage = (role: Role): boolean => role === 'admin';
