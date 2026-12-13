import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { decodeWish, occasion } from "@/lib/wish";
import OpenWish from "./OpenWish";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = await decodeWish((await params).id);
  if (!w) return {};
  const title = `🎁 ${w.to}, you've received a ${occasion(w.t)} wish${w.from ? ` from ${w.from}` : ""}!`;
  return {
    title,
    description: "Tap to open it, then send one back to someone you love.",
    openGraph: { title, description: "Tap to open your wish ✨", type: "website" },
    twitter: { card: "summary_large_image", title },
    robots: { index: false },
  };
}

export default async function WishPage({ params }: Props) {
  const w = await decodeWish((await params).id);
  if (!w) notFound();
  return <OpenWish wish={w} />;
}
