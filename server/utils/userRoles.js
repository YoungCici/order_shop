import User from '../models/User.js';

const VIEW_ALL_ORDER_CODES = new Set(['ADMIN', 'STAFF']);

/** 与 User getSafeUser 一致：优先 rolesName，否则用 populate 的 roles.code */
export async function getUserRoleCodes(userId) {
  const user = await User.findById(userId)
    .select('rolesName roles')
    .populate('roles', 'code')
    .lean();
  if (!user) return [];
  if (Array.isArray(user.rolesName) && user.rolesName.length > 0) {
    return user.rolesName.filter(Boolean);
  }
  return (user.roles || [])
    .map((r) => (r && typeof r === 'object' && r.code ? r.code : null))
    .filter(Boolean);
}

export function canViewAllOrders(roleCodes) {
  if (!Array.isArray(roleCodes)) return false;
  return roleCodes.some((c) => VIEW_ALL_ORDER_CODES.has(c));
}

export function isAdminRole(roleCodes) {
  if (!Array.isArray(roleCodes)) return false;
  return roleCodes.includes('ADMIN');
}
