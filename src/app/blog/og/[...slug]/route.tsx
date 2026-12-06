import { findPost } from "@/lib/posts";
import { ogImage } from "@/lib/og-image";

export const runtime = "edge";

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ slug: string[] }> }
) {
    const { slug } = await params;
    const post = findPost(slug);
    if (!post) return ogImage({ title: "Post Not Found" });

    return ogImage({
        title: post.title,
        description: post.summary,
        date: post.publishedAt
            ? new Date(post.publishedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
                timeZone: "UTC",
            })
            : undefined,
    });
}
