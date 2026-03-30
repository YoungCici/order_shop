import mongoose from 'mongoose';

const permissionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    maxlength: 50,
  },
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
    match: [/^[A-Z_]+$/, '权限代码只能包含大写字母和下划线'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: 200,
    default: '',
  },
  resource: {
    type: String,
    trim: true,
    maxlength: 50,
    default: '',
  },
  action: {
    type: String,
    enum: ['create', 'read', 'update', 'delete', 'manage'],
    default: 'read',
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
permissionSchema.pre('findOneAndUpdate', function (next) {
  this.set({ updatedAt: new Date() });
  next();
});

permissionSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

const Permission = mongoose.model('Permission', permissionSchema);

export default Permission;
