import { Schema, model, Error } from 'mongoose'
import validator from 'validator'
import bcrypt from 'bcrypt'

const schema = new Schema(
  {
    account: {
      // type: String,
      // required: [true, '缺少帳號'],
      // minlength: [4, '帳號太短'],
      // maxlength: [15, '帳號太長'],
      // unique: true,
      // match: [/^[A-Za-z0-9]+$/, '帳號格式錯誤']
      type: String,
      required: [true, '缺少帳號'],
      unique: true,
      validate: {
        validator (value) {
          return validator.isEmail(value)
        },
        message: '帳號格式錯誤'
      }
    },
    password: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: [true, '缺少信箱'],
      unique: true,
      validate: {
        validator (value) {
          return validator.isEmail(value)
        },
        message: '信箱格式錯誤'
      }
    },
    tokens: {
      type: [String],
      default: []
    },
    role: {
      type: Number,
      // 0 = 使用者
      // 1 = 管理員
      default: 0
    }
  },
  { versionKey: false }
)

function hashPassword (password) {
  if (typeof password !== 'string' || password.length < 4 || password.length > 15) {
    const error = new Error.ValidationError()
    error.addError('password', new Error.ValidatorError({ message: '密碼須大於4個字，並且小於15個字' }))
    throw error
  }
  return bcrypt.hashSync(password, 10)
}

schema.pre('save', function () {
  if (this.isModified('password')) {
    this.password = hashPassword(this.password)
  }
})

schema.pre('findOneAndUpdate', function () {
  const update = this.getUpdate()
  const fields = update?.$set && Object.hasOwn(update.$set, 'password') ? update.$set : update
  if (fields && Object.hasOwn(fields, 'password')) {
    fields.password = hashPassword(fields.password)
  }
})

export default model('users', schema)
