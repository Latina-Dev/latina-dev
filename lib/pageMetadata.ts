import { siteName, siteUrl } from "@/lib/site";

import type { Metadata } from "next";

export const defaultSocialImage = {
  url: "/img/featured-image.png",
  width: 1200,
  height: 675,
  alt: siteName,
};

interface PageMetadataOptions {
  // Title for the <title> tag. Gets the " | Latina Dev" suffix unless absolute is set.
  title: string;
  description: string;
  // Canonical path, e.g. /members
  path: string;
  absolute?: boolean;
  // Leave false for routes with their own opengraph-image file, which Next.js adds itself
  defaultImage?: boolean;
  type?: "website" | "profile";
  // Path of the page's Markdown twin, e.g. /resources.md, advertised with <link rel="alternate" type="text/markdown">
  markdownPath?: string;
}

// Next.js replaces the parent's openGraph and twitter objects instead of merging them,
// so every route builds both here to keep the url, site name, image and card type.
export function pageMetadata({
  title,
  description,
  path,
  absolute = false,
  defaultImage = true,
  type = "website",
  markdownPath,
}: PageMetadataOptions): Metadata {
  const socialTitle = absolute ? title : `${title} | ${siteName}`;
  const images = defaultImage ? [defaultSocialImage] : undefined;

  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
      ...(markdownPath ? { types: { "text/markdown": markdownPath } } : {}),
    },
    openGraph: {
      type,
      url: new URL(path, siteUrl).toString(),
      siteName,
      locale: "en_US",
      title: socialTitle,
      description,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      ...(images ? { images } : {}),
    },
  };
}
