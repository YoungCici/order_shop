import mongoose from 'mongoose';

const menuSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
  },
  category: {
    type: String,
    required: true,
    enum: ['soup', 'staple', 'dessert', 'noodles', 'snacks', 'drinks'],
    default: 'soup',
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  spiciness: {
    type: Number,
    required: true,
    enum: [0, 1, 2, 3, 4], // 0:不辣, 1:微辣, 2:中辣, 3:重辣, 4:特辣
    default: 0,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 200,
    default: '',
  },
  // 图片列表，最多5张
  images: {
    type: [String],
    default: [],
    validate: {
      validator: (arr) => arr.length <= 5,
      message: '图片最多上传5张',
    },
  },
  image: {
    type: String,
    trim: true,
    default: '',
  },
  status: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// 更新时自动更新 updatedAt
menuSchema.pre('findOneAndUpdate', function (next) {
  this.set({ updatedAt: new Date() });
  next();
});

menuSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

const Menu = mongoose.model('Menu', menuSchema);

export default Menu;
