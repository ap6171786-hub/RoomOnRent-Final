import { v2 as cloudinary } from "cloudinary";
import { AppError } from "../utils/http.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export async function uploadImage(buffer, folder) {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new AppError(503, "Image uploads require Cloudinary credentials", "UPLOADS_NOT_CONFIGURED");
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      folder,
      resource_type: "image",
      transformation: [{ width: 1800, height: 1400, crop: "limit", quality: "auto", fetch_format: "auto" }]
    }, (error, result) => {
      if (error) return reject(new AppError(502, "The image could not be uploaded", "UPLOAD_FAILED"));
      resolve(result.secure_url);
    });
    stream.end(buffer);
  });
}

export const uploadRoomImage = (buffer) => uploadImage(buffer, "roomonrent/listings");

export function validateImageBuffer(buffer, mimetype) {
  const isJpeg = mimetype === "image/jpeg" && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer.at(-2) === 0xff && buffer.at(-1) === 0xd9;
  const isPng = mimetype === "image/png" && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = mimetype === "image/webp" && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  if (!isJpeg && !isPng && !isWebp) throw new AppError(400, "The uploaded file is not a valid JPG, PNG, or WebP image", "INVALID_IMAGE");
}
