import { v2 as cloudinary } from 'cloudinary';
import { ENV } from '../config/env';

cloudinary.config({
  cloud_name: ENV.CLOUDINARY.CLOUD_NAME,
  api_key: ENV.CLOUDINARY.API_KEY,
  api_secret: ENV.CLOUDINARY.API_SECRET,
});

type UploadOptions = {
  folder?: string;
  public_id?: string;
};

function assertConfigured(): void {
  if (!ENV.CLOUDINARY.CLOUD_NAME || !ENV.CLOUDINARY.API_KEY || !ENV.CLOUDINARY.API_SECRET) {
    throw new Error('Cloudinary is not configured');
  }
}

export async function uploadBase64Image(
  dataUrl: string,
  options: UploadOptions = {}
): Promise<{ url: string; publicId: string }> {
  assertConfigured();

  const result = await cloudinary.uploader.upload(dataUrl, {
    folder: options.folder || 'bharatse/uploads',
    public_id: options.public_id,
    overwrite: true,
    resource_type: 'image',
  });

  return { url: result.secure_url, publicId: result.public_id };
}

export async function uploadBase64Video(
  dataUrl: string,
  options: UploadOptions = {}
): Promise<{ url: string; publicId: string }> {
  assertConfigured();

  const result = await cloudinary.uploader.upload(dataUrl, {
    folder: options.folder || 'bharatse/videos',
    public_id: options.public_id,
    overwrite: true,
    resource_type: 'video',
  });

  return { url: result.secure_url, publicId: result.public_id };
}

export async function deleteImage(publicId: string): Promise<void> {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId);
}

export function extractPublicId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/);
  return match ? match[1] : null;
}

export default uploadBase64Image;
