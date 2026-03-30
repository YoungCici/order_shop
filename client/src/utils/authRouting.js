/** 登录/鉴权后的默认落地页（按角色） */
export function getPostLoginPath(roleCodes) {
  const codes = Array.isArray(roleCodes) ? roleCodes : [];
  if (codes.includes('ADMIN')) return '/manage/dashboard';
  if (codes.includes('STAFF')) return '/manage/order-list';
  return '/order/menu';
}

/** 允许登录后回调的站内路径，避免开放重定向 */
export function isSafeLoginRedirect(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
    return false;
  }
  return /^\/(order|manage|index|login|register)(\/|$)/.test(path);
}
