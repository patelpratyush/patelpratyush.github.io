// A page's own openGraph replaces the site's, so the share image is named again.
export function projectMetadata(name, description) {
  const title = `${name}, by Pratyush Patel`;
  const images = ["/opengraph-image.png"];
  return {
    title,
    description,
    openGraph: { title, description, type: "article", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
