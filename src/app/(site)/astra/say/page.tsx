import Say from "./say";

export const metadata = { title: "Draw your voice", description: "Type a name or a sentence and watch it become a pattern in sand." };

export default async function Page({ searchParams }: { searchParams: Promise<{ w?: string | string[] }> }) {
  const w = (await searchParams).w;
  return <div className="site stone"><Say first={(typeof w === "string" ? w : "").slice(0, 40)} /></div>;
}
