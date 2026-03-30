import Menu from '../models/Menu.js';

// 获取菜单列表（支持搜索和分页）
export const getMenuList = async (ctx) => {
  try {
    const { keyword, category, status, page = 1, pageSize = 10 } = ctx.query;
    
    // 构建查询条件
    const query = {};
    
    // 关键词搜索（名称或描述）
    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
      ];
    }
    
    // 分类筛选
    if (category) {
      query.category = category;
    }
    
    // 状态筛选
    if (status !== undefined) {
      query.status = status === 'true' || status === true;
    }
    
    // 分页
    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);
    
    // 查询数据
    const [menus, total] = await Promise.all([
      Menu.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Menu.countDocuments(query),
    ]);
    
    ctx.body = {
      success: true,
      data: {
        list: menus,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(total / parseInt(pageSize)),
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取菜单列表失败',
    };
  }
};

// 获取单个菜单详情
export const getMenuById = async (ctx) => {
  try {
    const { id } = ctx.params;
    
    const menu = await Menu.findById(id);
    
    if (!menu) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '菜单不存在',
      };
      return;
    }
    
    ctx.body = {
      success: true,
      data: menu,
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '获取菜单详情失败',
    };
  }
};

// 创建菜单
export const createMenu = async (ctx) => {
  try {
    const {
      name,
      category,
      price,
      spiciness,
      description,
      image,
      images = [],
      status
    } = ctx.request.body;
    
    // 验证必填字段
    if (!name || !category || price === undefined || spiciness === undefined) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '请填写必填字段：名称、分类、价格、辣度',
      };
      return;
    }
    
    // 验证分类
    const validCategories = ['soup', 'staple', 'dessert', 'noodles', 'snacks', 'drinks'];
    if (!validCategories.includes(category)) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '无效的分类',
      };
      return;
    }
    
    // 验证辣度
    if (![0, 1, 2, 3, 4].includes(spiciness)) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '辣度值必须在0-4之间',
      };
      return;
    }
    
    // 验证价格
    if (price < 0) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '价格不能小于0',
      };
      return;
    }
    
    // 处理图片列表（最多5张）
    const normalizedImages = Array.isArray(images) ? images.filter(Boolean).slice(0, 5) : [];
    // 如果单独传了 image 字段，将其放在首位
    if (image && !normalizedImages.length) {
      normalizedImages.push(image);
    }
    const coverImage = normalizedImages[0] || image || '';

    // 创建菜单
    const menu = new Menu({
      name,
      category,
      price,
      spiciness,
      description: description || '',
      image: coverImage,
      images: normalizedImages,
      status: status !== undefined ? status : true,
    });
    
    await menu.save();
    
    ctx.status = 201;
    ctx.body = {
      success: true,
      message: '创建菜单成功',
      data: menu,
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '创建菜单失败',
    };
  }
};

// 更新菜单
export const updateMenu = async (ctx) => {
  try {
    const { id } = ctx.params;
    const {
      name,
      category,
      price,
      spiciness,
      description,
      image,
      images,
      status
    } = ctx.request.body;
    
    // 查找菜单
    const menu = await Menu.findById(id);
    
    if (!menu) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '菜单不存在',
      };
      return;
    }
    
    // 更新字段
    if (name !== undefined) menu.name = name;
    if (category !== undefined) {
      const validCategories = ['soup', 'staple', 'dessert', 'noodles', 'snacks', 'drinks'];
      if (!validCategories.includes(category)) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: '无效的分类',
        };
        return;
      }
      menu.category = category;
    }
    if (price !== undefined) {
      if (price < 0) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: '价格不能小于0',
        };
        return;
      }
      menu.price = price;
    }
    if (spiciness !== undefined) {
      if (![0, 1, 2, 3, 4].includes(spiciness)) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: '辣度值必须在0-4之间',
        };
        return;
      }
      menu.spiciness = spiciness;
    }
    if (description !== undefined) menu.description = description;

    // 更新图片列表
    if (images !== undefined) {
      const normalizedImages = Array.isArray(images) ? images.filter(Boolean).slice(0, 5) : [];
      // 如果 image 单独传入且 images 为空，补充
      if (image && !normalizedImages.length) {
        normalizedImages.push(image);
      }
      menu.images = normalizedImages;
      // 同步封面图为第一张
      menu.image = normalizedImages[0] || menu.image || '';
    } else if (image !== undefined) {
      // 仅更新单图时，同步到 images[0]
      menu.image = image;
      menu.images = menu.images?.length ? [image, ...menu.images.slice(1, 5)] : [image];
    }

    if (status !== undefined) menu.status = status;
    
    menu.updatedAt = new Date();
    
    await menu.save();
    
    ctx.body = {
      success: true,
      message: '更新菜单成功',
      data: menu,
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '更新菜单失败',
    };
  }
};

// 删除菜单
export const deleteMenu = async (ctx) => {
  try {
    const { id } = ctx.params;
    
    const menu = await Menu.findByIdAndDelete(id);
    
    if (!menu) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '菜单不存在',
      };
      return;
    }
    
    ctx.body = {
      success: true,
      message: '删除菜单成功',
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '删除菜单失败',
    };
  }
};

// 切换菜单状态
export const toggleMenuStatus = async (ctx) => {
  try {
    const { id } = ctx.params;
    
    const menu = await Menu.findById(id);
    
    if (!menu) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '菜单不存在',
      };
      return;
    }
    
    menu.status = !menu.status;
    menu.updatedAt = new Date();
    await menu.save();
    
    ctx.body = {
      success: true,
      message: menu.status ? '菜单已启用' : '菜单已禁用',
      data: menu,
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = {
      success: false,
      message: error.message || '切换菜单状态失败',
    };
  }
};
