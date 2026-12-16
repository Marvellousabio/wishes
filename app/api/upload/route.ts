import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";

/** File types visitors may upload: photos, videos, songs and voice notes. */
const FORMATS = "jpg,jpeg,png,gif,webp,heic,heif,avif,mp4,mov,webm,m4v,3gp,mp3,m4a,aac,wav,ogg,oga,opus,amr";

/**
 * Signs a browser upload so files go straight to Cloudinary without passing through our server.
 * The signature fixes the folder and allowed formats, so it can't be reused for anything else.
 */
export async function POST() {
  const secret = process.env.CLOUDINARY_API_SECRET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!secret || !apiKey || !cloud) return NextResponse.json({ error: "Uploads are not set up yet." }, { status: 503 });
  const params = { timestamp: Math.round(Date.now() / 1000), folder: "uploads", allowed_formats: FORMATS };
  return NextResponse.json({ ...params, signature: cloudinary.utils.api_sign_request(params, secret), apiKey, cloud });
}
