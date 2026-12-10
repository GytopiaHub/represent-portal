import { Landing } from "@/features/landing/components/landing";

// Public. The portal pages live in the (portal) route group.
export default function Home({ searchParams }: PageProps<"/">) {
  return <Landing searchParams={searchParams} />;
}
