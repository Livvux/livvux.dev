import type { Metadata } from "next";
import { BlogArchive, archiveMetadata, type BlogPageProps } from "@/components/blog-archive";

export function generateMetadata({ searchParams }: BlogPageProps): Promise<Metadata> {
  return archiveMetadata("de", searchParams);
}

export default function BlogPage({ searchParams }: BlogPageProps) {
  return <BlogArchive lang="de" searchParams={searchParams} />;
}
