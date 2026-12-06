import { DATA } from "@/data/resume";
import { ogImage } from "@/lib/og-image";

export const runtime = "edge";

export const alt = DATA.name;
export const size = {
    width: 1200,
    height: 630,
};
export const contentType = "image/png";

export default function Image() {
    return ogImage({ title: DATA.name, description: DATA.description });
}
