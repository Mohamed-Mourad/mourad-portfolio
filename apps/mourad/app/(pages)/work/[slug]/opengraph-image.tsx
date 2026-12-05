import { work, workItem } from "@mourad/content";
import { OG_ALT, OG_SIZE, ogImage } from "../../../_og/template";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = OG_ALT;

export function generateStaticParams() {
  return work().map(({ slug }) => ({ slug }));
}

/** Open Graph image (15-platform.md): the project's title under the name. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return ogImage(workItem(slug).item.title);
}
