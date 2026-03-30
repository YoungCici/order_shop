import mongoose from 'mongoose';

/**
 * 后台导航系统菜单配置（与菜品 Menu 模型区分）
 */
const navMenuConfigSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    path: { type: String, required: true, trim: true },
    icon: { type: String, default: '' },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NavMenuConfig',
      default: null,
    },
    sort: { type: Number, default: 0 },
    status: { type: Boolean, default: true },
    remark: { type: String, default: '' },
  },
  { timestamps: true }
);

navMenuConfigSchema.index({ parentId: 1, sort: 1 });
navMenuConfigSchema.index({ path: 1 }, { unique: true });

const NavMenuConfig = mongoose.model('NavMenuConfig', navMenuConfigSchema);

export default NavMenuConfig;
