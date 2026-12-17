// Who may do what. The Worker enforces these rules; the app uses them to hide buttons.
import type { Role, SessionUser } from './types';

/** Admin and librarians may record sales. */
export const canSell = (role: Role): boolean => role === 'admin' || role === 'staff';

/** The admin may always add books and copies; a librarian only while the admin allows it. */
export const canAdd = (
  user: Pick<SessionUser, 'role' | 'addUntil'>,
  now: number = Date.now(),
): boolean =>
  user.role === 'admin' || (user.role === 'staff' && Date.parse(user.addUntil ?? '') > now);

/** Only the admin may edit, correct, hide or delete books, confirm sales and see reports. */
export const canManage = (role: Role): boolean => role === 'admin';
