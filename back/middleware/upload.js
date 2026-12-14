import { unlink } from 'node:fs/promises'
import { v2 as cloudinary } from 'cloudinary'
import multer from 'multer'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET
})

const upload = multer({
  storage: multer.diskStorage({}),
  fileFilter (req, file, cb) {
    // 看上傳的檔案是否為 image 若不是則執行以下
    if (!file.mimetype.startsWith('image/')) {
      cb(new multer.MulterError('LIMIT_FILE_FORMAT'), false)
    } else {
      cb(null, true)
    }
  },
  limits: {
    fileSize: 3000 * 3000
  }
}).fields([{ name: 'image', maxCount: 10 }])

async function uploadImages (files) {
  const uploaded = []

  try {
    for (const file of files) {
      const image = await cloudinary.uploader.upload(file.path, { resource_type: 'image' })
      uploaded.push({ ...file, filename: image.public_id, path: image.secure_url, size: image.bytes })
    }
    return uploaded
  } catch (error) {
    await Promise.allSettled(uploaded.map(file => cloudinary.uploader.destroy(file.filename)))
    throw error
  } finally {
    await Promise.allSettled(files.map(file => unlink(file.path)))
  }
}

export default (req, res, next) => {
  upload(req, res, async error => {
    if (error instanceof multer.MulterError) {
      let message = '上傳錯誤'
      if (error.code === 'LIMIT_FILE_SIZE') {
        message = '檔案太大'
      } else if (error.code === 'LIMIT_FILE_FORMAT') {
        message = '檔案格式錯誤'
      }
      return res.status(400).json({ success: false, message })
    }
    if (error) {
      return res.status(500).json({ success: false, message: '未知錯誤' })
    }

    try {
      if (req.files?.image) {
        req.files.image = await uploadImages(req.files.image)
      }
    } catch {
      return res.status(500).json({ success: false, message: '未知錯誤' })
    }
    next()
  })
}
