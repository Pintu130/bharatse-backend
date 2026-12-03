import { Request, Response } from 'express';
import { z } from 'zod';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import uploadBase64Image, { uploadBase64Video } from '../services/cloudinary';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const folderSchema = z
  .string()
  .trim()
  .max(80, 'Folder must be under 80 characters')
  .regex(/^[a-zA-Z0-9/_-]+$/, 'Folder can contain letters, numbers, /, _ and - only')
  .optional();

export const uploadImageSchema = z.object({
  image: z.string().min(1, 'Image data is required'),
  folder: folderSchema,
});

export const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  const { image, folder } = uploadImageSchema.parse(req.body) as {
    image: string;
    folder?: string;
  };

  if (!image.startsWith('data:image/')) {
    throw new ApiError(400, 'Image must be a base64 data URL');
  }

  const byteSize = Math.floor(((image.length - image.indexOf(',') - 1) * 3) / 4);
  if (byteSize > MAX_IMAGE_BYTES) {
    throw new ApiError(400, 'Image exceeds 5MB limit');
  }

  const result = await uploadBase64Image(image, {
    folder: folder || 'bharatse/uploads',
  });

  res.status(201).json(
    new ApiResponse(201, 'Image uploaded successfully', {
      url: result.url,
      publicId: result.publicId,
    })
  );
});

export const uploadVideoSchema = z.object({
  video: z.string().min(1, 'Video data is required'),
  folder: folderSchema,
});

export const uploadVideo = asyncHandler(async (req: Request, res: Response) => {
  const { video, folder } = uploadVideoSchema.parse(req.body) as {
    video: string;
    folder?: string;
  };

  if (!video.startsWith('data:video/')) {
    throw new ApiError(400, 'Video must be a base64 data URL');
  }

  const result = await uploadBase64Video(video, {
    folder: folder || 'bharatse/videos',
  });

  res.status(201).json(
    new ApiResponse(201, 'Video uploaded successfully', {
      url: result.url,
      publicId: result.publicId,
    })
  );
});
