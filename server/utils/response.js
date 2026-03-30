/**
 * 统一响应格式
 */
export const success = (ctx, data, message = '操作成功', status = 200) => {
  ctx.status = status;
  ctx.body = {
    success: true,
    message,
    data,
  };
  return ctx.body;
};

export const error = (ctx, message = '操作失败', status = 400) => {
  ctx.status = status;
  ctx.body = {
    success: false,
    message,
  };
  return ctx.body;
};
